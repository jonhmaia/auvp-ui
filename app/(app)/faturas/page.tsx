"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Palette } from "lucide-react";
import { CardArtPicker } from "@/components/card-art-picker";
import { CreditCardVisual } from "@/components/credit-card-visual";
import { Money } from "@/components/money";
import { apiFetch } from "@/lib/api-client";
import type { CardArtwork } from "@/lib/cards/catalog";
import { resolveCardArtwork } from "@/lib/cards/matcher";
import type { Account } from "@/lib/domain/types";
import { cn, fmtDate, fmtPct } from "@/lib/format";
import { useBills } from "@/lib/hooks";
import { usePrefs } from "@/lib/prefs";

interface BillDetailTx {
  id?: string | number;
  description?: string;
  descricao?: string;
  amount?: number;
  valor?: number;
  date?: string;
  data?: string;
}

export default function BillsPage() {
  const { prefs, update } = usePrefs();
  const query = useBills();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [billTx, setBillTx] = useState<Record<string, { loading: boolean; items: BillDetailTx[]; syncing?: boolean }>>({});
  const [pickerCard, setPickerCard] = useState<{ account: Account; level?: string | null } | null>(null);

  async function toggleBill(externalId: string | null, billId: string) {
    if (!externalId) return;
    if (expanded === billId) {
      setExpanded(null);
      return;
    }
    setExpanded(billId);
    if (billTx[billId]) return;

    setBillTx((prev) => ({ ...prev, [billId]: { loading: true, items: [] } }));
    try {
      const res = await apiFetch<{ transacoes?: BillDetailTx[]; transactions?: BillDetailTx[]; syncing?: boolean }>(
        `/api/bills/${encodeURIComponent(externalId)}?faturaId=${encodeURIComponent(billId)}`,
      );
      setBillTx((prev) => ({
        ...prev,
        [billId]: { loading: false, items: res.transacoes ?? res.transactions ?? [], syncing: res.syncing },
      }));
    } catch {
      setBillTx((prev) => ({ ...prev, [billId]: { loading: false, items: [] } }));
    }
  }

  function setOverride(accountId: number, art: CardArtwork) {
    update((p) => ({
      ...p,
      cardArtOverrides: { ...p.cardArtOverrides, [String(accountId)]: art.id },
    }));
  }

  function resetOverride(accountId: number) {
    update((p) => {
      const next = { ...p.cardArtOverrides };
      delete next[String(accountId)];
      return { ...p, cardArtOverrides: next };
    });
  }

  const cards = query.data?.cards ?? [];
  const totalDebt = cards.reduce((s, c) => s + (c.account.cardDebt ?? 0), 0);

  const pickerMatch = pickerCard
    ? resolveCardArtwork(
        {
          id: pickerCard.account.id,
          name: pickerCard.account.name,
          bankName: pickerCard.account.bankName,
          brand: pickerCard.account.brand,
          level: pickerCard.level,
        },
        prefs.cardArtOverrides,
      )
    : null;

  return (
    <div className="space-y-3">
      <section className="hero-surface flex min-h-40 flex-col justify-between gap-4 p-5 sm:p-6">
        <h2 className="text-[17px] font-medium">Total nas faturas</h2>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <Money value={totalDebt} split className="text-[42px] leading-none tracking-tight sm:text-[56px]" />
          <span className="rounded-full bg-white/75 px-3 py-1.5 text-xs font-medium">
            {cards.length === 1 ? "1 cartão ativo" : `${cards.length} cartões ativos`}
          </span>
        </div>
      </section>

      {query.isLoading ? (
        <div className="card p-8 text-center text-sm text-muted">Carregando cartões e faturas...</div>
      ) : cards.length === 0 ? (
        <div className="card p-10 text-center text-sm text-muted">Nenhum cartão de crédito conectado.</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {cards.map((card) => {
            const debt = card.account.cardDebt ?? 0;
            const limitTotal = card.limitTotal;
            const usedPct = limitTotal && limitTotal > 0 ? Math.min(100, (debt / limitTotal) * 100) : null;
            const match = resolveCardArtwork(
              {
                id: card.account.id,
                name: card.account.name,
                bankName: card.account.bankName,
                brand: card.account.brand,
                level: card.level,
              },
              prefs.cardArtOverrides,
            );

            return (
              <section key={card.account.id} className="card p-5 space-y-5">
                {/* Physical Card Artwork + Info Header */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="relative group w-44 sm:w-40 shrink-0">
                    <CreditCardVisual
                      artwork={match?.card ?? null}
                      name={card.account.name}
                      bankName={card.account.bankName}
                      bankLogo={card.account.bankLogo}
                      bankColor={card.account.bankColor}
                      brand={card.account.brand}
                      number={card.account.number}
                      size="sm"
                      className="w-full"
                    />
                    <button
                      type="button"
                      onClick={() => setPickerCard({ account: card.account, level: card.level })}
                      className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 rounded-full bg-black/65 backdrop-blur-md px-2 py-1 text-[10px] font-medium text-white ring-1 ring-white/15 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity"
                      title="Trocar arte do cartão (181 modelos)"
                    >
                      <Palette className="h-3 w-3" /> Arte
                    </button>
                  </div>

                  <div className="flex-1 min-w-0 flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="font-medium text-base leading-snug">
                        {match?.card.name || card.account.name}
                      </div>
                      <div className="text-xs text-muted">
                        {card.account.bankName || "Cartão"}
                        {card.account.number ? ` ••${card.account.number}` : ""}
                        {match?.card.brand ? ` · ${match.card.brand}` : card.account.brand && card.account.brand !== "OTHER" ? ` · ${card.account.brand}` : ""}
                      </div>
                      <button
                        type="button"
                        onClick={() => setPickerCard({ account: card.account, level: card.level })}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline pt-0.5"
                      >
                        <Palette className="h-3 w-3" /> Trocar arte do cartão
                      </button>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-[11px] text-muted">Fatura / Saldo</div>
                      <Money value={debt} className="text-lg font-medium" />
                    </div>
                  </div>
                </div>

                {/* Limit Bar */}
                {limitTotal != null && limitTotal > 0 && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted">Limite utilizado ({fmtPct(usedPct ?? 0)})</span>
                      <span className="font-medium">
                        Disponível: <Money value={card.limitAvailable} cents={false} className="font-medium" /> de{" "}
                        <Money value={limitTotal} cents={false} />
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-surface-3 overflow-hidden">
                      <div
                        className={cn("h-full rounded-full", (usedPct ?? 0) > 85 ? "bg-danger" : "bg-primary")}
                        style={{ width: `${usedPct ?? 0}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Open Bill Estimate */}
                {card.estimate && (
                  <div className="rounded-2xl bg-surface-2 p-4 grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <div className="text-muted">Compras</div>
                      <Money value={card.estimate.totalPurchases} cents={false} className="font-medium text-sm mt-0.5 block" />
                    </div>
                    <div>
                      <div className="text-muted">Antecipado</div>
                      <Money value={card.estimate.totalAnticipated} cents={false} className="font-medium text-sm mt-0.5 block" />
                    </div>
                    <div>
                      <div className="text-muted">Projeção</div>
                      <Money value={card.estimate.projectedTotal} cents={false} className="font-medium text-sm mt-0.5 block" />
                    </div>
                  </div>
                )}

                {/* Closed / Historical Bills */}
                <div className="space-y-2">
                  <div className="text-xs font-medium text-muted">Histórico de faturas</div>
                  {card.bills.length === 0 ? (
                    <p className="text-xs text-muted py-2">
                      Nenhuma fatura fechada publicada pelo banco ainda (usando estimativa aberta acima).
                    </p>
                  ) : (
                    <ul className="divide-y divide-border/70 border border-border rounded-2xl overflow-hidden">
                      {card.bills.slice(0, 6).map((b) => {
                        const isOpen = expanded === b.id;
                        const detail = billTx[b.id];
                        return (
                          <li key={b.id}>
                            <button
                              type="button"
                              onClick={() => toggleBill(card.account.externalId, b.id)}
                              className="w-full px-4 py-3 flex items-center justify-between gap-2 text-xs hover:bg-surface-2/50 transition-colors"
                            >
                              <div className="flex items-center gap-2">
                                <span className="font-medium">
                                  Venc. {b.dueDate ? fmtDate(b.dueDate) : "—"}
                                </span>
                                {b.status && (
                                  <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-medium text-muted">
                                    {b.status === "CLOSED" ? "Fechada" : b.status === "OPEN" ? "Aberta" : b.status}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                <Money value={b.total} className="font-medium text-sm" />
                                {isOpen ? <ChevronUp className="h-3.5 w-3.5 text-muted" /> : <ChevronDown className="h-3.5 w-3.5 text-muted" />}
                              </div>
                            </button>

                            {isOpen && (
                              <div className="bg-surface-2/50 px-4 py-3 border-t border-border/70 space-y-2 text-xs">
                                {detail?.syncing && (
                                  <div className="rounded-lg bg-warning-soft text-warning px-2.5 py-1.5 text-[11px]">
                                    Reconciliação com o banco em andamento — os valores podem mudar.
                                  </div>
                                )}
                                {detail?.loading ? (
                                  <div className="text-muted py-2">Carregando lançamentos da fatura...</div>
                                ) : (detail?.items.length ?? 0) === 0 ? (
                                  <div className="text-muted py-2">Sem lançamentos detalhados para esta fatura.</div>
                                ) : (
                                  <ul className="space-y-1.5 max-h-56 overflow-y-auto">
                                    {detail!.items.map((t, i) => (
                                      <li key={String(t.id ?? i)} className="flex justify-between gap-2">
                                        <span className="truncate text-fg/90">{t.description || t.descricao || "Lançamento"}</span>
                                        <Money value={t.amount ?? t.valor ?? 0} className="font-medium shrink-0" />
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <CardArtPicker
        open={Boolean(pickerCard)}
        onOpenChange={(o) => !o && setPickerCard(null)}
        cardLabel={
          pickerCard
            ? pickerCard.account.bankName
              ? `${pickerCard.account.bankName} · ${pickerCard.account.name}`
              : pickerCard.account.name
            : ""
        }
        currentId={pickerMatch?.card.id ?? null}
        isManual={pickerMatch?.source === "manual"}
        onSelect={(art) => pickerCard && setOverride(pickerCard.account.id, art)}
        onResetAuto={() => pickerCard && resetOverride(pickerCard.account.id)}
      />
    </div>
  );
}
