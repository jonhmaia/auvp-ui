"use client";

import { Area, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { fmtBRL0 } from "@/lib/format";
import { usePrefs } from "@/lib/prefs";
import { ChartLegend, ChartTooltip } from "./chart-tooltip";

export function PaceChart({
  points,
  limit,
}: {
  points: Array<{ day: number; ideal: number; actual: number | null }>;
  limit: number;
}) {
  const { prefs } = usePrefs();

  return (
    <div className="mt-3 space-y-3">
      <div className="h-48 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={points} margin={{ top: 10, right: 8, left: 8, bottom: 0 }}>
            <XAxis
              dataKey="day"
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 12, fill: "var(--muted)" }}
              ticks={[1, 5, 10, 15, 20, 25, points.length]}
              interval={0}
            />
            <YAxis hide domain={[0, "auto"]} />
            <Tooltip
              cursor={{ stroke: "var(--muted)", strokeOpacity: 0.4 }}
              content={({ active, payload }) => {
                const p = payload?.[0]?.payload as (typeof points)[number] | undefined;
                if (!active || !p) return null;
                return (
                  <ChartTooltip
                    title={`Dia ${p.day}`}
                    rows={[
                      ...(p.actual != null ? [{ label: "Gasto acumulado", value: p.actual, color: "var(--primary)" }] : []),
                      { label: "Ritmo ideal", value: p.ideal, color: "var(--muted)" },
                    ]}
                  />
                );
              }}
            />
            <Line type="linear" dataKey="ideal" stroke="var(--muted)" strokeOpacity={0.7} strokeWidth={1.5} strokeDasharray="6 4" dot={false} activeDot={false} isAnimationActive={false} />
            <Area
              type="monotone"
              dataKey="actual"
              stroke="var(--primary)"
              strokeWidth={2}
              strokeLinecap="round"
              fill="var(--primary)"
              fillOpacity={0.1}
              dot={false}
              activeDot={{ r: 5, strokeWidth: 2, stroke: "var(--surface)", fill: "var(--primary)" }}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <ChartLegend
        items={[
          { label: "Gasto acumulado", color: "var(--primary)" },
          { label: `Ritmo ideal até ${prefs.hideValues ? "R$ ••••" : fmtBRL0(limit)}`, color: "var(--muted)" },
        ]}
      />
    </div>
  );
}
