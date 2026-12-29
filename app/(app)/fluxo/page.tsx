"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Segmented, StatCard } from "@/components/bento";
import { ChartLegend, ChartTooltip } from "@/components/chart-tooltip";
import { Money } from "@/components/money";
import { cn, fmtCompact, fmtMonthShort } from "@/lib/format";
import { useCashflow } from "@/lib/hooks";
import { usePrefs } from "@/lib/prefs";

export default function CashflowPage() {
  const { prefs } = usePrefs();
  const [monthsCount, setMonthsCount] = useState(12);
  const query = useCashflow(monthsCount);
  const months = query.data?.months ?? [];

  const totalIncome = months.reduce((s, m) => s + m.income, 0);
  const totalExpense = months.reduce((s, m) => s + m.expense, 0);
  const totalNet = totalIncome - totalExpense;
  const avgExpense = months.length ? totalExpense / months.length : 0;

  const chartData = months.map((m) => ({
    label: fmtMonthShort(m.month),
    Entradas: m.income,
    Gastos: m.expense,
    Resultado: m.income - m.expense,
  }));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted">Entradas e gastos agregados respeitando o seu ciclo financeiro no AUVP.</p>
        <Segmented
          label="Período"
          options={[
            { id: 6, label: "6 meses" },
            { id: 12, label: "12 meses" },
          ]}
          value={monthsCount}
          onChange={setMonthsCount}
          className="bg-surface"
        />
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Entradas" value={<Money value={totalIncome} split />} />
        <StatCard label="Gastos" value={<Money value={totalExpense} split />} />
        <StatCard label="Saldo acumulado" value={<Money value={totalNet} split signed className={cn(totalNet < 0 && "text-danger")} />} />
        <StatCard label="Média de gastos por mês" value={<Money value={avgExpense} split />} />
      </div>

      {/* Bar Chart */}
      <div className="card p-5">
        <h2 className="text-sm font-medium mb-4">Entradas e gastos por mês</h2>
        {query.isLoading ? (
          <div className="h-72 flex items-center justify-center text-xs text-muted">Carregando fluxo de caixa...</div>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} barGap={4}>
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
                  cursor={{ fill: "var(--surface-2)", radius: 12 }}
                  content={({ active, payload, label }) =>
                    active && payload?.length ? (
                      <ChartTooltip
                        title={String(label)}
                        rows={payload.map((x) => ({ label: String(x.name), value: Number(x.value), color: String(x.color) }))}
                      />
                    ) : null
                  }
                />
                <Bar dataKey="Entradas" fill="var(--stack-3)" radius={[6, 6, 0, 0]} maxBarSize={24} />
                <Bar dataKey="Gastos" fill="var(--stack-1)" radius={[6, 6, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
        <div className="mt-4">
          <ChartLegend
            items={[
              { label: "Entradas", color: "var(--stack-3)" },
              { label: "Gastos", color: "var(--stack-1)" },
            ]}
          />
        </div>
      </div>

      {/* Monthly breakdown table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs text-muted">
                <th className="px-5 py-3 font-medium">Mês</th>
                <th className="px-5 py-3 font-medium text-right">Entradas</th>
                <th className="px-5 py-3 font-medium text-right">Gastos</th>
                <th className="px-5 py-3 font-medium text-right">Resultado</th>
                <th className="px-5 py-3 font-medium text-right hidden sm:table-cell">Aportes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {[...months].reverse().map((m) => {
                const net = m.income - m.expense;
                return (
                  <tr key={m.month} className="hover:bg-surface-2/40">
                    <td className="px-5 py-3 font-medium capitalize">{fmtMonthShort(m.month)}</td>
                    <td className="px-5 py-3 text-right">
                      <Money value={m.income} className="font-medium" />
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Money value={m.expense} className="font-medium" />
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Money value={net} signed className={cn("font-medium", net >= 0 ? "text-success" : "text-danger")} />
                    </td>
                    <td className="px-5 py-3 text-right hidden sm:table-cell text-muted">
                      <Money value={m.contributions} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
