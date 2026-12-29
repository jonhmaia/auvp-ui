import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight, TrendingDown, TrendingUp } from "lucide-react";
import { cn, fmtPct } from "@/lib/format";

/** Round "open" button that sits in the top-right corner of a tile. */
export function OpenLink({ href, label, className }: { href: string; label: string; className?: string }) {
  return (
    <Link href={href} aria-label={label} title={label} className={cn("icon-chip", className)}>
      <ArrowUpRight className="h-4 w-4" />
    </Link>
  );
}

/** Tile header: plain title on the left, controls and/or the open button on the right. */
export function CardHead({
  title,
  href,
  hrefLabel,
  children,
  className,
}: {
  title: ReactNode;
  href?: string;
  hrefLabel?: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center justify-between gap-3 min-h-9", className)}>
      <h2 className="text-[15px] font-medium leading-tight min-w-0">{title}</h2>
      <div className="flex items-center gap-2 shrink-0">
        {children}
        {href && <OpenLink href={href} label={hrefLabel ?? "Abrir detalhes"} />}
      </div>
    </div>
  );
}

/** Small tile with one figure. */
export function StatCard({
  label,
  value,
  hint,
  badge,
  href,
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  badge?: ReactNode;
  href?: string;
  className?: string;
}) {
  return (
    <section className={cn("card p-4 sm:p-5 flex flex-col justify-between gap-3 min-w-0", className)}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-medium truncate">{label}</h2>
        {badge}
        {href && <OpenLink href={href} label={`Abrir ${label.toLowerCase()}`} />}
      </div>
      <div className="min-w-0">
        <div className="text-xl sm:text-[26px] leading-tight tracking-tight">{value}</div>
        {hint && <div className="text-xs text-muted mt-1">{hint}</div>}
      </div>
    </section>
  );
}

/** Change vs. the previous month. Neutral on purpose: up is not always good. */
export function DeltaPill({ value, className }: { value: number | null; className?: string }) {
  if (value == null || !Number.isFinite(value)) return null;
  const Icon = value >= 0 ? TrendingUp : TrendingDown;
  return (
    <span
      title="Comparado ao mês anterior"
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-muted shrink-0",
        className,
      )}
    >
      <Icon className="h-3 w-3" />
      {fmtPct(Math.abs(Math.round(value)))}
    </span>
  );
}

/** Pill switcher; the active option is the white (inverse) pill. */
export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  label,
  className,
}: {
  options: ReadonlyArray<{ id: T; label: ReactNode }>;
  value: T;
  onChange: (id: T) => void;
  label: string;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={cn("inline-flex rounded-full bg-surface-2 p-1 text-xs font-medium", className)}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className={cn(
            "inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 transition-colors",
            value === o.id ? "bg-inverse text-inverse-fg" : "text-muted hover:text-fg",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
