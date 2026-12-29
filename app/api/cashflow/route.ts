import { memo, withSession } from "@/lib/api-handler";
import type { CashflowMonth } from "@/lib/domain/types";
import { getDashboard } from "@/lib/mcp/tools";

function ddmmyyyy(d: Date) {
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
}

export const GET = withSession(async (req, s): Promise<{ months: CashflowMonth[] }> => {
  const sp = new URL(req.url).searchParams;
  const count = Math.min(Math.max(Number(sp.get("months") ?? "12") || 12, 3), 24);
  return memo(`${s.userId}:cashflow:${count}`, 60_000, async () => {
    const end = new Date();
    const start = new Date(end.getFullYear(), end.getMonth() - (count - 1), 1);
    const d = await getDashboard(s.apiKey, {
      dataInicial: ddmmyyyy(start),
      dataFinal: ddmmyyyy(end),
    });
    const months: CashflowMonth[] = (d.fluxoDeCaixa?.months ?? []).map((m) => ({
      month: m.reference_month,
      income: m.income,
      expense: m.expense,
      contributions: m.contributions ?? 0,
    }));
    months.sort((a, b) => a.month.localeCompare(b.month));
    return { months };
  });
});
