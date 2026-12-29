"use client";

import Link from "next/link";
import { AlertCircle, ArrowRight } from "lucide-react";
import { useAppShell } from "@/components/app-shell";
import { StatCard } from "@/components/bento";
import { DonutCard } from "@/components/donut-card";
import { Money } from "@/components/money";
import { cn, fmtPct } from "@/lib/format";
import { useBootstrap } from "@/lib/hooks";

export default function BudgetsPage() {
  const { month } = useAppShell();
  const boot = useBootstrap(month);
  const data = boot.data;

  if (boot.isLoading && !data) {
    return <div className="card p-8 text-center text-sm text-muted">Carregando orçamentos...</div>;
  }
  if (!data) return null;

  return (
    <div className="space-y-3">
      {/* Top Totals */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Renda do ciclo" value={<Money value={data.totals.income} split />} />
        <StatCard label="Gastos" value={<Money value={data.totals.spent} split />} hint={`${fmtPct(data.totals.utilized)} do planejado`} />
        <StatCard label="Investido no ciclo" value={<Money value={data.totals.invested} split />} />
        <StatCard label="Sem orçamento" value={<Money value={data.totals.uncategorized} split />} />
      </div>

      {/* Uncategorized Callout */}
      {data.totals.uncategorized > 0 && (
        <div className="card p-4 border-warning/30 bg-warning-soft flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs">
            <AlertCircle className="h-4 w-4 text-warning shrink-0" />
            <span>
              Existem <Money value={data.totals.uncategorized} className="font-medium" /> em saídas sem orçamento atribuído neste mês.
            </span>
          </div>
          <Link
            href="/transacoes"
            className="inline-flex items-center gap-1 rounded-full btn-solid px-4 py-2 text-xs font-medium"
          >
            Categorizar no extrato <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      )}

      <DonutCard data={data} />

      {/* AUVP 6 Pillars Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {data.budgets.map((b) => {
          const isSavings = b.kind === "SAVINGS";
          const over = !isSavings && b.utilized > 100;
          const pct = Math.min(100, Math.max(0, b.utilized));

          return (
            <section key={b.id} className="card p-5 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span
                    className={cn(
                      "inline-block rounded-full px-2 py-0.5 text-[10px] font-medium mb-1.5",
                      "bg-surface-2 text-muted",
                    )}
                  >
                    {isSavings ? "Poupança / Aporte" : "Meta de gasto"} · {b.goalPct}% da renda
                  </span>
                  <h2 className="text-base font-medium">{b.name}</h2>
                </div>
                <span
                  className={cn(
                    "text-sm font-medium tabular-nums",
                    over ? "text-danger" : "text-fg",
                  )}
                >
                  {fmtPct(b.utilized)}
                </span>
              </div>

              <div className="space-y-2">
                <div className="h-2 rounded-full bg-surface-3 overflow-hidden">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all",
                      over ? "bg-danger" : "bg-primary",
                    )}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="flex items-baseline justify-between text-xs">
                  <div>
                    <span className="text-muted">{isSavings ? "Aportado: " : "Gasto: "}</span>
                    <Money value={b.spent} cents={false} className="font-medium" />
                  </div>
                  <div className="text-muted">
                    Meta <Money value={b.planned} cents={false} className="font-medium text-fg" />
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-border flex items-center justify-between text-xs">
                <span className="text-muted">{b.txCount} lançamento{b.txCount !== 1 ? "s" : ""}</span>
                <span className={cn("font-medium", b.remaining < 0 && !isSavings ? "text-danger" : "text-muted")}>
                  {b.remaining >= 0 ? "Restante: " : isSavings ? "Acima da meta: " : "Excedido: "}
                  <Money value={Math.abs(b.remaining)} cents={false} />
                </span>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
