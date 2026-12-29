"use client";

import { useMemo, useState } from "react";
import type { Bootstrap } from "@/lib/domain/types";
import { categoryGroupOf } from "@/lib/domain/categories";
import { cn, fmtPct } from "@/lib/format";
import { Money } from "./money";

const SLOTS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)"];

// Geometry in viewBox units: an arc opening downward, slightly past 180°.
const CX = 100;
const CY = 98;
const R = 84;
const START = -196;
const SWEEP = 212;
const GAP = 5;

function point(deg: number, r = R) {
  const a = (deg * Math.PI) / 180;
  return `${(CX + r * Math.cos(a)).toFixed(2)} ${(CY + r * Math.sin(a)).toFixed(2)}`;
}
const arc = (from: number, to: number) => `M ${point(from)} A ${R} ${R} 0 ${to - from > 180 ? 1 : 0} 1 ${point(to)}`;

/** Top spending groups as a segmented gauge; hovering or focusing a group shows its amount in the middle. */
export function SpendGauge({ data }: { data: Bootstrap }) {
  const [focus, setFocus] = useState<string | null>(null);

  const { slices, total } = useMemo(() => {
    const map = new Map<string, { id: string; name: string; value: number }>();
    for (const s of data.spending) {
      if (s.amount <= 0) continue;
      const g = categoryGroupOf(s.categoryId);
      const cur = map.get(g.id);
      if (cur) cur.value += s.amount;
      else map.set(g.id, { id: g.id, name: g.label, value: s.amount });
    }
    const named = [...map.values()].filter((g) => g.id !== "other").sort((a, b) => b.value - a.value);
    const top = named.slice(0, SLOTS.length).map((g, i) => ({ ...g, color: SLOTS[i]! }));
    const sum = [...map.values()].reduce((acc, g) => acc + g.value, 0);
    const rest = sum - top.reduce((acc, g) => acc + g.value, 0);
    if (rest > 0.005) top.push({ id: "rest", name: "Outros", value: rest, color: "var(--chart-other)" });
    return { slices: top, total: sum };
  }, [data.spending]);

  if (total <= 0) {
    return <p className="flex flex-1 items-center justify-center py-12 text-sm text-muted">Sem gastos neste mês.</p>;
  }

  const usable = SWEEP - GAP * (slices.length - 1);
  // Tiny slices still need a visible sliver, so widen them and rescale the rest.
  const widths = slices.map((s) => Math.max(4, (s.value / total) * usable));
  const scale = usable / widths.reduce((a, b) => a + b, 0);
  const arcs = slices.map((s, i) => {
    const from = START + widths.slice(0, i).reduce((acc, w) => acc + w * scale + GAP, 0);
    return { ...s, from, to: from + widths[i]! * scale };
  });
  const focused = slices.find((s) => s.id === focus);

  return (
    <div className="flex flex-1 flex-col justify-between gap-4">
      <div className="relative mx-auto w-full max-w-[250px]">
        <svg viewBox="0 0 200 128" className="w-full" aria-hidden="true">
          {arcs.map((s) => (
            <g key={s.id} onMouseEnter={() => setFocus(s.id)} onMouseLeave={() => setFocus(null)}>
              <path d={arc(s.from, s.to)} fill="none" stroke="transparent" strokeWidth={26} />
              <path
                d={arc(s.from, s.to)}
                fill="none"
                stroke={s.color}
                strokeWidth={focus === s.id ? 11 : 6}
                className="transition-[stroke-width,opacity] duration-200"
                opacity={focus && focus !== s.id ? 0.35 : 1}
              />
            </g>
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-x-0 top-[44%] text-center">
          <div className="text-[11px] text-muted truncate px-10">{focused?.name ?? "Total"}</div>
          <Money value={focused?.value ?? data.totals.spent} split className="text-[22px] tracking-tight" />
        </div>
      </div>

      <ul className="space-y-1">
        {slices.map((s) => (
          <li
            key={s.id}
            onMouseEnter={() => setFocus(s.id)}
            onMouseLeave={() => setFocus(null)}
            className={cn("flex items-center gap-2.5 rounded-lg px-1.5 py-1 text-[13px] transition-colors", focus === s.id && "bg-surface-2")}
          >
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: s.color }} />
            <span className="flex-1 truncate">{s.name}</span>
            <span className="tabular-nums text-muted">{fmtPct(Math.round((s.value / total) * 100))}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
