import type { Bootstrap } from "@/lib/domain/types";
import { fmtBRL0, fmtPct } from "@/lib/format";

export interface InsightCard {
  id: string;
  title: string;
  body: string;
  tone: "primary" | "success" | "warning" | "danger";
  href: string;
}

/** Generates the smart tips carousel on the Overview screen (inspired by the reference card). */
export function buildInsights(data: Bootstrap, monthlyLimit: number, today = new Date()): InsightCard[] {
  const cards: InsightCard[] = [];
  const [y, m] = data.month.split("-").map(Number);
  const daysInMonth = new Date(y!, m!, 0).getDate();
  const isCurrentMonth = today.getFullYear() === y && today.getMonth() + 1 === m;
  const currentDay = isCurrentMonth ? Math.min(today.getDate(), daysInMonth) : daysInMonth;
  const daysLeft = Math.max(1, daysInMonth - currentDay + 1);

  const spent = data.totals.spent;
  const limit = monthlyLimit > 0 ? monthlyLimit : Math.max(data.totals.income * 0.7, spent, 1);
  const usedPct = (spent / limit) * 100;
  const remaining = limit - spent;
  const perDay = remaining / daysLeft;

  if (remaining >= 0) {
    cards.push({
      id: "pace",
      title: "Ritmo do mês",
      body: isCurrentMonth
        ? `Você usou ${fmtPct(usedPct)} do limite. No ritmo atual, pode gastar até ${fmtBRL0(perDay)} por dia até o fim do mês.`
        : `Você usou ${fmtPct(usedPct)} do limite definido e encerrou o mês ${fmtBRL0(remaining)} abaixo da meta.`,
      tone: usedPct > 90 ? "warning" : "primary",
      href: "/transacoes",
    });
  } else {
    cards.push({
      id: "pace-over",
      title: "Limite mensal ultrapassado",
      body: `Os gastos chegaram a ${fmtPct(usedPct)} do limite (${fmtBRL0(Math.abs(remaining))} acima). Revise as categorias com maior peso.`,
      tone: "danger",
      href: "/orcamentos",
    });
  }

  // Savings / investment insight
  if (data.totals.income > 0 && data.totals.invested > 0) {
    const rate = (data.totals.invested / data.totals.income) * 100;
    cards.push({
      id: "invest",
      title: "Aporte em Liberdade Financeira",
      body: `Você investiu ${fmtBRL0(data.totals.invested)} neste ciclo — ${fmtPct(rate)} da sua renda do mês.`,
      tone: "success",
      href: "/patrimonio",
    });
  }

  // Over-budget category alert
  const over = data.budgets.find((b) => b.kind === "SPENDING" && b.utilized > 100);
  if (over) {
    cards.push({
      id: `budget-${over.id}`,
      title: `${over.name} acima da meta`,
      body: `Você já utilizou ${fmtPct(over.utilized)} de ${over.name} (${fmtBRL0(over.spent)} de ${fmtBRL0(over.planned)}).`,
      tone: "warning",
      href: "/orcamentos",
    });
  }

  // Uncategorized spending alert
  if (data.totals.uncategorized > 50) {
    cards.push({
      id: "uncategorized",
      title: "Gastos sem orçamento",
      body: `Há ${fmtBRL0(data.totals.uncategorized)} em saídas sem orçamento definido neste mês. Categorize para refinar suas metas.`,
      tone: "primary",
      href: "/orcamentos",
    });
  }

  // Open Finance connection warning
  const broken = data.health.find((h) => h.needsReconnect || h.severity === "error" || h.severity === "warning");
  if (broken) {
    cards.push({
      id: `conn-${broken.itemId}`,
      title: broken.needsReconnect ? `Reconectar ${broken.institution ?? "banco"}` : `Aviso em ${broken.institution ?? "conexão"}`,
      body: broken.needsReconnect
        ? "A conexão Open Finance precisa ser reautenticada no app AUVP para manter saldos atualizados."
        : broken.advisories[0]?.title || broken.incidents[0]?.title || "A última sincronização bancária foi parcial.",
      tone: broken.needsReconnect ? "danger" : "warning",
      href: "/contas",
    });
  }

  return cards;
}

/** Builds cumulative daily spending vs linear ideal pace curve for the Overview hero chart. */
export function buildPaceSeries(data: Bootstrap, monthlyLimit: number, today = new Date()) {
  const [y, m] = data.month.split("-").map(Number);
  const daysInMonth = new Date(y!, m!, 0).getDate();
  const isCurrentMonth = today.getFullYear() === y && today.getMonth() + 1 === m;
  const cutoffDay = isCurrentMonth ? Math.min(today.getDate(), daysInMonth) : daysInMonth;

  const byDay = new Map<number, number>();
  for (const s of data.spending) {
    const d = new Date(s.date);
    // Clamp transactions from earlier/later cycle days to [1, cutoffDay]
    const day = d.getFullYear() === y && d.getMonth() + 1 === m ? d.getDate() : d.getTime() < new Date(y!, m! - 1, 1).getTime() ? 1 : cutoffDay;
    byDay.set(day, (byDay.get(day) ?? 0) + s.amount);
  }

  const limit = monthlyLimit > 0 ? monthlyLimit : Math.max(data.totals.income * 0.7, data.totals.spent, 1);
  let cumulative = 0;
  const points: Array<{ day: number; ideal: number; actual: number | null }> = [];
  for (let d = 1; d <= daysInMonth; d++) {
    const ideal = Math.round(((limit * d) / daysInMonth) * 100) / 100;
    if (d <= cutoffDay) {
      cumulative += byDay.get(d) ?? 0;
      points.push({ day: d, ideal, actual: Math.round(cumulative * 100) / 100 });
    } else {
      points.push({ day: d, ideal, actual: null });
    }
  }

  const idealToday = (limit * cutoffDay) / daysInMonth;
  const deltaVsIdeal = cumulative - idealToday; // negative = below pace (good!)
  return { points, limit, cutoffDay, daysInMonth, spent: data.totals.spent, idealToday, deltaVsIdeal };
}
