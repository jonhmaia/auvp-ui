import { HttpError, memo, withSession } from "@/lib/api-handler";
import { callTool } from "@/lib/mcp/client";

type Ctx = { params: Promise<{ accountId: string }> };

export const GET = withSession<Ctx>(async (req, s, ctx) => {
  const { accountId } = await ctx.params; // externalId
  const faturaId = new URL(req.url).searchParams.get("faturaId");
  if (!accountId || !faturaId) throw new HttpError(400, "contaExternaId e faturaId são obrigatórios");
  return memo(`${s.userId}:bill-tx:${accountId}:${faturaId}`, 60_000, async () => {
    return callTool(s.apiKey, "listar_faturas", { contaExternaId: accountId, faturaId });
  });
});
