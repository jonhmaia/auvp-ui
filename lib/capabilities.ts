import "server-only";
import { listTools, McpError } from "./mcp/client";
import { addTxTags, getTransactions } from "./mcp/tools";
import type { Capabilities } from "./session";

const WRITE_TOOLS = ["editar_transacao", "criar_transacao_manual", "marcar_transacao_com_tags"];

/**
 * Detects whether this API key has write permissions without modifying any user data:
 * 1. Check `tools/list` for write tools.
 * 2. If present, run an idempotent no-op probe (`marcar_transacao_com_tags` with an already-assigned tag).
 * 3. Any 401/403 during real writes also downgrades the session in `withSession`.
 */
export async function detectCapabilities(apiKey: string): Promise<Capabilities> {
  const tools = await listTools(apiKey);
  const checkedAt = new Date().toISOString();
  const hasWriteTools = WRITE_TOOLS.some((t) => tools.includes(t));
  if (!hasWriteTools) {
    return { write: false, tools, checkedAt };
  }

  try {
    const page = await getTransactions(apiKey, { limit: 25, page: 1 });
    const tagged = page.transactions.find((t) => t.tagIds && t.tagIds.length > 0);
    if (!tagged || !tagged.tagIds?.[0]) {
      // No existing tagged transaction to probe safely; assume write until proven otherwise.
      return { write: true, tools, checkedAt };
    }
    await addTxTags(apiKey, tagged.id, [tagged.tagIds[0]]);
    return { write: true, tools, checkedAt };
  } catch (e) {
    if (e instanceof McpError && (e.kind === "forbidden" || e.kind === "auth")) {
      return { write: false, tools, checkedAt };
    }
    // Transient or unexpected error: don't block onboarding, default cautiously.
    return { write: true, tools, checkedAt };
  }
}
