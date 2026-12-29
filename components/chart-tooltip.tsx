"use client";

import { fmtBRL } from "@/lib/format";
import { usePrefs } from "@/lib/prefs";

/** Shared tooltip body for every chart: title, then one colored row per value. */
export function ChartTooltip({
  title,
  rows,
}: {
  title: string;
  rows: Array<{ label: string; value: number; color?: string }>;
}) {
  const { prefs } = usePrefs();
  return (
    <div className="min-w-44 rounded-2xl border border-border bg-surface-2 px-3.5 py-2.5 text-xs shadow-2xl">
      <div className="mb-1.5 font-medium">{title}</div>
      <ul className="space-y-1">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full" style={{ background: r.color ?? "transparent" }} />
            <span className="flex-1 text-muted">{r.label}</span>
            <span className="tabular-nums">{prefs.hideValues ? "R$ ••••" : fmtBRL(r.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ChartLegend({ items }: { items: Array<{ label: string; color: string }> }) {
  return (
    <ul className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-xs text-muted">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ background: i.color }} />
          {i.label}
        </li>
      ))}
    </ul>
  );
}
