"use client";

import { useMemo, useState } from "react";
import { Sparkles, Target, TrendingUp } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Segmented, StatCard } from "@/components/bento";
import { ChartLegend, ChartTooltip } from "@/components/chart-tooltip";
import { Money } from "@/components/money";
import { fmtBRL0, fmtCompact, fmtPct } from "@/lib/format";
import { useWealth } from "@/lib/hooks";
import { usePrefs } from "@/lib/prefs";
import {
  requiredMonthlyContribution,
  simulateInvestment,
  type RateMode,
} from "@/lib/simulators/investment";

export default function InvestmentSimulatorPage() {
  const { prefs } = usePrefs();
  const wealth = useWealth();

  const [initial, setInitial] = useState<number>(10000);
  const [monthly, setMonthly] = useState<number>(1500);
  const [years, setYears] = useState<number>(10);
  const [rateMode, setRateMode] = useState<RateMode>("cdi");
  const [rateValue, setRateValue] = useState<number>(110);
  const [cdiAnnual, setCdiAnnual] = useState<number>(13.15);
  const [ipcaAnnual, setIpcaAnnual] = useState<number>(4.5);
  const [applyIr, setApplyIr] = useState<boolean>(true);
  const [goalTarget, setGoalTarget] = useState<number>(1_000_000);

  const realBalance = wealth.data?.investments?.total ?? null;

  const result = useMemo(
    () =>
      simulateInvestment({
        initial,
        monthly,
        months: years * 12,
        rateMode,
        rateValue,
        cdiAnnual,
        ipcaAnnual,
        applyIr,
      }),
    [initial, monthly, years, rateMode, rateValue, cdiAnnual, ipcaAnnual, applyIr],
  );

  const neededMonthly = useMemo(
    () => requiredMonthlyContribution(goalTarget, initial, years * 12, result.effectiveAnnualRate),
    [goalTarget, initial, years, result.effectiveAnnualRate],
  );

  function switchRateMode(mode: RateMode) {
    setRateMode(mode);
    if (mode === "cdi") setRateValue(110);
    else if (mode === "prefixado") setRateValue(12);
    else setRateValue(6.5);
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
        {/* Controls */}
        <section className="card p-5 lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              <h2 className="text-sm font-medium">Parâmetros da simulação</h2>
            </div>
            {realBalance != null && realBalance > 0 && (
              <button
                type="button"
                onClick={() => setInitial(Math.round(realBalance))}
                className="inline-flex items-center gap-1 rounded-full bg-primary-soft text-primary px-2.5 py-1 text-[11px] font-medium hover:opacity-90"
              >
                <Sparkles className="h-3 w-3" /> Usar carteira ({fmtBRL0(realBalance)})
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-xs text-muted">Valor inicial (R$)</span>
              <input
                type="number"
                min={0}
                step={500}
                value={initial}
                onChange={(e) => setInitial(Math.max(0, Number(e.target.value) || 0))}
                className="w-full rounded-xl border border-border bg-surface-2 px-3 py-2.5 text-sm font-medium tabular-nums outline-none focus:border-primary"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs text-muted">Aporte mensal (R$)</span>
              <input
                type="number"
                min={0}
                step={100}
                value={monthly}
                onChange={(e) => setMonthly(Math.max(0, Number(e.target.value) || 0))}
                className="w-full rounded-xl border border-border bg-surface-2 px-3 py-2.5 text-sm font-medium tabular-nums outline-none focus:border-primary"
              />
            </label>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-muted">Prazo</span>
              <span className="font-medium">
                {years} {years === 1 ? "ano" : "anos"} ({years * 12} meses)
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={35}
              value={years}
              onChange={(e) => setYears(Number(e.target.value))}
              className="w-full accent-primary cursor-pointer"
            />
          </div>

          {/* Indexer tabs */}
          <div className="space-y-2.5">
            <Segmented<RateMode>
              label="Indexador"
              className="flex"
              options={[
                { id: "cdi", label: "% do CDI" },
                { id: "prefixado", label: "Prefixado" },
                { id: "ipca", label: "IPCA +" },
              ]}
              value={rateMode}
              onChange={switchRateMode}
            />

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-xs text-muted">
                  {rateMode === "cdi" ? "Rentabilidade (% CDI)" : rateMode === "ipca" ? "Juro real (% a.a.)" : "Taxa (% a.a.)"}
                </span>
                <input
                  type="number"
                  step={0.5}
                  min={0}
                  value={rateValue}
                  onChange={(e) => setRateValue(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-xl border border-border bg-surface-2 px-3 py-2 text-sm font-medium tabular-nums outline-none focus:border-primary"
                />
              </label>

              {rateMode === "cdi" ? (
                <label className="space-y-1">
                  <span className="text-xs text-muted">CDI anual (%)</span>
                  <input
                    type="number"
                    step={0.25}
                    min={0}
                    value={cdiAnnual}
                    onChange={(e) => setCdiAnnual(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-xl border border-border bg-surface-2 px-3 py-2 text-sm font-medium tabular-nums outline-none focus:border-primary"
                  />
                </label>
              ) : rateMode === "ipca" ? (
                <label className="space-y-1">
                  <span className="text-xs text-muted">IPCA anual (%)</span>
                  <input
                    type="number"
                    step={0.25}
                    min={0}
                    value={ipcaAnnual}
                    onChange={(e) => setIpcaAnnual(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-xl border border-border bg-surface-2 px-3 py-2 text-sm font-medium tabular-nums outline-none focus:border-primary"
                  />
                </label>
              ) : (
                <div className="rounded-xl bg-surface-2/70 px-3 py-2 flex flex-col justify-center">
                  <span className="text-[11px] text-muted">Taxa efetiva</span>
                  <span className="text-sm font-medium">{fmtPct(result.effectiveAnnualRate)} a.a.</span>
                </div>
              )}
            </div>
          </div>

          <label className="flex items-center justify-between rounded-xl border border-border bg-surface-2 px-3.5 py-2.5 cursor-pointer text-xs">
            <div>
              <div className="font-medium">Descontar IR regressivo</div>
              <div className="text-[11px] text-muted">Alíquota de {fmtPct(result.irRate * 100)} sobre rendimentos</div>
            </div>
            <input
              type="checkbox"
              checked={applyIr}
              onChange={(e) => setApplyIr(e.target.checked)}
              className="h-4 w-4 accent-primary"
            />
          </label>
        </section>

        {/* Results & Chart */}
        <div className="lg:col-span-7 space-y-5">
          <section className="hero-surface flex min-h-44 flex-col justify-between gap-4 p-5 sm:p-6">
            <h2 className="text-[17px] font-medium">Patrimônio líquido final</h2>
            <div>
              <Money value={result.netFinal} split className="text-[36px] leading-none tracking-tight sm:text-[52px]" />
              <div className="mt-3 text-xs opacity-75">
                Em {years} {years === 1 ? "ano" : "anos"}, a {fmtPct(result.effectiveAnnualRate)} ao ano
              </div>
            </div>
          </section>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <StatCard
              label="Juros acumulados"
              value={<Money value={result.netInterest} split />}
              hint={<>Aportado: <Money value={result.totalInvested} cents={false} /></>}
            />
            <StatCard label="Renda passiva estimada" value={<Money value={result.monthlyPassiveIncome} split />} hint="por mês ao final do prazo" />
          </div>

          <section className="card p-5">
            <h3 className="text-sm font-medium mb-4">Crescimento: Aportado vs. Patrimônio líquido</h3>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={result.series}>
                  <CartesianGrid stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "var(--muted)" }} />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    width={72}
                    tick={{ fontSize: 11, fill: "var(--muted)" }}
                    tickFormatter={(v) => (prefs.hideValues ? "•••" : fmtCompact(Number(v)))}
                  />
                  <Tooltip
                  content={({ active, payload, label }) =>
                    active && payload?.length ? (
                      <ChartTooltip
                        title={String(label)}
                        rows={payload.map((x) => ({ label: String(x.name), value: Number(x.value), color: String(x.color) }))}
                      />
                    ) : null
                  }
                />
                  <Area type="monotone" dataKey="netBalance" name="Patrimônio líquido" stroke="var(--primary)" fill="var(--primary)" fillOpacity={0.12} strokeWidth={2} />
                  <Area type="monotone" dataKey="invested" name="Total aportado" stroke="var(--muted)" fill="var(--muted)" fillOpacity={0.12} strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4"><ChartLegend items={[{ label: "Patrimônio líquido", color: "var(--primary)" }, { label: "Total aportado", color: "var(--muted)" }]} /></div>
          </section>

          {/* Reverse Goal Calculator */}
          <section className="card p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                <Target className="h-4 w-4" /> Calculadora de meta
              </div>
              <div className="text-sm">
                Para atingir{" "}
                <input
                  type="number"
                  step={50000}
                  min={1000}
                  value={goalTarget}
                  onChange={(e) => setGoalTarget(Math.max(0, Number(e.target.value) || 0))}
                  className="w-32 rounded-lg border border-border bg-surface-2 px-2 py-0.5 font-medium tabular-nums outline-none focus:border-primary"
                />{" "}
                em <strong>{years} anos</strong>:
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-muted">Aporte mensal necessário</div>
              <Money value={neededMonthly} cents={false} className="text-2xl tracking-tight text-success" />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
