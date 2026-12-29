"use client";

import { useMemo, useState } from "react";
import { Calendar as CalIcon, Check, ChevronLeft, ChevronRight, EyeOff, List, RotateCcw } from "lucide-react";
import { useAppShell } from "@/components/app-shell";
import { Segmented } from "@/components/bento";
import { MerchantAvatar } from "@/components/merchant-avatar";
import { Money } from "@/components/money";
import { addMonths, cn, fmtMonthLong, monthRange } from "@/lib/format";
import { useRecurrenceSource, useTransactions } from "@/lib/hooks";
import { usePrefs } from "@/lib/prefs";
import { buildMonthCalendar, detectRecurrences, type CalendarOccurrence } from "@/lib/recurrence/detect";

const WEEKDAYS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

export default function RecurrencesPage() {
  const { month, setMonth } = useAppShell();
  const { prefs, update } = usePrefs();
  const [view, setView] = useState<"calendar" | "list">("calendar");
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  const source = useRecurrenceSource(month);
  const range = monthRange(month);
  const monthTx = useTransactions({ from: range.from, to: range.to, limit: 300, page: 1 });

  const recurrences = useMemo(
    () => detectRecurrences(source.data?.items ?? [], prefs.dismissedRecurrences),
    [source.data, prefs.dismissedRecurrences],
  );

  const occurrences = useMemo(
    () => buildMonthCalendar(month, recurrences, monthTx.data?.items ?? []),
    [month, recurrences, monthTx.data],
  );

  const byDay = useMemo(() => {
    const map = new Map<number, CalendarOccurrence[]>();
    for (const o of occurrences) {
      const list = map.get(o.day) ?? [];
      list.push(o);
      map.set(o.day, list);
    }
    return map;
  }, [occurrences]);

  // Build Monday-first calendar grid for `month`
  const gridCells = useMemo(() => {
    const [y, m] = month.split("-").map(Number);
    const first = new Date(y!, m! - 1, 1);
    const daysInMonth = new Date(y!, m!, 0).getDate();
    const prevDays = new Date(y!, m! - 1, 0).getDate();
    // JS getDay(): Sun=0..Sat=6 -> Mon=0..Sun=6
    const offset = (first.getDay() + 6) % 7;

    const cells: Array<{ day: number; inMonth: boolean }> = [];
    for (let i = offset - 1; i >= 0; i--) cells.push({ day: prevDays - i, inMonth: false });
    for (let d = 1; d <= daysInMonth; d++) cells.push({ day: d, inMonth: true });
    while (cells.length % 7 !== 0) cells.push({ day: cells.length - (offset + daysInMonth) + 1, inMonth: false });
    return cells;
  }, [month]);

  const paidTotal = occurrences.filter((o) => o.paid).reduce((s, o) => s + o.amount, 0);
  const dueTotal = occurrences.filter((o) => !o.paid).reduce((s, o) => s + o.amount, 0);
  const today = new Date();
  const isCurrentMonth =
    `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}` === month;

  const dayList = selectedDay != null ? byDay.get(selectedDay) ?? [] : occurrences;

  function dismiss(id: string) {
    update((p) => ({
      ...p,
      dismissedRecurrences: [...new Set([...p.dismissedRecurrences, id])],
    }));
  }

  return (
    <div className="space-y-3">
      {/* View switcher & dismissed reset */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted">
          Detectamos assinaturas recorrentes e parcelas de cartão nos últimos 5 meses automaticamente.
        </p>
        <div className="flex items-center gap-2">
          {prefs.dismissedRecurrences.length > 0 && (
            <button
              type="button"
              onClick={() => update({ dismissedRecurrences: [] })}
              className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted hover:text-fg"
            >
              <RotateCcw className="h-3 w-3" /> Restaurar ocultas ({prefs.dismissedRecurrences.length})
            </button>
          )}
          <Segmented
            label="Visualização"
            className="bg-surface"
            options={[
              { id: "calendar", label: <><CalIcon className="h-3.5 w-3.5" /> Calendário</> },
              { id: "list", label: <><List className="h-3.5 w-3.5" /> Lista</> },
            ]}
            value={view}
            onChange={setView}
          />
        </div>
      </div>

      {view === "calendar" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
          {/* Calendar */}
          <div className="card lg:col-span-8 overflow-visible">
            <div className="hero-surface flex items-center justify-between rounded-b-none px-4 py-4">
              <button
                type="button"
                onClick={() => {
                  setSelectedDay(null);
                  setMonth(addMonths(month, -1));
                }}
                className="icon-chip"
                aria-label="Mês anterior"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <h2 className="text-lg font-medium">{fmtMonthLong(month)}</h2>
              <button
                type="button"
                onClick={() => {
                  setSelectedDay(null);
                  setMonth(addMonths(month, 1));
                }}
                className="icon-chip"
                aria-label="Próximo mês"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="p-3 sm:p-5">
              {/* Weekday headers */}
              <div className="grid grid-cols-7 text-center text-[11px] font-medium text-muted mb-2">
                {WEEKDAYS.map((w) => (
                  <div key={w} className="py-1">
                    {w}
                  </div>
                ))}
              </div>

              {/* Calendar days */}
              <div className="grid grid-cols-7 gap-1 sm:gap-2">
                {gridCells.map((cell, idx) => {
                  const items = cell.inMonth ? byDay.get(cell.day) ?? [] : [];
                  const allPaid = items.length > 0 && items.every((i) => i.paid);
                  const isToday = cell.inMonth && isCurrentMonth && cell.day === today.getDate();
                  const isSelected = cell.inMonth && selectedDay === cell.day;

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={!cell.inMonth}
                      onClick={() => setSelectedDay((d) => (d === cell.day ? null : cell.day))}
                      className={cn(
                        "relative min-h-[68px] sm:min-h-[82px] rounded-2xl p-1.5 flex flex-col items-center justify-center transition-all border",
                        !cell.inMonth && "opacity-25 border-transparent cursor-default",
                        cell.inMonth && !isSelected && "border-transparent hover:bg-surface-2/70",
                        isSelected && "border-primary bg-primary-soft/60",
                      )}
                    >
                      {items.length > 0 ? (
                        <>
                          <div className="relative flex items-center justify-center">
                            <MerchantAvatar
                              description={items[0]!.rawDescription}
                              categoryId={items[0]!.categoryId}
                              showBankBadge={false}
                              size="sm"
                              className="sm:scale-110"
                            />
                            {items.length > 1 && (
                              <span className="absolute -top-1.5 -right-2 rounded-full bg-surface border border-border px-1.5 py-0.2 text-[9px] font-medium text-fg">
                                +{items.length - 1}
                              </span>
                            )}
                          </div>
                          <span
                            className={cn(
                              "mt-1.5 inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-medium tabular-nums",
                              isToday
                                ? "bg-inverse text-inverse-fg"
                                : allPaid
                                  ? "bg-success-soft text-success"
                                  : "bg-surface-2 text-fg",
                            )}
                          >
                            {allPaid && <Check className="h-2.5 w-2.5" />}
                            {cell.day}
                          </span>
                        </>
                      ) : (
                        <span
                          className={cn(
                            "text-xs sm:text-sm font-medium tabular-nums flex h-7 w-7 items-center justify-center rounded-full",
                            isToday ? "bg-inverse text-inverse-fg font-medium" : "text-fg/80",
                          )}
                        >
                          {cell.day}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Footer Totals ("Pago ... A pagar ...") */}
              <div className="mt-5 pt-4 border-t border-border flex flex-wrap items-center justify-between gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-success" />
                  <span className="text-muted">Pago</span>
                  <Money value={paidTotal} className="font-medium" />
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-primary" />
                  <span className="text-muted">A pagar</span>
                  <Money value={dueTotal} className="font-medium" />
                </div>
              </div>
            </div>
          </div>

          {/* Right Panel: Selected Day or All Month Items */}
          <div className="card p-5 lg:col-span-4 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium">
                {selectedDay != null ? `Dia ${selectedDay}` : "Contas do mês"}
              </h2>
              {selectedDay != null && (
                <button
                  type="button"
                  onClick={() => setSelectedDay(null)}
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Ver todas
                </button>
              )}
            </div>

            {source.isLoading ? (
              <p className="text-xs text-muted py-6 text-center">Analisando histórico...</p>
            ) : dayList.length === 0 ? (
              <p className="text-xs text-muted py-6 text-center">
                {selectedDay != null ? "Nenhuma recorrência neste dia." : "Nenhuma recorrência ou parcela detectada."}
              </p>
            ) : (
              <ul className="divide-y divide-border/70">
                {dayList.map((o) => (
                  <li key={o.id} className="py-3 first:pt-0 last:pb-0 flex items-center gap-3">
                    <MerchantAvatar
                      description={o.rawDescription}
                      categoryId={o.categoryId}
                      bankLogo={o.bankLogo}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium truncate">{o.name}</div>
                      <div className="text-[11px] text-muted flex items-center gap-1.5">
                        <span>Dia {o.day}</span>
                        <span>·</span>
                        <span className={o.paid ? "text-success font-medium" : "text-primary font-medium"}>
                          {o.paid ? "Pago" : "Previsto"}
                        </span>
                        {o.installment && (
                          <span>
                            · {o.installment.current}/{o.installment.total}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-right shrink-0 flex items-center gap-1.5">
                      <Money value={o.amount} className="text-xs font-medium" />
                      <button
                        type="button"
                        onClick={() => dismiss(o.recurringId)}
                        className="rounded-lg p-1 text-muted/60 hover:text-danger hover:bg-danger-soft/50"
                        title="Não é recorrente (ocultar)"
                      >
                        <EyeOff className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : (
        /* List View */
        <div className="card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-border flex items-center justify-between text-xs">
            <span className="font-medium">{occurrences.length} recorrências e parcelas em {fmtMonthLong(month)}</span>
            <Money value={paidTotal + dueTotal} className="font-medium text-sm" />
          </div>
          <ul className="divide-y divide-border/70">
            {occurrences.map((o) => (
              <li key={o.id} className="px-5 py-3.5 flex items-center gap-3.5">
                <MerchantAvatar description={o.rawDescription} categoryId={o.categoryId} bankLogo={o.bankLogo} />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium truncate">{o.name}</div>
                  <div className="text-xs text-muted">
                    Dia {o.day} · {o.source === "installment" ? `Parcela ${o.installment?.current}/${o.installment?.total}` : "Recorrente mensal"}
                  </div>
                </div>
                <span
                  className={cn(
                    "rounded-full px-2.5 py-0.5 text-[11px] font-medium",
                    o.paid ? "bg-success-soft text-success" : "bg-primary-soft text-primary",
                  )}
                >
                  {o.paid ? "Pago" : "A pagar"}
                </span>
                <Money value={o.amount} className="text-sm font-medium shrink-0" />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
