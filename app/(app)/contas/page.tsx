"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, RefreshCw, WifiOff } from "lucide-react";
import { useAppShell } from "@/components/app-shell";
import { BankLogo } from "@/components/bank-logo";
import { StatCard } from "@/components/bento";
import { CardArtPicker } from "@/components/card-art-picker";
import { CreditCardVisual } from "@/components/credit-card-visual";
import { Money } from "@/components/money";
import type { CardArtwork } from "@/lib/cards/catalog";
import { resolveCardArtwork } from "@/lib/cards/matcher";
import type { Account } from "@/lib/domain/types";
import { cn, fmtDateTime } from "@/lib/format";
import { useBootstrap, useResync } from "@/lib/hooks";
import { usePrefs } from "@/lib/prefs";

const SUBTYPE_LABEL: Record<string, string> = {
  CHECKING_ACCOUNT: "Conta Corrente",
  SAVINGS_ACCOUNT: "Poupança",
  CREDIT_CARD: "Cartão de Crédito",
};

export default function AccountsPage() {
  const { month } = useAppShell();
  const { prefs, update } = usePrefs();
  const boot = useBootstrap(month);
  const resync = useResync();
  const [pickerCard, setPickerCard] = useState<Account | null>(null);

  const data = boot.data;
  if (boot.isLoading && !data) {
    return <div className="card p-8 text-center text-sm text-muted">Carregando contas e conexões...</div>;
  }
  if (!data) return null;

  const banks = data.accounts.filter((a) => a.type === "BANK");
  const cards = data.accounts.filter((a) => a.type === "CREDIT" || a.subtype === "CREDIT_CARD");
  const canWrite = data.capabilities.write;
  const pickerMatch = pickerCard
    ? resolveCardArtwork(
        { id: pickerCard.id, name: pickerCard.name, bankName: pickerCard.bankName, brand: pickerCard.brand },
        prefs.cardArtOverrides,
      )
    : null;

  function setOverride(accountId: number, art: CardArtwork) {
    update((p) => ({ ...p, cardArtOverrides: { ...p.cardArtOverrides, [String(accountId)]: art.id } }));
  }

  function resetOverride(accountId: number) {
    update((p) => {
      const next = { ...p.cardArtOverrides };
      delete next[String(accountId)];
      return { ...p, cardArtOverrides: next };
    });
  }

  return (
    <div className="space-y-3">
      {/* Top summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <section className="hero-surface flex flex-col justify-between gap-4 p-5">
          <h2 className="text-[15px] font-medium">Saldo em contas</h2>
          <div>
            <Money value={data.accountsSummary.checking} split className="text-[34px] leading-tight tracking-tight" />
            <div className="text-xs opacity-70">{banks.length === 1 ? "1 conta bancária" : `${banks.length} contas bancárias`}</div>
          </div>
        </section>
        <StatCard
          label="Dívida em cartões"
          href="/faturas"
          value={<Money value={data.accountsSummary.cardDebt} split />}
          hint={cards.length === 1 ? "1 cartão de crédito" : `${cards.length} cartões de crédito`}
        />
        <div className="card p-5 flex flex-col justify-between gap-3">
          <div>
            <h2 className="text-sm font-medium">Conexões Open Finance</h2>
            <div className="text-2xl tracking-tight mt-1">{data.health.length === 1 ? "1 instituição" : `${data.health.length} instituições`}</div>
          </div>
          {canWrite && (
            <button
              type="button"
              onClick={() => resync.mutate()}
              disabled={resync.isPending}
              className="inline-flex items-center justify-center gap-1.5 rounded-full btn-solid px-4 py-2.5 text-xs font-medium hover:opacity-90 disabled:opacity-50"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", resync.isPending && "animate-spin")} />
              {resync.isPending ? "Solicitando sincronização..." : resync.isSuccess ? "Sincronização solicitada!" : "Re-sincronizar conexões"}
            </button>
          )}
        </div>
      </div>

      {/* Accounts & Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <section className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <h2 className="text-sm font-medium">Contas bancárias</h2>
            <Money value={data.accountsSummary.checking} className="text-sm font-medium" />
          </div>
          <ul className="divide-y divide-border/70">
            {banks.map((a) => (
              <li key={a.id} className="px-5 py-3.5 flex items-center gap-3.5">
                <BankLogo src={a.bankLogo} name={a.bankName || a.name} color={a.bankColor} size="md" />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium truncate">{a.name}</div>
                  <div className="text-xs text-muted">
                    {a.subtype ? SUBTYPE_LABEL[a.subtype] ?? a.subtype : "Conta"}
                    {a.number ? ` · ${a.number}` : ""}
                  </div>
                </div>
                {a.balanceUnknown ? (
                  <span className="text-xs text-muted italic">Não informado</span>
                ) : (
                  <Money value={a.balance} className="text-sm font-medium shrink-0" />
                )}
              </li>
            ))}
          </ul>
        </section>

        <section className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <h2 className="text-sm font-medium">Cartões de crédito</h2>
            <Money value={data.accountsSummary.cardDebt} className="text-sm font-medium" />
          </div>
          <ul className="divide-y divide-border/70">
            {cards.map((a) => {
              const match = resolveCardArtwork(
                { id: a.id, name: a.name, bankName: a.bankName, brand: a.brand },
                prefs.cardArtOverrides,
              );
              return (
                <li key={a.id} className="px-5 py-3.5 flex items-center gap-3.5">
                  <button
                    type="button"
                    onClick={() => setPickerCard(a)}
                    title="Clique para trocar a arte do cartão"
                    className="shrink-0 hover:scale-[1.04] transition-transform"
                  >
                    <CreditCardVisual
                      artwork={match?.card ?? null}
                      name={a.name}
                      bankName={a.bankName}
                      bankLogo={a.bankLogo}
                      bankColor={a.bankColor}
                      brand={a.brand}
                      size="thumb"
                      className="w-14"
                    />
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium truncate">{match?.card.name || a.name}</div>
                    <div className="text-xs text-muted">
                      {a.bankName || "Cartão"}
                      {a.number ? ` ••${a.number}` : ""}
                      {match?.card.brand ? ` · ${match.card.brand}` : a.brand && a.brand !== "OTHER" ? ` · ${a.brand}` : ""}
                    </div>
                  </div>
                  {a.balanceUnknown ? (
                    <span className="text-xs text-muted italic">Não informado</span>
                  ) : (
                    <Money value={a.cardDebt ?? 0} className="text-sm font-medium shrink-0" />
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      {/* Open Finance Connection Health */}
      {data.health.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-medium">Saúde das conexões Open Finance</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {data.health.map((h) => {
              const bad = h.needsReconnect || h.severity === "error";
              const warn = !bad && (h.severity === "warning" || h.advisories.length > 0 || h.incidents.length > 0);
              return (
                <div key={h.itemId} className="card p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <BankLogo src={h.logo} name={h.institution} size="md" />
                      <div className="min-w-0">
                        <div className="font-medium text-sm truncate">{h.institution || "Instituição"}</div>
                        <div className="text-[11px] text-muted">
                          {h.lastUpdatedAt ? `Atualizado ${fmtDateTime(h.lastUpdatedAt)}` : "Sem data"}
                        </div>
                      </div>
                    </div>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium shrink-0",
                        bad
                          ? "bg-danger-soft text-danger"
                          : warn
                            ? "bg-warning-soft text-warning"
                            : "bg-success-soft text-success",
                      )}
                    >
                      {bad ? <WifiOff className="h-3 w-3" /> : warn ? <AlertTriangle className="h-3 w-3" /> : <CheckCircle2 className="h-3 w-3" />}
                      {h.needsReconnect ? "Reconectar" : warn ? "Atenção" : "Saudável"}
                    </span>
                  </div>

                  {h.needsReconnect && (
                    <p className="text-xs text-danger bg-danger-soft/50 rounded-xl p-2.5">
                      Esta conexão precisa ser reautenticada no banco pelo app AUVP Financeiro.
                    </p>
                  )}

                  {h.incidents.slice(0, 1).map((inc, idx) => (
                    <div key={idx} className="text-xs bg-warning-soft/50 rounded-xl p-2.5 space-y-0.5">
                      <div className="font-medium text-warning">{inc.title}</div>
                      {inc.summary && <p className="text-muted text-[11px] leading-snug">{inc.summary}</p>}
                    </div>
                  ))}

                  {h.advisories.length > 0 && h.incidents.length === 0 && (
                    <div className="text-xs bg-surface-2 rounded-xl p-2.5 space-y-0.5">
                      <div className="font-medium">{h.advisories[0]!.title}</div>
                      {h.advisories[0]!.summary && <p className="text-muted text-[11px]">{h.advisories[0]!.summary}</p>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      <CardArtPicker
        open={Boolean(pickerCard)}
        onOpenChange={(o) => !o && setPickerCard(null)}
        cardLabel={pickerCard ? (pickerCard.bankName ? `${pickerCard.bankName} · ${pickerCard.name}` : pickerCard.name) : ""}
        currentId={pickerMatch?.card.id ?? null}
        isManual={pickerMatch?.source === "manual"}
        onSelect={(art) => pickerCard && setOverride(pickerCard.id, art)}
        onResetAuto={() => pickerCard && resetOverride(pickerCard.id)}
      />
    </div>
  );
}
