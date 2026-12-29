import { describe, expect, it } from "vitest";
import { effectiveAnnualPct, regressiveIrRate, requiredMonthlyContribution, simulateInvestment } from "@/lib/simulators/investment";

describe("investment simulator", () => {
  it("computes effective rates for CDI, prefixado and IPCA+", () => {
    expect(effectiveAnnualPct({ rateMode: "cdi", rateValue: 120, cdiAnnual: 10, ipcaAnnual: 4 })).toBeCloseTo(12, 5);
    expect(effectiveAnnualPct({ rateMode: "prefixado", rateValue: 11.5, cdiAnnual: 10, ipcaAnnual: 4 })).toBeCloseTo(11.5, 5);
    expect(effectiveAnnualPct({ rateMode: "ipca", rateValue: 6, cdiAnnual: 10, ipcaAnnual: 4 })).toBeCloseTo(10.24, 2);
  });

  it("applies Brazilian regressive IR brackets", () => {
    expect(regressiveIrRate(3)).toBe(0.225);
    expect(regressiveIrRate(9)).toBe(0.2);
    expect(regressiveIrRate(18)).toBe(0.175);
    expect(regressiveIrRate(36)).toBe(0.15);
  });

  it("compounds balance and reduces net gain when IR is enabled", () => {
    const base = {
      initial: 20000,
      monthly: 1000,
      months: 60,
      rateMode: "cdi" as const,
      rateValue: 110,
      cdiAnnual: 12,
      ipcaAnnual: 4.5,
    };
    const withIr = simulateInvestment({ ...base, applyIr: true });
    const noIr = simulateInvestment({ ...base, applyIr: false });
    expect(withIr.totalInvested).toBe(80000);
    expect(withIr.grossFinal).toBeGreaterThan(withIr.totalInvested);
    expect(withIr.netFinal).toBeLessThan(noIr.netFinal);
    expect(withIr.monthlyPassiveIncome).toBeGreaterThan(0);
  });

  it("solves required monthly contribution accurately", () => {
    const needed = requiredMonthlyContribution(100_000, 10_000, 60, 12);
    const check = simulateInvestment({
      initial: 10_000,
      monthly: needed,
      months: 60,
      rateMode: "prefixado",
      rateValue: 12,
      cdiAnnual: 12,
      ipcaAnnual: 4,
      applyIr: false,
    });
    expect(check.grossFinal).toBeGreaterThanOrEqual(100_000);
    expect(check.grossFinal).toBeLessThan(100_500);
  });
});
