import { z } from "zod";
import { HttpError, invalidate, memo, requireWrite, withSession } from "@/lib/api-handler";
import { mapRestTransaction } from "@/lib/domain/mappers";
import type { TxPage } from "@/lib/domain/types";
import { createManualTx, getTransactions } from "@/lib/mcp/tools";

const CreateTxSchema = z.object({
  descricao: z.string().trim().min(1, "Informe a descrição"),
  valor: z.number().refine((v) => v !== 0, "Valor precisa ser diferente de zero"),
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida"),
  tipo: z.enum(["CREDIT", "DEBIT"]),
  contaId: z.number().int().positive().optional(),
  categoriaId: z.number().int().positive().optional(),
  tagIds: z.array(z.number().int().positive()).optional(),
  observacoes: z.string().optional(),
  mesReferencia: z.string().regex(/^\d{4}-\d{2}$/).optional(),
});

function parseNumList(v: string | null): number[] | undefined {
  if (!v) return undefined;
  const nums = v
    .split(",")
    .map((x) => Number(x.trim()))
    .filter((n) => Number.isFinite(n) && n > 0);
  return nums.length ? nums : undefined;
}

export const GET = withSession(async (req, s): Promise<TxPage> => {
  const sp = new URL(req.url).searchParams;
  const query = {
    from: sp.get("from") || undefined,
    to: sp.get("to") || undefined,
    page: sp.get("page") ? Number(sp.get("page")) : 1,
    limit: sp.get("limit") ? Number(sp.get("limit")) : 60,
    type: (sp.get("type") === "CREDIT" || sp.get("type") === "DEBIT" ? sp.get("type") : undefined) as "CREDIT" | "DEBIT" | undefined,
    description: sp.get("description") || undefined,
    accountIds: parseNumList(sp.get("accountIds")),
    tagIds: parseNumList(sp.get("tagIds")),
    budgetIds: parseNumList(sp.get("budgetIds")),
  };
  const key = `${s.userId}:tx:${JSON.stringify(query)}`;
  return memo(key, 20_000, async () => {
    const res = await getTransactions(s.apiKey, query);
    return {
      items: res.transactions.map(mapRestTransaction),
      page: res.pagination.page,
      totalPages: res.pagination.totalPages,
      totalCount: res.pagination.totalCount,
      credits: res.filtered?.filteredCredits ?? res.totals?.totalCredits ?? null,
      debits: res.filtered?.filteredDebits ?? res.totals?.totalDebits ?? null,
    };
  });
});

export const POST = withSession(async (req, s) => {
  requireWrite(s);
  const body = await req.json().catch(() => null);
  const parsed = CreateTxSchema.safeParse(body);
  if (!parsed.success) throw new HttpError(400, parsed.error.issues[0]?.message ?? "Dados inválidos", "invalid_input");
  const out = await createManualTx(s.apiKey, parsed.data);
  invalidate(`${s.userId}:`);
  return { ok: true, data: out };
});
