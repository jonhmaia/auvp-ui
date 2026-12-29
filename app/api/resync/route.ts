import { invalidate, requireWrite, withSession } from "@/lib/api-handler";
import { resyncItems } from "@/lib/mcp/tools";

export const POST = withSession(async (_req, s) => {
  requireWrite(s);
  const res = await resyncItems(s.apiKey);
  invalidate(`${s.userId}:`);
  return { ok: true, data: res };
});
