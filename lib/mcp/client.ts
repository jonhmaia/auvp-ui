import "server-only";

/**
 * Minimal JSON-RPC client for the AUVP "auvp-financeiro" MCP server.
 *
 * Findings from probing the real server:
 * - Streamable HTTP, stateless: no `initialize` / `mcp-session-id` required.
 * - Responses come as `text/event-stream` with a single `data:` line.
 * - Rate limit: 60 requests / minute per API key (`x-ratelimit-*` headers).
 */

export const MCP_URL = process.env.AUVP_MCP_URL ?? "https://financas-api.auvp.com.br/mcp";

export type McpErrorKind = "auth" | "forbidden" | "rate_limit" | "not_found" | "bad_request" | "tool" | "network";

export class McpError extends Error {
  constructor(
    public kind: McpErrorKind,
    message: string,
    public status?: number,
  ) {
    super(message);
    this.name = "McpError";
  }
}

type JsonRpcResponse = {
  jsonrpc: "2.0";
  id: string | number;
  result?: {
    content?: Array<{ type: string; text?: string }>;
    isError?: boolean;
    tools?: Array<{ name: string; description?: string }>;
    [k: string]: unknown;
  };
  error?: { code: number; message: string };
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function parseRpcBody(text: string): JsonRpcResponse {
  const dataLines = text
    .split(/\r?\n/)
    .filter((l) => l.startsWith("data:"))
    .map((l) => l.slice(5).trim())
    .filter(Boolean);
  const raw = dataLines.length ? dataLines[dataLines.length - 1] : text;
  return JSON.parse(raw) as JsonRpcResponse;
}

/** Classifies an error text returned by a tool (`isError: true`). */
export function classifyToolError(text: string): McpError {
  const t = text.toLowerCase();
  if (/\b401\b|unauthori[sz]ed|não autorizado|nao autorizado/.test(t)) return new McpError("forbidden", text, 401);
  if (/\b403\b|forbidden|somente leitura|read.?only|sem permiss/.test(t)) return new McpError("forbidden", text, 403);
  if (/\b404\b|not found|não encontrad/.test(t)) return new McpError("not_found", text, 404);
  if (/\b429\b|rate limit|too many/.test(t)) return new McpError("rate_limit", text, 429);
  if (/\b400\b|bad request|inválid|invalid/.test(t)) return new McpError("bad_request", text, 400);
  return new McpError("tool", text);
}

async function rpc(apiKey: string, method: string, params: unknown): Promise<JsonRpcResponse> {
  let lastErr: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    let res: Response;
    try {
      res = await fetch(MCP_URL, {
        method: "POST",
        headers: {
          "x-api-key": apiKey,
          Accept: "application/json, text/event-stream",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ jsonrpc: "2.0", id: crypto.randomUUID(), method, params }),
        cache: "no-store",
        signal: AbortSignal.timeout(25_000),
      });
    } catch (e) {
      lastErr = e;
      await sleep(400 * (attempt + 1));
      continue;
    }
    if (res.status === 429) {
      const reset = Number(res.headers.get("x-ratelimit-reset") ?? "0");
      // Don't block a serverless function for a full minute: short backoff only.
      await sleep(Math.min(reset > 0 ? reset * 1000 : 1500, 3000) * (attempt + 1));
      lastErr = new McpError("rate_limit", "Limite de 60 requisições por minuto atingido. Aguarde alguns segundos.", 429);
      continue;
    }
    if (res.status === 401) throw new McpError("auth", "API key inválida ou revogada.", 401);
    if (res.status === 403) throw new McpError("forbidden", "A API key não tem acesso a este recurso.", 403);
    if (!res.ok) {
      lastErr = new McpError("network", `Servidor MCP respondeu ${res.status}`, res.status);
      if (res.status >= 500) {
        await sleep(500 * (attempt + 1));
        continue;
      }
      throw lastErr;
    }
    const text = await res.text();
    try {
      return parseRpcBody(text);
    } catch {
      throw new McpError("network", "Resposta inválida do servidor MCP");
    }
  }
  if (lastErr instanceof McpError) throw lastErr;
  throw new McpError("network", "Não foi possível conectar ao servidor AUVP.");
}

/** Calls an MCP tool and returns its JSON-decoded text content. */
export async function callTool<T = unknown>(apiKey: string, name: string, args: Record<string, unknown> = {}): Promise<T> {
  const msg = await rpc(apiKey, "tools/call", { name, arguments: args });
  if (msg.error) {
    if (msg.error.code === -32001 || /unauthor/i.test(msg.error.message)) throw new McpError("auth", msg.error.message, 401);
    throw new McpError("tool", msg.error.message);
  }
  const text = msg.result?.content?.find((c) => c.type === "text")?.text ?? "";
  if (msg.result?.isError) throw classifyToolError(text);
  if (!text) return null as T;
  try {
    return JSON.parse(text) as T;
  } catch {
    return text as T;
  }
}

/** Lists tool names exposed for this API key. */
export async function listTools(apiKey: string): Promise<string[]> {
  const msg = await rpc(apiKey, "tools/list", {});
  if (msg.error) throw new McpError("auth", msg.error.message);
  return (msg.result?.tools ?? []).map((t) => t.name);
}

type EndpointEnvelope = { status?: number; message?: string; data?: unknown };

/**
 * Calls a REST route of the AUVP API through the `chamar_endpoint` tool.
 * Unwraps `{status, message, data}` envelopes and the tool's own `{resposta}` wrapper.
 */
export async function callEndpoint<T = unknown>(
  apiKey: string,
  metodo: "GET" | "POST" | "PATCH" | "PUT",
  caminho: string,
  opts: { query?: Record<string, unknown>; corpo?: Record<string, unknown> } = {},
): Promise<T> {
  const args: Record<string, unknown> = { metodo, caminho };
  if (opts.query) args.query = Object.fromEntries(Object.entries(opts.query).filter(([, v]) => v !== undefined && v !== ""));
  if (opts.corpo) args.corpo = opts.corpo;
  let out = await callTool<unknown>(apiKey, "chamar_endpoint", args);
  if (out && typeof out === "object" && "resposta" in (out as object)) out = (out as { resposta: unknown }).resposta;
  if (out && typeof out === "object" && !Array.isArray(out) && "data" in (out as object) && "status" in (out as object)) {
    const env = out as EndpointEnvelope;
    if (typeof env.status === "number" && env.status >= 400) throw classifyToolError(`${env.status} ${env.message ?? ""}`);
    return env.data as T;
  }
  return out as T;
}
