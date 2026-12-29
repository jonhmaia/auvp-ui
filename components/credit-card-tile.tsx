"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Palette } from "lucide-react";
import type { CardArtwork } from "@/lib/cards/catalog";
import { resolveCardArtwork } from "@/lib/cards/matcher";
import type { Account } from "@/lib/domain/types";
import { cn } from "@/lib/format";
import { usePrefs } from "@/lib/prefs";
import { BankLogo } from "./bank-logo";
import { CardHead } from "./bento";
import { CardArtPicker } from "./card-art-picker";
import { CreditCardVisual } from "./credit-card-visual";
import { Money } from "./money";

/** Connected credit cards, one at a time, showcasing the full unobstructed physical artwork. */
export function CreditCardTile({ cards, className }: { cards: Account[]; className?: string }) {
  const { prefs, update } = usePrefs();
  const sorted = [...cards].sort((a, b) => (b.cardDebt ?? 0) - (a.cardDebt ?? 0));
  const [idx, setIdx] = useState(0);
  const [pickerOpen, setPickerOpen] = useState(false);

  const safeIdx = sorted.length ? ((idx % sorted.length) + sorted.length) % sorted.length : 0;
  const card = sorted[safeIdx];

  if (!card) {
    return (
      <section className={cn("card flex min-h-44 flex-col justify-between p-5", className)}>
        <CardHead title="Cartões" href="/faturas" hrefLabel="Ver faturas" />
        <p className="text-sm text-muted">Nenhum cartão de crédito conectado.</p>
      </section>
    );
  }

  const match = resolveCardArtwork(
    { id: card.id, name: card.name, bankName: card.bankName, brand: card.brand },
    prefs.cardArtOverrides,
  );

  function setOverride(art: CardArtwork) {
    if (!card) return;
    update((p) => ({
      ...p,
      cardArtOverrides: { ...p.cardArtOverrides, [String(card.id)]: art.id },
    }));
  }

  function resetOverride() {
    if (!card) return;
    update((p) => {
      const next = { ...p.cardArtOverrides };
      delete next[String(card.id)];
      return { ...p, cardArtOverrides: next };
    });
  }

  return (
    <>
      <section className={cn("card flex flex-col gap-4 p-5", className)}>
        {/* Header: never overlaps the physical card artwork */}
        <CardHead title="Cartões" href="/faturas" hrefLabel="Ver faturas">
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            aria-label="Escolher arte do cartão"
            title="Trocar arte do cartão (181 modelos)"
            className="icon-chip"
          >
            <Palette className="h-3.5 w-3.5" />
          </button>
        </CardHead>

        {/* Physical Card Showcase at exact ISO 1.586:1 ratio — zero cropping, zero text collision */}
        <div
          className={cn(
            "relative flex items-center justify-center rounded-2xl bg-surface-2/60 py-3.5",
            sorted.length > 1 ? "px-11" : "px-3.5",
          )}
        >
          <CreditCardVisual
            artwork={match?.card ?? null}
            name={card.name}
            bankName={card.bankName}
            bankLogo={card.bankLogo}
            bankColor={card.bankColor}
            brand={card.brand}
            number={card.number}
            size="md"
            className="w-full max-w-[290px]"
          />

          {sorted.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => setIdx((i) => (i - 1 + sorted.length) % sorted.length)}
                aria-label="Cartão anterior"
                className="absolute left-2 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full bg-surface/90 text-fg border border-border hover:bg-surface transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setIdx((i) => (i + 1) % sorted.length)}
                aria-label="Próximo cartão"
                className="absolute right-2 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full bg-surface/90 text-fg border border-border hover:bg-surface transition-colors"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </>
          )}
        </div>

        {/* Clean card metadata + invoice total below */}
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs text-muted">Fatura atual</div>
            <Money value={card.cardDebt} split className="text-[26px] leading-tight tracking-tight" />
            <div className="mt-2 flex items-center gap-1.5 text-xs text-muted min-w-0">
              <BankLogo src={card.bankLogo} name={card.bankName || card.name} color={card.bankColor} isCard size="xs" />
              <span className="truncate font-medium text-fg">{match?.card.name || card.name}</span>
              {card.number && <span className="shrink-0 rounded-full bg-surface-2 px-2 py-0.5 text-[11px] tabular-nums">•{card.number}</span>}
            </div>
          </div>

          {sorted.length > 1 && (
            <div className="flex shrink-0 items-center pb-0.5">
              {sorted.map((c, i) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setIdx(i)}
                  aria-label={`Cartão ${i + 1} de ${sorted.length}: ${c.name}`}
                  aria-current={c.id === card.id}
                  className="px-1 py-2"
                >
                  <span
                    className={cn(
                      "block h-1.5 rounded-full transition-all",
                      c.id === card.id ? "w-5 bg-inverse" : "w-1.5 bg-fg/25",
                    )}
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      <CardArtPicker
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        cardLabel={card.bankName ? `${card.bankName} · ${card.name}` : card.name}
        currentId={match?.card.id ?? null}
        isManual={match?.source === "manual"}
        onSelect={setOverride}
        onResetAuto={resetOverride}
      />
    </>
  );
}
