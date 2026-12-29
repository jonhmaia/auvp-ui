export type DebtStrategy = "avalanche" | "snowball";

export interface DebtItem {
  id: string;
  name: string;
  balance: number; // current balance owed (R$)
  monthlyRate: number; // % per month, e.g. 2.5 means 2.5% a.m.
  minPayment: number; // minimum monthly payment (R$)
  source?: "card" | "manual";
}

export interface DebtPayoffResult {
  months: number;
  payoffDate: Date | null;
  totalInterest: number;
  totalPaid: number;
  unpayable: boolean;
  perDebt: Array<{
    id: string;
    name: string;
    months: number;
    payoffDate: Date | null;
    interestPaid: number;
    firstMonthExtra: number;
  }>;
  schedule: Array<{
    month: number;
    date: Date;
    remainingBalance: number;
    cumulativeInterest: number;
  }>;
}

export interface DebtComparison {
  base: DebtPayoffResult;
  withExtra: DebtPayoffResult;
  monthsSaved: number;
  interestSaved: number;
}

const MAX_MONTHS = 360; // 30 years guard

function addMonth(base: Date, m: number) {
  return new Date(base.getFullYear(), base.getMonth() + m, 1);
}

/**
 * Simulates debt payoff month-by-month with avalanche (highest rate first) or snowball (lowest balance first).
 * Freed minimum payments from paid-off debts roll over to accelerate the next priority debt.
 */
export function simulatePayoff(
  debts: DebtItem[],
  extraMonthly: number,
  strategy: DebtStrategy = "avalanche",
  startDate = new Date(),
): DebtPayoffResult {
  const active = debts
    .filter((d) => d.balance > 0.01)
    .map((d) => ({
      id: d.id,
      name: d.name,
      balance: d.balance,
      rate: Math.max(0, d.monthlyRate) / 100,
      minPayment: Math.max(0, d.minPayment),
      interestPaid: 0,
      payoffMonth: 0,
      firstMonthExtra: 0,
    }));

  if (active.length === 0) {
    return {
      months: 0,
      payoffDate: startDate,
      totalInterest: 0,
      totalPaid: 0,
      unpayable: false,
      perDebt: [],
      schedule: [],
    };
  }

  const totalMinBudget = active.reduce((s, d) => s + d.minPayment, 0);
  const monthlyBudget = totalMinBudget + Math.max(0, extraMonthly);
  const schedule: DebtPayoffResult["schedule"] = [];
  let totalInterest = 0;
  let totalPaid = 0;
  let month = 0;

  // Quick check: if total monthly budget cannot even cover month-1 interest, mark unpayable.
  const firstMonthInterest = active.reduce((s, d) => s + d.balance * d.rate, 0);
  if (monthlyBudget <= firstMonthInterest + 0.01) {
    return {
      months: MAX_MONTHS,
      payoffDate: null,
      totalInterest: firstMonthInterest * MAX_MONTHS,
      totalPaid: 0,
      unpayable: true,
      perDebt: active.map((d) => ({
        id: d.id,
        name: d.name,
        months: MAX_MONTHS,
        payoffDate: null,
        interestPaid: 0,
        firstMonthExtra: 0,
      })),
      schedule: [],
    };
  }

  while (month < MAX_MONTHS && active.some((d) => d.balance > 0.01)) {
    month += 1;

    // 1. Accrue monthly interest
    for (const d of active) {
      if (d.balance <= 0.01) continue;
      const interest = d.balance * d.rate;
      d.balance += interest;
      d.interestPaid += interest;
      totalInterest += interest;
    }

    // 2. Pay minimums on every open debt
    let remainingBudget = monthlyBudget;
    for (const d of active) {
      if (d.balance <= 0.01) continue;
      const pay = Math.min(d.balance, d.minPayment, remainingBudget);
      d.balance -= pay;
      remainingBudget -= pay;
      totalPaid += pay;
      if (d.balance <= 0.01) {
        d.balance = 0;
        if (!d.payoffMonth) d.payoffMonth = month;
      }
    }

    // 3. Direct all leftover budget (extra + rollover minimums) by strategy
    const ordered = active
      .filter((d) => d.balance > 0.01)
      .sort((a, b) => (strategy === "avalanche" ? b.rate - a.rate || a.balance - b.balance : a.balance - b.balance));

    for (const d of ordered) {
      if (remainingBudget <= 0.01) break;
      const pay = Math.min(d.balance, remainingBudget);
      d.balance -= pay;
      remainingBudget -= pay;
      totalPaid += pay;
      if (month === 1) d.firstMonthExtra += pay;
      if (d.balance <= 0.01) {
        d.balance = 0;
        if (!d.payoffMonth) d.payoffMonth = month;
      }
    }

    const remainingBalance = active.reduce((s, d) => s + d.balance, 0);
    schedule.push({
      month,
      date: addMonth(startDate, month),
      remainingBalance: Math.round(remainingBalance * 100) / 100,
      cumulativeInterest: Math.round(totalInterest * 100) / 100,
    });
  }

  const unpayable = active.some((d) => d.balance > 0.01);
  return {
    months: month,
    payoffDate: unpayable ? null : addMonth(startDate, month),
    totalInterest: Math.round(totalInterest * 100) / 100,
    totalPaid: Math.round(totalPaid * 100) / 100,
    unpayable,
    perDebt: active.map((d) => ({
      id: d.id,
      name: d.name,
      months: d.payoffMonth || month,
      payoffDate: d.payoffMonth ? addMonth(startDate, d.payoffMonth) : null,
      interestPaid: Math.round(d.interestPaid * 100) / 100,
      firstMonthExtra: Math.round(d.firstMonthExtra * 100) / 100,
    })),
    schedule,
  };
}

export function comparePayoff(
  debts: DebtItem[],
  extraMonthly: number,
  strategy: DebtStrategy = "avalanche",
  startDate = new Date(),
): DebtComparison {
  const base = simulatePayoff(debts, 0, strategy, startDate);
  const withExtra = simulatePayoff(debts, extraMonthly, strategy, startDate);
  return {
    base,
    withExtra,
    monthsSaved: base.unpayable || withExtra.unpayable ? 0 : Math.max(0, base.months - withExtra.months),
    interestSaved: base.unpayable || withExtra.unpayable ? 0 : Math.max(0, Math.round((base.totalInterest - withExtra.totalInterest) * 100) / 100),
  };
}
