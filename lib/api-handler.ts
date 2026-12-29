import "server-only";
import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { McpError } from "./mcp/client";
import { getSession, type SessionData } from "./session";

type Authed = Required<Pick<SessionData, "apiKey" | "userId">> & SessionData;

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public code = "error",
  ) {
    super(message);
  }
}

const STATUS: Record<McpError["kind"], number> = {
  auth: 401,
  forbidden: 403,
  rate_limit: 429,
  not_found: 404,
  bad_request: 400,
  tool: 502,
  network: 502,
};

export function errorResponse(e: unknown) {
  if (e instanceof HttpError) return NextResponse.json({ error: e.message, code: e.code }, { status: e.status });
  if (e instanceof McpError) {
    return NextResponse.json({ error: e.message, code: e.kind }, { status: STATUS[e.kind] });
  }
  console.error(e);
  return NextResponse.json({ error: "Erro inesperado", code: "internal" }, { status: 500 });
}

/** Wraps a route handler: requires a session and maps MCP errors to HTTP. */
export function withSession<C = unknown>(handler: (req: Request, s: Authed, ctx: C) => Promise<unknown>) {
  return async (req: Request, ctx: C) => {
    try {
      const session = await getSession();
      if (!session.apiKey || !session.userId) throw new HttpError(401, "Sessão expirada. Conecte sua API key novamente.", "no_session");
      const data = await handler(req, session as Authed, ctx);
      if (data instanceof Response) return data;
      return NextResponse.json(data, { headers: { "Cache-Control": "private, no-store" } });
    } catch (e) {
      unstable_rethrow(e);
      if (e instanceof McpError && e.kind === "auth") {
        const s = await getSession();
        s.destroy();
      }
      // A 403 on a write means the key is read-only: downgrade the session.
      if (e instanceof McpError && e.kind === "forbidden" && req.method !== "GET") {
        const s = await getSession();
        if (s.capabilities) {
          s.capabilities = { ...s.capabilities, write: false };
          await s.save();
        }
      }
      return errorResponse(e);
    }
  };
}

export function requireWrite(s: SessionData) {
  if (!s.capabilities?.write) throw new HttpError(403, "Sua API key está em modo somente leitura.", "read_only");
}

/** Tiny per-instance LRU to absorb repeated refreshes (rate limit is 60/min). */
const cache = new Map<string, { at: number; value: unknown }>();
export async function memo<T>(key: string, ttlMs: number, fn: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.value as T;
  const value = await fn();
  cache.set(key, { at: Date.now(), value });
  if (cache.size > 500) cache.delete(cache.keys().next().value as string);
  return value;
}
export function invalidate(prefix: string) {
  for (const k of cache.keys()) if (k.startsWith(prefix)) cache.delete(k);
}
