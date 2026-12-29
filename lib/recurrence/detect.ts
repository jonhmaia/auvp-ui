import type { Tx } from "@/lib/domain/types";
import { resolveMerchant } from "@/lib/merchants/engine";

export interface RecurringItem {
  id: string;
  name: string;
  rawDescription: string;
  amount: number; // positive expense
  dayOfMonth: number; // 1..31
  source: "detected" | "installment";
  cadence: "monthly";
  occurrences: number;
  lastDate: string; // ISO
  categoryId: number | null;
  bankLogo: string | null;
  installment?: { current: number; total: number };
  merchantKey: string;
}

export interface CalendarOccurrence {
  id: string;
  day: number; // 1..31
  date: string; // YYYY-MM-DD
  name: string;
  rawDescription: string;
  amount: number;
  paid: boolean;
  source: "detected" | "installment" | "actual";
  categoryId: number | null;
  bankLogo: string | null;
  installment?: { current: number; total: number };
  recurringId: string;
}

const SKIP_CATEGORIES = new Set([15, 16, 17, 18, 19, 23, 24, 25, 26, 27, 33, 34, 35, 42]); // investments & internal transfers

function daysBetween(a: Date, b: Date) {
  return Math.abs(b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24);
}

/**
 * Detects recurring bills/subscriptions + active credit card installments from transaction history.
 * - Filters out ignored, internal transfers, credits, investments and card bill payments.
 * - Installments: any DEBIT with `installment.current <= installment.total` in the last 45 days.
 * - Subscriptions: same merchant key occurring in >= 2 distinct months (ideally >= 3 or 2 consecutive
 *   months spaced 24..38 days apart) with amount spread <= 25% of median.
 */
export function detectRecurrences(transactions: Tx[], dismissedIds: string[] = []): RecurringItem[] {
  const dismissed = new Set(dismissedIds);
  const debits = transactions.filter(
    (t) =>
      t.type === "DEBIT" &&
      !t.ignored &&
      !t.internalTransfer &&
      Math.abs(t.amount) >= 5 &&
      (t.categoryId == null || !SKIP_CATEGORIES.has(t.categoryId)),
  );

  const items: RecurringItem[] = [];
  const usedInstallmentKeys = new Set<string>();

  // 1) Active credit-card installments (group by normalized description + total installments)
  const instMap = new Map<string, Tx>();
  for (const t of debits) {
    if (!t.installment) continue;
    if (t.installment.current >= t.installment.total) continue; // already finished
    const m = resolveMerchant({ description: t.description, categoryId: t.categoryId, operationType: t.operationType });
    const k = `inst:${m.key}:${t.installment.total}:${Math.round(Math.abs(t.amount))}`;
    const prev = instMap.get(k);
    if (!prev || t.date > prev.date) instMap.set(k, t);
  }
  for (const [k, t] of instMap) {
    if (dismissed.has(k)) continue;
    const m = resolveMerchant({ description: t.description, categoryId: t.categoryId, operationType: t.operationType });
    const d = new Date(t.date);
    usedInstallmentKeys.add(m.key);
    items.push({
      id: k,
      name: m.cleanName,
      rawDescription: t.description,
      amount: Math.abs(t.amount),
      dayOfMonth: d.getDate(),
      source: "installment",
      cadence: "monthly",
      occurrences: t.installment!.current,
      lastDate: t.date,
      categoryId: t.categoryId,
      bankLogo: t.bankLogo,
      installment: t.installment!,
      merchantKey: m.key,
    });
  }

  // 2) Subscription / recurring bill detection across distinct months
  const byKey = new Map<string, Tx[]>();
  for (const t of debits) {
    if (t.installment) continue;
    const m = resolveMerchant({ description: t.description, categoryId: t.categoryId, operationType: t.operationType });
    if (!m.key || m.key === "k:" || usedInstallmentKeys.has(m.key)) continue;
    const list = byKey.get(m.key) ?? [];
    list.push(t);
    byKey.set(m.key, list);
  }

  for (const [key, list] of byKey) {
    const id = `rec:${key}`;
    if (dismissed.has(id)) continue;
    const sorted = [...list].sort((a, b) => a.date.localeCompare(b.date));
    // Collapse multiple transactions in the same calendar month (take one per month closest to median)
    const byMonth = new Map<string, Tx>();
    for (const t of sorted) byMonth.set(t.date.slice(0, 7), t);
    const monthly = [...byMonth.values()].sort((a, b) => a.date.localeCompare(b.date));
    if (monthly.length < 2) continue;

    // Check intervals between consecutive occurrences (allow 22..40 days for billing shifts)
    const gaps: number[] = [];
    for (let i = 1; i < monthly.length; i++) {
      gaps.push(daysBetween(new Date(monthly[i - 1]!.date), new Date(monthly[i]!.date)));
    }
    const monthlyGaps = gaps.filter((g) => g >= 22 && g <= 40);
    if (monthlyGaps.length === 0) continue;
    if (monthly.length === 2 && monthlyGaps.length < 1) continue;

    // Check amount consistency (within 25% of median)
    const amounts = monthly.map((t) => Math.abs(t.amount)).sort((a, b) => a - b);
    const median = amounts[Math.floor(amounts.length / 2)]!;
    const spreadOk = amounts.every((a) => Math.abs(a - median) <= Math.max(median * 0.25, 5));
    if (!spreadOk) continue;

    const latest = monthly[monthly.length - 1]!;
    const m = resolveMerchant({ description: latest.description, categoryId: latest.categoryId, operationType: latest.operationType });
    const days = monthly.map((t) => new Date(t.date).getDate()).sort((a, b) => a - b);
    const typicalDay = days[Math.floor(days.length / 2)]!;

    items.push({
      id,
      name: m.cleanName,
      rawDescription: latest.description,
      amount: Math.abs(latest.amount),
      dayOfMonth: typicalDay,
      source: "detected",
      cadence: "monthly",
      occurrences: monthly.length,
      lastDate: latest.date,
      categoryId: latest.categoryId,
      bankLogo: latest.bankLogo,
      merchantKey: key,
    });
  }

  return items.sort((a, b) => a.dayOfMonth - b.dayOfMonth || b.amount - a.amount);
}

/** Projects recurring items onto a specific month (YYYY-MM), marking already-paid ones from real transactions. */
export function buildMonthCalendar(
  month: string,
  recurrences: RecurringItem[],
  monthTransactions: Tx[],
): CalendarOccurrence[] {
  const [y, m] = month.split("-").map(Number);
  const daysInMonth = new Date(y!, m!, 0).getDate();
  const out: CalendarOccurrence[] = [];

  for (const r of recurrences) {
    // For installments, stop projecting after the final installment month.
    let projectedInst = r.installment;
    if (r.source === "installment" && r.installment) {
      const last = new Date(r.lastDate);
      const monthDiff = (y! - last.getFullYear()) * 12 + (m! - 1 - last.getMonth());
      const nextNum = r.installment.current + monthDiff;
      if (nextNum < 1 || nextNum > r.installment.total) continue;
      projectedInst = { current: nextNum, total: r.installment.total };
    }

    // Did this merchant already post in this month?
    const matchedTx = monthTransactions.find((t) => {
      if (t.type !== "DEBIT" || t.ignored) return false;
      const merch = resolveMerchant({ description: t.description, categoryId: t.categoryId, operationType: t.operationType });
      return merch.key === r.merchantKey && Math.abs(Math.abs(t.amount) - r.amount) <= Math.max(r.amount * 0.35, 10);
    });

    const day = matchedTx ? new Date(matchedTx.date).getDate() : Math.min(r.dayOfMonth, daysInMonth);
    const dateStr = `${month}-${String(day).padStart(2, "0")}`;

    out.push({
      id: `${r.id}:${month}`,
      day,
      date: dateStr,
      name: r.name,
      rawDescription: matchedTx?.description ?? r.rawDescription,
      amount: matchedTx ? Math.abs(matchedTx.amount) : r.amount,
      paid: Boolean(matchedTx),
      source: r.source,
      categoryId: matchedTx?.categoryId ?? r.categoryId,
      bankLogo: matchedTx?.bankLogo ?? r.bankLogo,
      installment: projectedInst,
      recurringId: r.id,
    });
  }

  return out.sort((a, b) => a.day - b.day || b.amount - a.amount);
}
