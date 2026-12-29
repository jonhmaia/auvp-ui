"use client";

import { useMemo, useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { Bootstrap } from "@/lib/domain/types";
import { categoryGroupOf } from "@/lib/domain/categories";
import { fmtPct } from "@/lib/format";
import { Segmented } from "./bento";
import { ChartTooltip } from "./chart-tooltip";
import { Money } from "./money";

type Mode = "tags" | "budgets" | "categories";

const PALETTE = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];
const paletteAt = (i: number) => PALETTE[i] ?? "var(--chart-other)";

export function DonutCard({ data }: { data: Bootstrap }) {
  const [mode, setMode] = useState<Mode>("tags");

  const slices = useMemo(() => {
    if (mode === "tags") {
      return [...data.byTag.debits]
        .filter((d) => d.value > 0)
        .sort((a, b) => b.value - a.value)
        .map((d, i) => ({ name: d.name, value: d.value, color: d.color || paletteAt(i) }));
    }
    if (mode === "budgets") {
      return data.budgets
        .filter((b) => b.kind === "SPENDING" && b.spent > 0)
        .sort((a, b) => b.spent - a.spent)
        .map((b, i) => ({ name: b.name, value: b.spent, color: paletteAt(i) }));
    }
    // Group spending points by our 16 visual category groups
    const map = new Map<string, { name: string; value: number; color: string }>();
    for (const s of data.spending) {
      if (s.amount <= 0) continue;
      const g = categoryGroupOf(s.categoryId);
      const prev = map.get(g.id);
      if (prev) prev.value += s.amount;
      else map.set(g.id, { name: g.label, value: s.amount, color: g.color });
    }
    return [...map.values()].sort((a, b) => b.value - a.value);
  }, [data, mode]);

  const total = slices.reduce((s, x) => s + x.value, 0) || data.totals.spent;
  const top = slices.slice(0, 6);
  const rest = slices.slice(6).reduce((s, x) => s + x.value, 0);
  const chartData = rest > 0 ? [...top, { name: "Outros", value: rest, color: "var(--chart-other)" }] : top;

  return (
    <div className="card p-5 flex flex-col justify-between">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h2 className="text-[15px] font-medium">Distribuição dos gastos</h2>
        <Segmented<Mode>
          label="Agrupar por"
          options={[
            { id: "tags", label: "Tags" },
            { id: "budgets", label: "Orçamentos" },
            { id: "categories", label: "Categorias" },
          ]}
          value={mode}
          onChange={setMode}
        />
      </div>

      {chartData.length === 0 ? (
        <div className="flex-1 flex items-center justify-center text-sm text-muted py-12">
          Sem gastos registrados neste mês.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
          <div className="sm:col-span-5 relative h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius="76%"
                  outerRadius="90%"
                  paddingAngle={3}
                  isAnimationActive={false}
                  strokeWidth={0}
                >
                  {chartData.map((entry, idx) => (
                    <Cell key={`${entry.name}-${idx}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    const d = payload?.[0]?.payload as (typeof chartData)[number] | undefined;
                    return active && d ? (
                      <ChartTooltip title={d.name} rows={[{ label: fmtPct((d.value / total) * 100), value: d.value, color: d.color }]} />
                    ) : null;
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[11px] text-muted">Gasto total</span>
              <Money value={data.totals.spent} cents={false} className="text-lg font-medium" />
            </div>
          </div>

          <ul className="sm:col-span-7 space-y-2.5">
            {chartData.map((item) => {
              const pct = total > 0 ? (item.value / total) * 100 : 0;
              return (
                <li key={item.name} className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                    <span className="font-medium truncate">{item.name}</span>
                    <span className="text-muted shrink-0">{fmtPct(pct)}</span>
                  </div>
                  <Money value={item.value} cents={false} className="font-medium shrink-0" />
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
