export type RateMode = "cdi" | "prefixado" | "ipca";

export interface InvestmentInput {
  initial: number;
  monthly: number;
  months: number;
  rateMode: RateMode;
  /** For cdi: % of CDI (e.g. 110). For prefixado: annual % (e.g. 12). For ipca: real spread % (e.g. 6.5). */
  rateValue: number;
  cdiAnnual: number; // e.g. 13.15
  ipcaAnnual: number; // e.g. 4.5
  applyIr: boolean; // Brazilian regressive IR table on gains
}

export interface InvestmentPoint {
  month: number;
  label: string;
  invested: number;
  grossBalance: number;
  netBalance: number;
  grossInterest: number;
  netInterest: number;
}

export interface InvestmentResult {
  effectiveAnnualRate: number;
  monthlyRate: number;
  irRate: number;
  totalInvested: number;
  grossFinal: number;
  netFinal: number;
  grossInterest: number;
  netInterest: number;
  monthlyPassiveIncome: number; // estimated monthly net yield at end of period
  series: InvestmentPoint[];
}

export function effectiveAnnualPct(input: Pick<InvestmentInput, "rateMode" | "rateValue" | "cdiAnnual" | "ipcaAnnual">): number {
  if (input.rateMode === "cdi") return (input.cdiAnnual * input.rateValue) / 100;
  if (input.rateMode === "ipca") return ((1 + input.ipcaAnnual / 100) * (1 + input.rateValue / 100) - 1) * 100;
  return input.rateValue;
}

/** Brazilian regressive income tax rate for fixed income (based on total holding duration in days). */
export function regressiveIrRate(months: number): number {
  const days = months * 30;
  if (days <= 180) return 0.225;
  if (days <= 360) return 0.2;
  if (days <= 720) return 0.175;
  return 0.15;
}

export function simulateInvestment(input: InvestmentInput): InvestmentResult {
  const months = Math.max(1, Math.min(600, Math.round(input.months)));
  const annualPct = Math.max(0, effectiveAnnualPct(input));
  const monthlyRate = Math.pow(1 + annualPct / 100, 1 / 12) - 1;
  const irRate = input.applyIr ? regressiveIrRate(months) : 0;

  let balance = Math.max(0, input.initial);
  let invested = balance;
  const series: InvestmentPoint[] = [
    { month: 0, label: "Hoje", invested, grossBalance: balance, netBalance: balance, grossInterest: 0, netInterest: 0 },
  ];

  // Sample points cleanly so Recharts stays crisp even for 30-year simulations
  const step = months <= 24 ? 1 : months <= 120 ? 3 : 6;

  for (let m = 1; m <= months; m++) {
    balance = balance * (1 + monthlyRate) + Math.max(0, input.monthly);
    invested += Math.max(0, input.monthly);
    if (m % step === 0 || m === months) {
      const grossInterest = Math.max(0, balance - invested);
      const ir = input.applyIr ? regressiveIrRate(m) : 0;
      const netInterest = grossInterest * (1 - ir);
      series.push({
        month: m,
        label: m % 12 === 0 ? `${m / 12}a` : `${m}m`,
        invested: Math.round(invested * 100) / 100,
        grossBalance: Math.round(balance * 100) / 100,
        netBalance: Math.round((invested + netInterest) * 100) / 100,
        grossInterest: Math.round(grossInterest * 100) / 100,
        netInterest: Math.round(netInterest * 100) / 100,
      });
    }
  }

  const grossInterest = Math.max(0, balance - invested);
  const netInterest = grossInterest * (1 - irRate);
  const netFinal = invested + netInterest;
  const monthlyPassiveIncome = netFinal * monthlyRate * (1 - (input.applyIr ? 0.15 : 0));

  return {
    effectiveAnnualRate: Math.round(annualPct * 100) / 100,
    monthlyRate,
    irRate,
    totalInvested: Math.round(invested * 100) / 100,
    grossFinal: Math.round(balance * 100) / 100,
    netFinal: Math.round(netFinal * 100) / 100,
    grossInterest: Math.round(grossInterest * 100) / 100,
    netInterest: Math.round(netInterest * 100) / 100,
    monthlyPassiveIncome: Math.round(monthlyPassiveIncome * 100) / 100,
    series,
  };
}

/** Solves: "How much must I contribute per month to reach `target` in `months`?" */
export function requiredMonthlyContribution(target: number, initial: number, months: number, annualPct: number): number {
  const m = Math.max(1, Math.round(months));
  const r = Math.pow(1 + Math.max(0, annualPct) / 100, 1 / 12) - 1;
  const futureInitial = initial * Math.pow(1 + r, m);
  const remaining = target - futureInitial;
  if (remaining <= 0) return 0;
  if (r === 0) return Math.ceil((remaining / m) * 100) / 100;
  const factor = (Math.pow(1 + r, m) - 1) / r;
  return Math.ceil((remaining / factor) * 100) / 100;
}
