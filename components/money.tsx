"use client";

import { cn, fmtBRL, fmtBRL0, fmtCompact } from "@/lib/format";
import { usePrefs } from "@/lib/prefs";

export function Money({
  value,
  cents = true,
  compact = false,
  signed = false,
  split = false,
  className,
}: {
  value: number | null | undefined;
  cents?: boolean;
  compact?: boolean;
  signed?: boolean;
  /** Headline figure: proportional digits with the cents faded back. */
  split?: boolean;
  className?: string;
}) {
  const { prefs } = usePrefs();
  const base = split ? "whitespace-nowrap" : "tabular-nums";

  if (prefs.hideValues) {
    return <span className={cn(base, "select-none tracking-tight", className)}>R$ ••••</span>;
  }
  if (value == null || Number.isNaN(value)) {
    return <span className={cn(base, className)}>—</span>;
  }
  const abs = Math.abs(value);
  const prefix = value < 0 ? "- " : signed && value > 0 ? "+ " : "";

  if (split) {
    const full = fmtBRL(abs);
    const comma = full.lastIndexOf(",");
    return (
      <span className={cn(base, className)}>
        {prefix}
        {full.slice(0, comma)}
        <span className="opacity-45">{full.slice(comma)}</span>
      </span>
    );
  }

  const formatted = compact ? fmtCompact(abs) : cents ? fmtBRL(abs) : fmtBRL0(abs);
  return <span className={cn(base, className)}>{prefix}{formatted}</span>;
}
