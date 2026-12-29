"use client";

import { TrendingUp } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { BankLogo } from "@/components/bank-logo";
import { OpenLink } from "@/components/bento";
import { ChartTooltip } from "@/components/chart-tooltip";
import { Money } from "@/components/money";
import { cn, fmtDateTime, fmtPct } from "@/lib/format";
import { useWealth } from "@/lib/hooks";

const TYPE_LABELS: Record<string, string> = {
  FIXED_INCOME: "Renda Fixa",
  EQUITY: "Ações / Renda Variável",
  MUTUAL_FUND: "Fundos",
  ETF: "ETFs",
  COE: "COE",
  SECURITY: "Previdência",
  OTHER: "Outros",
};

const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--chart-other)"];

export default function WealthPage() {
  const query = useWealth();
  const data = query.data;

  if (query.isLoading && !data) {
    return <div className="card p-8 text-center text-sm text-muted">Carregando patrimônio e investimentos...</div>;
  }
  if (!data) return null;

  const inv = data.investments;
  const alloc = (inv?.byType ?? []).map((t, i) => ({
    name: TYPE_LABELS[t.type] ?? t.type,
    value: t.balance,
    share: t.share * 100,
    color: COLORS[Math.min(i, COLORS.length - 1)]!,
  }));

  return (
    <div className="space-y-3">
      {/* Hero Net Worth */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <section className="hero-surface flex flex-col justify-between gap-6 p-5 sm:p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[17px] font-medium">Patrimônio líquido</h2>
            <OpenLink href="/simuladores/investimentos" label="Simular investimentos" />
          </div>
          <div>
            <Money value={data.netWorth} split className="text-[42px] leading-none tracking-tight sm:text-[56px]" />
            {data.dataAsOf && <div className="mt-2 text-xs opacity-70">Atualizado em {fmtDateTime(data.dataAsOf)}</div>}
          </div>
          <dl className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {[
              { label: "Ativos", value: data.assets.total },
              { label: "Cartões e dívidas", value: data.liabilities.total },
              { label: "Saldo em contas", value: data.assets.accounts },
            ].map((x) => (
              <div key={x.label} className="flex items-baseline justify-between gap-2 rounded-2xl bg-white/60 px-4 py-3 sm:block">
                <dt className="text-xs opacity-75">{x.label}</dt>
                <dd className="text-lg"><Money value={x.value} split /></dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Allocation Donut */}
        <section className="card p-5 lg:col-span-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-medium">Carteira por classe</h2>
            {inv?.gain != null && (
              <span className="inline-flex items-center gap-1 rounded-full bg-success-soft text-success px-2.5 py-0.5 text-[11px] font-medium">
                <TrendingUp className="h-3 w-3" />
                +<Money value={inv.gain} /> ({fmtPct(inv.gainPct)})
              </span>
            )}
          </div>

          {alloc.length === 0 ? (
            <div className="py-10 text-center text-xs text-muted">Nenhuma posição de investimento sincronizada.</div>
          ) : (
            <div className="grid grid-cols-12 items-center gap-3">
              <div className="col-span-6 h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={alloc} dataKey="value" nameKey="name" innerRadius="74%" outerRadius="92%" paddingAngle={3} strokeWidth={0} isAnimationActive={false}>
                      {alloc.map((a, i) => (
                        <Cell key={i} fill={a.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      content={({ active, payload }) => {
                        const a = payload?.[0]?.payload as (typeof alloc)[number] | undefined;
                        return active && a ? <ChartTooltip title={a.name} rows={[{ label: fmtPct(a.share), value: a.value, color: a.color }]} /> : null;
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="col-span-6 space-y-2 text-xs">
                {alloc.map((a) => (
                  <li key={a.name} className="space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: a.color }} />
                      <span className="font-medium truncate">{a.name}</span>
                    </div>
                    <div className="pl-4 text-muted">
                      <Money value={a.value} cents={false} className="font-medium text-fg" /> · {fmtPct(a.share)}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>

      {/* By Institution */}
      {inv && inv.byInstitution.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {inv.byInstitution.map((inst) => (
            <div key={inst.institution} className="card p-4 flex items-center gap-3.5">
              <BankLogo src={inst.logo} name={inst.institution} size="lg" />
              <div className="min-w-0 flex-1">
                <div className="font-medium text-sm truncate">{inst.institution}</div>
                <div className="text-xs text-muted">{fmtPct(inst.share * 100)} da carteira</div>
              </div>
              <Money value={inst.balance} className="font-medium text-sm shrink-0" />
            </div>
          ))}
        </div>
      )}

      {/* Positions Table */}
      {inv && inv.positions.length > 0 && (
        <section className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <h2 className="text-sm font-medium">Posições ({inv.positions.length})</h2>
            <Money value={inv.total} className="text-sm font-medium" />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted">
                  <th className="px-5 py-3 font-medium">Ativo</th>
                  <th className="px-4 py-3 font-medium hidden md:table-cell">Taxa</th>
                  <th className="px-4 py-3 font-medium hidden sm:table-cell">Vencimento</th>
                  <th className="px-4 py-3 font-medium text-right hidden sm:table-cell">Aplicado</th>
                  <th className="px-4 py-3 font-medium text-right">Rendimento</th>
                  <th className="px-5 py-3 font-medium text-right">Saldo atual</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {inv.positions.map((p) => (
                  <tr key={p.id} className="hover:bg-surface-2/40">
                    <td className="px-5 py-3">
                      <div className="font-medium max-w-[260px] truncate" title={p.name}>
                        {p.subtype || TYPE_LABELS[p.type] || p.type} · {p.institution}
                      </div>
                      <div className="text-[11px] text-muted max-w-[260px] truncate">{p.name}</div>
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell text-muted">
                      {p.rate != null ? `${p.rate}% ${p.rateType ?? ""}` : "—"}
                    </td>
                    <td className="px-4 py-3 hidden sm:table-cell text-muted tabular-nums">
                      {p.dueDate ? new Date(`${p.dueDate}T12:00:00`).toLocaleDateString("pt-BR") : "Liquidez"}
                    </td>
                    <td className="px-4 py-3 text-right hidden sm:table-cell text-muted">
                      <Money value={p.invested} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Money
                        value={p.gain}
                        signed
                        className={cn("font-medium", (p.gain ?? 0) >= 0 ? "text-success" : "text-danger")}
                      />
                    </td>
                    <td className="px-5 py-3 text-right font-medium">
                      <Money value={p.balance} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
