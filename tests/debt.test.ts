import { describe, expect, it } from "vitest";
import { comparePayoff, simulatePayoff, type DebtItem } from "@/lib/simulators/debt";

const start = new Date(2026, 11, 1); // Dec 2026

describe("debt payoff simulator", () => {
  it("accelerates payoff and saves interest with extra monthly payment", () => {
    const debts: DebtItem[] = [
      { id: "loan", name: "Empréstimo", balance: 10000, monthlyRate: 2.5, minPayment: 420 },
    ];
    const cmp = comparePayoff(debts, 150, "avalanche", start);
    expect(cmp.base.unpayable).toBe(false);
    expect(cmp.withExtra.unpayable).toBe(false);
    expect(cmp.monthsSaved).toBeGreaterThanOrEqual(8);
    expect(cmp.interestSaved).toBeGreaterThan(1000);
    expect(cmp.withExtra.months).toBeLessThan(cmp.base.months);
    expect(cmp.withExtra.perDebt[0]?.firstMonthExtra).toBe(150);
  });

  it("avalanche pays less or equal total interest than snowball on multi-debt", () => {
    const debts: DebtItem[] = [
      { id: "small-low", name: "Parcelado", balance: 2000, monthlyRate: 1.0, minPayment: 120 },
      { id: "big-high", name: "Cartão", balance: 6000, monthlyRate: 8.0, minPayment: 600 },
    ];
    const av = simulatePayoff(debts, 300, "avalanche", start);
    const sb = simulatePayoff(debts, 300, "snowball", start);
    expect(av.totalInterest).toBeLessThanOrEqual(sb.totalInterest);
  });

  it("marks debts unpayable when budget does not cover interest", () => {
    const debts: DebtItem[] = [
      { id: "bad", name: "Rotativo", balance: 10000, monthlyRate: 10, minPayment: 500 },
    ];
    const res = simulatePayoff(debts, 0, "avalanche", start);
    expect(res.unpayable).toBe(true);
    expect(res.payoffDate).toBeNull();
  });
});
