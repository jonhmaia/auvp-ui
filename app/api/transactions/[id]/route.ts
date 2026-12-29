import { z } from "zod";
import { HttpError, invalidate, requireWrite, withSession } from "@/lib/api-handler";
import { mapRestTransaction } from "@/lib/domain/mappers";
import { addTxTags, editTx, getTransactionDetail, removeTxTags, setTxIgnored } from "@/lib/mcp/tools";

const PatchTxSchema = z.object({
  descricaoExibida: z.string().nullable().optional(),
  categoriaId: z.number().int().positive().nullable().optional(),
  orcamentoId: z.number().int().positive().nullable().optional(),
  observacoes: z.string().optional(),
  mesReferencia: z.string().regex(/^\d{4}-\d{2}$/).optional(),
  ignore: z.boolean().optional(),
  addTagIds: z.array(z.number().int().positive()).optional(),
  removeTagIds: z.array(z.number().int().positive()).optional(),
});

type Ctx = { params: Promise<{ id: string }> };

export const GET = withSession<Ctx>(async (_req, s, ctx) => {
  const { id } = await ctx.params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) throw new HttpError(400, "ID inválido");
  const raw = await getTransactionDetail(s.apiKey, numId);
  return mapRestTransaction(raw);
});

export const PATCH = withSession<Ctx>(async (req, s, ctx) => {
  requireWrite(s);
  const { id } = await ctx.params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) throw new HttpError(400, "ID inválido");

  const body = await req.json().catch(() => null);
  const parsed = PatchTxSchema.safeParse(body);
  if (!parsed.success) throw new HttpError(400, parsed.error.issues[0]?.message ?? "Dados inválidos");

  const { addTagIds, removeTagIds, ignore, ...editFields } = parsed.data;
  const hasEdit = Object.values(editFields).some((v) => v !== undefined);

  const ops: Promise<unknown>[] = [];
  if (hasEdit) ops.push(editTx(s.apiKey, { id: numId, ...editFields }));
  if (ignore !== undefined) ops.push(setTxIgnored(s.apiKey, numId, ignore));
  if (addTagIds?.length) ops.push(addTxTags(s.apiKey, numId, addTagIds));
  if (removeTagIds?.length) ops.push(removeTxTags(s.apiKey, numId, removeTagIds));

  await Promise.all(ops);
  invalidate(`${s.userId}:`);
  return { ok: true, id: numId };
});
