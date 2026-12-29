"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Filter, Search, Sparkles, X } from "lucide-react";
import { useAppShell } from "@/components/app-shell";
import { Segmented, StatCard } from "@/components/bento";
import { EditTxSheet } from "@/components/edit-tx-sheet";
import { MerchantAvatar } from "@/components/merchant-avatar";
import { Money } from "@/components/money";
import { categoryName } from "@/lib/domain/categories";
import type { Tx } from "@/lib/domain/types";
import { cn, fmtDateLong, ymd } from "@/lib/format";
import { useBootstrap, usePatchTx, useTransactions } from "@/lib/hooks";
import { resolveMerchant } from "@/lib/merchants/engine";

type RangePreset = "30d" | "90d" | "month" | "all";

function presetDates(preset: RangePreset): { from?: string; to?: string } {
  const now = new Date();
  if (preset === "all") return {};
  if (preset === "month") {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return { from: ymd(start), to: ymd(now) };
  }
  const days = preset === "30d" ? 30 : 90;
  const start = new Date(now.getTime() - days * 86400_000);
  return { from: ymd(start), to: ymd(now) };
}

export default function TransactionsPage() {
  const { month } = useAppShell();
  const boot = useBootstrap(month);
  const patchTx = usePatchTx();

  const [search, setSearch] = useState("");
  const [preset, setPreset] = useState<RangePreset>("30d");
  const [type, setType] = useState<"" | "DEBIT" | "CREDIT">("");
  const [accountId, setAccountId] = useState<number | null>(null);
  const [tagId, setTagId] = useState<number | null>(null);
  const [budgetId, setBudgetId] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Tx | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  const dates = useMemo(() => presetDates(preset), [preset]);
  const query = useTransactions({
    ...dates,
    page,
    limit: 50,
    type,
    description: search.trim() || undefined,
    accountId,
    tagId,
    budgetId,
  });

  const canWrite = boot.data?.capabilities.write ?? false;
  const tagsById = useMemo(() => new Map((boot.data?.tags ?? []).map((t) => [t.id, t])), [boot.data?.tags]);
  const budgetsByKey = useMemo(() => new Map((boot.data?.budgets ?? []).map((b) => [b.key, b])), [boot.data?.budgets]);

  // Group transactions by YYYY-MM-DD
  const grouped = useMemo(() => {
    const map = new Map<string, Tx[]>();
    for (const tx of query.data?.items ?? []) {
      const k = tx.date.slice(0, 10);
      const list = map.get(k) ?? [];
      list.push(tx);
      map.set(k, list);
    }
    return [...map.entries()];
  }, [query.data]);

  const activeFilterCount = [type, accountId, tagId, budgetId].filter(Boolean).length;

  function clearFilters() {
    setType("");
    setAccountId(null);
    setTagId(null);
    setBudgetId(null);
    setPage(1);
  }

  async function applyAutoSuggestion(e: React.MouseEvent, tx: Tx, catId: number | null, budId: number | null) {
    e.stopPropagation();
    await patchTx.mutateAsync({
      id: tx.id,
      ...(catId ? { categoriaId: catId } : {}),
      ...(budId && tx.type === "DEBIT" ? { orcamentoId: budId } : {}),
    });
  }

  return (
    <div className="space-y-3">
      {/* Search + Quick Period + Filter Toggle */}
      <div className="card p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Buscar por loja, PIX, observação..."
              className="w-full rounded-full border border-border bg-surface-2 pl-10 pr-4 py-2.5 text-sm outline-none focus:border-primary"
            />
          </div>

          <div className="flex items-center gap-2">
            <Segmented<RangePreset>
              label="Período"
              options={[
                { id: "month", label: "Mês" },
                { id: "30d", label: "30d" },
                { id: "90d", label: "90d" },
                { id: "all", label: "Tudo" },
              ]}
              value={preset}
              onChange={(id) => {
                setPreset(id);
                setPage(1);
              }}
            />

            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-colors",
                showFilters || activeFilterCount > 0
                  ? "border-primary bg-primary-soft text-primary"
                  : "border-border bg-surface-2 text-muted hover:text-fg",
              )}
            >
              <Filter className="h-3.5 w-3.5" />
              Filtros
              {activeFilterCount > 0 && (
                <span className="rounded-full bg-primary text-primary-fg px-1.5 text-[10px]">{activeFilterCount}</span>
              )}
            </button>
          </div>
        </div>

        {/* Expandable Filters */}
        {showFilters && (
          <div className="pt-3 border-t border-border grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <select
              value={type}
              onChange={(e) => {
                setType(e.target.value as "" | "DEBIT" | "CREDIT");
                setPage(1);
              }}
              className="rounded-xl border border-border bg-surface-2 px-3 py-2 text-xs outline-none focus:border-primary"
            >
              <option value="">Entradas e saídas</option>
              <option value="DEBIT">Apenas saídas</option>
              <option value="CREDIT">Apenas entradas</option>
            </select>

            <select
              value={accountId ?? ""}
              onChange={(e) => {
                setAccountId(e.target.value ? Number(e.target.value) : null);
                setPage(1);
              }}
              className="rounded-xl border border-border bg-surface-2 px-3 py-2 text-xs outline-none focus:border-primary"
            >
              <option value="">Todas as contas e cartões</option>
              {(boot.data?.accounts ?? []).map((a) => (
                <option key={a.id} value={a.id}>
                  {a.bankName ? `${a.bankName} · ` : ""}{a.name}
                </option>
              ))}
            </select>

            <select
              value={tagId ?? ""}
              onChange={(e) => {
                setTagId(e.target.value ? Number(e.target.value) : null);
                setPage(1);
              }}
              className="rounded-xl border border-border bg-surface-2 px-3 py-2 text-xs outline-none focus:border-primary"
            >
              <option value="">Todas as tags</option>
              {(boot.data?.tags ?? []).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>

            <div className="flex gap-2">
              <select
                value={budgetId ?? ""}
                onChange={(e) => {
                  setBudgetId(e.target.value ? Number(e.target.value) : null);
                  setPage(1);
                }}
                className="flex-1 rounded-xl border border-border bg-surface-2 px-3 py-2 text-xs outline-none focus:border-primary"
              >
                <option value="">Todos os orçamentos</option>
                {(boot.data?.budgets ?? []).map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="rounded-xl border border-border px-2.5 text-muted hover:text-fg"
                  title="Limpar filtros"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Filtered Totals Strip */}
      {query.data && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <StatCard className="col-span-2 sm:col-span-1" label="Transações" value={query.data.totalCount.toLocaleString("pt-BR")} />
          <StatCard label="Entradas" value={<Money value={query.data.credits} split />} />
          <StatCard label="Gastos" value={<Money value={query.data.debits == null ? null : Math.abs(query.data.debits)} split />} />
        </div>
      )}

      {/* Daily Grouped List */}
      {query.isLoading ? (
        <div className="card p-8 text-center text-sm text-muted">Carregando transações...</div>
      ) : grouped.length === 0 ? (
        <div className="card p-10 text-center space-y-2">
          <div className="text-sm font-medium">Nenhuma transação encontrada</div>
          <p className="text-xs text-muted">Tente ampliar o período ou limpar os filtros.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {grouped.map(([dayIso, items]) => {
            const daySum = items
              .filter((t) => !t.ignored && !t.internalTransfer)
              .reduce((s, t) => s + t.amount, 0);
            return (
              <section key={dayIso} className="card overflow-hidden">
                <div className="flex items-center justify-between px-5 py-2.5 border-b border-border text-xs">
                  <span className="font-medium capitalize">{fmtDateLong(`${dayIso}T12:00:00`)}</span>
                  <Money value={daySum} signed className="font-medium text-muted" />
                </div>

                <ul className="divide-y divide-border/70">
                  {items.map((tx) => {
                    const m = resolveMerchant({
                      description: tx.description,
                      categoryId: tx.categoryId,
                      operationType: tx.operationType,
                      counterpart: tx.counterpart,
                    });
                    const suggestedBudget =
                      tx.type === "DEBIT" && !tx.budgetId && m.suggestedBudgetKey
                        ? budgetsByKey.get(m.suggestedBudgetKey) ?? null
                        : null;
                    const hasSuggestion = Boolean(canWrite && !tx.ignored && (m.suggestedCategoryId || suggestedBudget));

                    return (
                      <li
                        key={tx.id}
                        onClick={() => setSelected(tx)}
                        className={cn(
                          "px-4 sm:px-5 py-3.5 flex items-center gap-3.5 hover:bg-surface-2/50 cursor-pointer transition-colors",
                          tx.ignored && "opacity-55",
                        )}
                      >
                        <MerchantAvatar
                          description={tx.description}
                          categoryId={tx.categoryId}
                          operationType={tx.operationType}
                          counterpart={tx.counterpart}
                          bankLogo={tx.bankLogo}
                        />

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium truncate">{m.cleanName}</span>
                            {tx.installment && (
                              <span className="rounded-md bg-surface-2 px-1.5 py-0.5 text-[10px] font-medium text-muted shrink-0">
                                {tx.installment.current}/{tx.installment.total}
                              </span>
                            )}
                            {tx.internalTransfer && (
                              <span className="rounded-md bg-surface-2 px-1.5 py-0.5 text-[10px] font-medium text-muted shrink-0">
                                Transf. interna
                              </span>
                            )}
                            {tx.ignored && (
                              <span className="rounded-md bg-warning-soft px-1.5 py-0.5 text-[10px] font-medium text-warning shrink-0">
                                Ignorada
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
                            <span>{categoryName(tx.categoryId)}</span>
                            {tx.budgetName && (
                              <>
                                <span>·</span>
                                <span className="font-medium text-fg/80">{tx.budgetName}</span>
                              </>
                            )}
                            {tx.accountName && (
                              <>
                                <span className="hidden sm:inline">·</span>
                                <span className="hidden sm:inline truncate max-w-[180px]">
                                  {tx.accountName}
                                  {tx.cardLast4 ? ` ••${tx.cardLast4}` : ""}
                                </span>
                              </>
                            )}
                            {tx.tagIds.map((tid) => {
                              const tag = tagsById.get(tid);
                              if (!tag) return null;
                              return (
                                <span
                                  key={tid}
                                  className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-medium text-fg"
                                >
                                  <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: tag.color }} />
                                  {tag.name}
                                </span>
                              );
                            })}
                          </div>

                          {hasSuggestion && (
                            <button
                              type="button"
                              onClick={(e) =>
                                applyAutoSuggestion(e, tx, m.suggestedCategoryId, suggestedBudget?.id ?? null)
                              }
                              className="inline-flex items-center gap-1 rounded-full bg-primary-soft text-primary px-2.5 py-0.5 text-[11px] font-medium hover:opacity-90"
                            >
                              <Sparkles className="h-3 w-3" />
                              Aplicar: {suggestedBudget?.name || categoryName(m.suggestedCategoryId)}
                            </button>
                          )}
                        </div>

                        <Money
                          value={tx.amount}
                          signed
                          className={cn(
                            "text-sm font-medium shrink-0",
                            tx.type === "CREDIT" ? "text-success" : "text-fg",
                          )}
                        />
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {query.data && query.data.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 rounded-full bg-surface hover:bg-surface-2 px-4 py-2 text-xs font-medium disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Anterior
          </button>
          <span className="text-xs text-muted tabular-nums">
            Página <strong>{query.data.page}</strong> de {query.data.totalPages}
          </span>
          <button
            type="button"
            disabled={page >= query.data.totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="inline-flex items-center gap-1 rounded-full bg-surface hover:bg-surface-2 px-4 py-2 text-xs font-medium disabled:opacity-40"
          >
            Próxima <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <EditTxSheet
        tx={selected}
        onClose={() => setSelected(null)}
        canWrite={canWrite}
        budgets={boot.data?.budgets ?? []}
        tags={boot.data?.tags ?? []}
      />
    </div>
  );
}
