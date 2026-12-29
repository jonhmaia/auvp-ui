"use client";

import { useMemo, useState } from "react";
import { Calendar, CheckCircle2, Flame, Plus, Trash2 } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useAppShell } from "@/components/app-shell";
import { Segmented } from "@/components/bento";
import { ChartLegend, ChartTooltip } from "@/components/chart-tooltip";
import { Money } from "@/components/money";
import { fmtCompact, fmtMonthYear } from "@/lib/format";
import { useBootstrap } from "@/lib/hooks";
import { usePrefs } from "@/lib/prefs";
import { comparePayoff, type DebtItem, type DebtStrategy } from "@/lib/simulators/debt";

const EXAMPLE_DEBT: DebtItem = {
  id: "example-loan",
  name: "Empréstimo exemplo",
  balance: 10000,
  monthlyRate: 2.5,
  minPayment: 420,
  source: "manual",
};

export default function DebtSimulatorPage() {
  const { month } = useAppShell();
  const boot = useBootstrap(month);
  const { prefs, update } = usePrefs();

  const [extra, setExtra] = useState(150);
  const [strategy, setStrategy] = useState<DebtStrategy>("avalanche");
  const [includeCards, setIncludeCards] = useState(false);
  const [cardRate, setCardRate] = useState(9.5);

  // Add debt form
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [balanceStr, setBalanceStr] = useState("");
  const [rateStr, setRateStr] = useState("2.5");
  const [minStr, setMinStr] = useState("");

  // Optional credit card debts pulled from real AUVP accounts
  const cardDebts: DebtItem[] = useMemo(() => {
    if (!includeCards) return [];
    return (boot.data?.accounts ?? [])
      .filter((a) => (a.subtype === "CREDIT_CARD" || a.type === "CREDIT") && (a.cardDebt ?? 0) > 10)
      .map((a) => {
        const bal = a.cardDebt!;
        return {
          id: `card-${a.id}`,
          name: `${a.bankName ? `${a.bankName} · ` : ""}${a.name}`,
          balance: bal,
          monthlyRate: cardRate,
          minPayment: Math.max(Math.round(bal * 0.15), Math.ceil((bal * cardRate) / 100) + 50),
          source: "card",
        };
      });
  }, [includeCards, boot.data, cardRate]);

  const isUsingExample = prefs.manualDebts.length === 0 && !includeCards;
  const activeDebts = useMemo(() => {
    const manual = prefs.manualDebts.length > 0 ? prefs.manualDebts : includeCards ? [] : [EXAMPLE_DEBT];
    return [...cardDebts, ...manual];
  }, [cardDebts, prefs.manualDebts, includeCards]);

  const sim = useMemo(() => comparePayoff(activeDebts, extra, strategy), [activeDebts, extra, strategy]);

  // Merge base & withExtra schedules for Recharts
  const chartData = useMemo(() => {
    const maxLen = Math.max(sim.base.schedule.length, sim.withExtra.schedule.length);
    const out: Array<{ label: string; SemExtra: number; ComExtra: number }> = [];
    const totalStart = activeDebts.reduce((s, d) => s + d.balance, 0);
    out.push({ label: "Hoje", SemExtra: totalStart, ComExtra: totalStart });
    const step = maxLen <= 24 ? 1 : maxLen <= 60 ? 2 : 4;
    for (let i = 0; i < maxLen; i += step) {
      const b = sim.base.schedule[i];
      const w = sim.withExtra.schedule[i];
      const d = (b || w)?.date;
      if (!d) continue;
      out.push({
        label: fmtMonthYear(d),
        SemExtra: b ? b.remainingBalance : 0,
        ComExtra: w ? w.remainingBalance : 0,
      });
    }
    return out;
  }, [sim, activeDebts]);

  function addManualDebt(e: React.FormEvent) {
    e.preventDefault();
    const bal = Number(balanceStr.replace(/\./g, "").replace(",", "."));
    const rate = Number(rateStr.replace(",", "."));
    const min = Number(minStr.replace(/\./g, "").replace(",", "."));
    if (!name.trim() || !Number.isFinite(bal) || bal <= 0 || !Number.isFinite(min) || min <= 0) return;

    const item: DebtItem = {
      id: `debt-${Date.now()}`,
      name: name.trim(),
      balance: bal,
      monthlyRate: Number.isFinite(rate) && rate >= 0 ? rate : 0,
      minPayment: min,
      source: "manual",
    };
    update((p) => ({ ...p, manualDebts: [...p.manualDebts, item] }));
    setName("");
    setBalanceStr("");
    setMinStr("");
    setAdding(false);
  }

  function removeDebt(id: string) {
    update((p) => ({ ...p, manualDebts: p.manualDebts.filter((d) => d.id !== id) }));
  }

  const baseById = new Map(sim.base.perDebt.map((d) => [d.id, d]));

  return (
    <div className="space-y-3">
      {/* Main Hero Simulator Card (inspired by screenshot #2 "Simular quitação") */}
      <section className="card p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
              <Flame className="h-4 w-4" />
              Abatedor de dívidas
            </div>
            <h2 className="text-xl sm:text-2xl tracking-tight mt-0.5">Simular quitação</h2>
          </div>

          <Segmented<DebtStrategy>
            label="Estratégia"
            options={[
              { id: "avalanche", label: "Maior juro primeiro" },
              { id: "snowball", label: "Menor saldo primeiro" },
            ]}
            value={strategy}
            onChange={setStrategy}
          />
        </div>

        {/* "Pagar [ R$ 150 ] a mais por mês" interactive pill + slider */}
        <div className="flex flex-col items-center gap-3 py-2">
          <div className="flex items-center gap-2.5 text-base sm:text-lg font-medium flex-wrap justify-center">
            <span>Pagar</span>
            <label className="inline-flex items-center gap-1 rounded-2xl bg-primary-soft text-primary px-4 py-2 font-medium">
              <span>R$</span>
              <input
                type="number"
                min={0}
                max={20000}
                step={50}
                value={extra}
                onChange={(e) => setExtra(Math.max(0, Number(e.target.value) || 0))}
                className="w-24 bg-transparent text-center font-medium tabular-nums outline-none"
              />
            </label>
            <span>a mais por mês</span>
          </div>
          <input
            type="range"
            min={0}
            max={3000}
            step={50}
            value={Math.min(3000, extra)}
            onChange={(e) => setExtra(Number(e.target.value))}
            className="w-full max-w-md accent-primary cursor-pointer"
          />
        </div>

        {/* Big 2-Column Outcome Cards matching reference screenshot #2 */}
        {sim.withExtra.unpayable ? (
          <div className="rounded-2xl border border-danger/30 bg-danger-soft p-5 text-center text-sm text-danger font-medium">
            A parcela mínima somada ao valor extra não cobre os juros mensais. Aumente o pagamento mensal para conseguir quitar.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-border bg-surface-2 p-5 space-y-2">
              <div className="text-xs font-medium text-muted">Sem dívidas em</div>
              <div className="text-3xl tracking-tight">
                {sim.withExtra.payoffDate ? fmtMonthYear(sim.withExtra.payoffDate) : "Quitado"}
              </div>
              {sim.monthsSaved > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-success-soft text-success px-3 py-1 text-xs font-medium">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {sim.monthsSaved} {sim.monthsSaved === 1 ? "mês" : "meses"} antes
                </span>
              )}
            </div>

            <div className="rounded-2xl border border-border bg-surface-2 p-5 space-y-2">
              <div className="text-xs font-medium text-muted">Juros até quitar</div>
              <div className="text-3xl tracking-tight">
                <Money value={sim.withExtra.totalInterest} cents={false} />
              </div>
              {sim.interestSaved > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-success-soft text-success px-3 py-1 text-xs font-medium">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <Money value={sim.interestSaved} cents={false} /> a menos
                </span>
              )}
            </div>
          </div>
        )}

        {/* Per-Debt Ranked Payoff List */}
        <div className="space-y-2.5 pt-2">
          {sim.withExtra.perDebt.map((d, idx) => {
            const orig = activeDebts.find((x) => x.id === d.id);
            const base = baseById.get(d.id);
            return (
              <div
                key={d.id}
                className="rounded-2xl border border-border bg-surface p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-2 text-xs font-medium text-muted">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="font-medium text-sm flex items-center gap-2">
                      <span>{d.name}</span>
                      {isUsingExample && (
                        <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[10px] text-muted font-medium">
                          Exemplo
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-muted mt-0.5">
                      Saldo <Money value={orig?.balance} cents={false} className="font-medium text-fg" /> ·{" "}
                      {orig?.monthlyRate.toLocaleString("pt-BR")}% a.m. · Mínimo{" "}
                      <Money value={orig?.minPayment} cents={false} />
                    </div>
                    {d.firstMonthExtra > 0 && (
                      <div className="inline-flex items-center gap-1 text-xs font-medium text-primary mt-1.5">
                        <Calendar className="h-3.5 w-3.5" />
                        Este mês: <Money value={d.firstMonthExtra} cents={false} /> a mais
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 ml-auto">
                  <div className="text-right">
                    <div className="text-sm font-medium">
                      {d.payoffDate ? fmtMonthYear(d.payoffDate) : "—"}
                    </div>
                    {base?.payoffDate && d.payoffDate && base.months !== d.months && (
                      <div className="text-xs text-muted">Sem o extra: {fmtMonthYear(base.payoffDate)}</div>
                    )}
                  </div>
                  {orig?.source === "manual" && !isUsingExample && (
                    <button
                      type="button"
                      onClick={() => removeDebt(d.id)}
                      className="rounded-lg p-1.5 text-muted hover:text-danger hover:bg-danger-soft/50"
                      title="Remover dívida"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Actions: Include Credit Cards + Add Manual Debt */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={includeCards}
                onChange={(e) => setIncludeCards(e.target.checked)}
                className="h-4 w-4 accent-primary"
              />
              Incluir faturas dos cartões conectados
            </label>
            {includeCards && (
              <label className="inline-flex items-center gap-1.5 text-xs text-muted">
                Juros cartão (% a.m.):
                <input
                  type="number"
                  step={0.5}
                  min={0}
                  value={cardRate}
                  onChange={(e) => setCardRate(Number(e.target.value) || 0)}
                  className="w-16 rounded-lg border border-border bg-surface-2 px-2 py-1 text-xs font-medium text-fg"
                />
              </label>
            )}
          </div>

          <button
            type="button"
            onClick={() => setAdding((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft text-primary px-4 py-2 text-xs font-medium hover:opacity-90"
          >
            <Plus className="h-3.5 w-3.5" /> Adicionar empréstimo / financiamento
          </button>
        </div>

        {adding && (
          <form onSubmit={addManualDebt} className="rounded-2xl bg-surface-2/70 p-4 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
            <label className="sm:col-span-2 space-y-1">
              <span className="text-[11px] font-medium text-muted">Nome da dívida</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex.: Financiamento carro"
                className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs outline-none focus:border-primary"
                required
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-muted">Saldo devedor (R$)</span>
              <input
                value={balanceStr}
                onChange={(e) => setBalanceStr(e.target.value)}
                placeholder="15000"
                inputMode="decimal"
                className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs outline-none focus:border-primary"
                required
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-muted">Juros (% a.m.)</span>
              <input
                value={rateStr}
                onChange={(e) => setRateStr(e.target.value)}
                placeholder="2,5"
                inputMode="decimal"
                className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs outline-none focus:border-primary"
                required
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-muted">Parcela mín. (R$)</span>
              <input
                value={minStr}
                onChange={(e) => setMinStr(e.target.value)}
                placeholder="500"
                inputMode="decimal"
                className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs outline-none focus:border-primary"
                required
              />
            </label>
            <div className="sm:col-span-5 flex justify-end gap-2">
              <button type="button" onClick={() => setAdding(false)} className="rounded-xl px-3 py-2 text-xs text-muted">
                Cancelar
              </button>
              <button type="submit" className="btn-solid rounded-full px-4 py-2 text-xs font-medium">
                Salvar dívida
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Payoff Curve Comparison Chart */}
      {chartData.length > 2 && !sim.withExtra.unpayable && (
        <section className="card p-5">
          <h3 className="text-sm font-medium mb-4">Evolução do saldo devedor (com vs. sem extra)</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "var(--muted)" }} />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={68}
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
                <Area type="monotone" dataKey="SemExtra" name="Sem extra" stroke="var(--muted)" fill="var(--muted)" fillOpacity={0.08} strokeWidth={2} />
                <Area type="monotone" dataKey="ComExtra" name="Com extra" stroke="var(--primary)" fill="var(--primary)" fillOpacity={0.12} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
            <div className="mt-4"><ChartLegend items={[{ label: "Com extra", color: "var(--primary)" }, { label: "Sem extra", color: "var(--muted)" }]} /></div>
        </section>
      )}
    </div>
  );
}
