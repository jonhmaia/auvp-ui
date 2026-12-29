"use client";

import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { CashflowMonth } from "@/lib/domain/types";
import { fmtMonthLong, fmtMonthShort } from "@/lib/format";
import { usePrefs } from "@/lib/prefs";
import { ChartLegend, ChartTooltip } from "./chart-tooltip";

const SERIES = [
  { key: "expense", label: "Gastos", color: "var(--stack-1)" },
  { key: "contributions", label: "Aportes", color: "var(--stack-2)" },
  { key: "left", label: "Sobra", color: "var(--stack-3)" },
] as const;

const axisLabel = (v: number) => (v >= 1000 ? `${(v / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil` : String(v));

/** What each month's money became: spent, invested, or left over. */
export function MonthStackChart({ months }: { months: CashflowMonth[] }) {
  const { prefs } = usePrefs();
  const rows = months.map((m) => ({
    ...m,
    contributions: Math.max(0, m.contributions),
    left: Math.max(0, m.income - m.expense - Math.max(0, m.contributions)),
  }));

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div className="min-h-[210px] flex-1">
        <ResponsiveContainer width="100%" height="100%" minHeight={210}>
          <BarChart data={rows} margin={{ top: 8, right: 0, left: 0, bottom: 0 }} barCategoryGap="18%">
            <XAxis
              dataKey="month"
              tickFormatter={(v: string) => fmtMonthShort(v).split("/")[0]!}
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 12, fill: "var(--muted)" }}
              dy={6}
            />
            <YAxis
              width={52}
              tickLine={false}
              axisLine={false}
              tickCount={4}
              tick={{ fontSize: 12, fill: "var(--muted)" }}
              tickFormatter={(v: number) => (prefs.hideValues ? "•••" : axisLabel(v))}
            />
            <Tooltip
              cursor={{ fill: "var(--surface-2)", radius: 12 }}
              content={({ active, payload }) => {
                const m = payload?.[0]?.payload as (typeof rows)[number] | undefined;
                if (!active || !m) return null;
                return (
                  <ChartTooltip
                    title={fmtMonthLong(m.month)}
                    rows={[
                      { label: "Entradas", value: m.income },
                      ...[...SERIES].reverse().map((s) => ({ label: s.label, value: m[s.key], color: s.color })),
                    ]}
                  />
                );
              }}
            />
            {SERIES.map((s) => (
              <Bar
                key={s.key}
                dataKey={s.key}
                name={s.label}
                stackId="m"
                fill={s.color}
                stroke="var(--surface)"
                strokeWidth={2}
                radius={6}
                maxBarSize={56}
                isAnimationActive={false}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ChartLegend items={SERIES.map((s) => ({ label: s.label, color: s.color }))} />
    </div>
  );
}
