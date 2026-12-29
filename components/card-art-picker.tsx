"use client";

import { useMemo, useState } from "react";
import { Check, RotateCcw, Search } from "lucide-react";
import { CARD_CATALOG, type CardArtwork } from "@/lib/cards/catalog";
import { filterCardCatalog, getCardIssuers } from "@/lib/cards/matcher";
import { cn } from "@/lib/format";
import { Sheet } from "./sheet";

const BRANDS = [
  { id: "", label: "Todas" },
  { id: "MASTERCARD", label: "Mastercard" },
  { id: "VISA", label: "Visa" },
  { id: "AMEX", label: "Amex" },
  { id: "ELO", label: "Elo" },
];

export function CardArtPicker({
  open,
  onOpenChange,
  cardLabel,
  currentId,
  isManual,
  onSelect,
  onResetAuto,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  cardLabel: string;
  currentId: string | null;
  isManual: boolean;
  onSelect: (art: CardArtwork) => void;
  onResetAuto: () => void;
}) {
  const [query, setQuery] = useState("");
  const [issuer, setIssuer] = useState("");
  const [brand, setBrand] = useState("");

  const issuers = useMemo(() => getCardIssuers(), []);
  const items = useMemo(() => filterCardCatalog({ query, issuer, brand }), [query, issuer, brand]);

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Arte do cartão"
      description={`${cardLabel} · ${CARD_CATALOG.length} cartões brasileiros`}
      className="lg:w-[540px]"
    >
      <div className="space-y-4">
        {/* Search */}
        <div className="relative">
          <Search className="h-4 w-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar cartão (ex.: The Platinum Card, Croma, Dux, Carbon...)"
            className="w-full rounded-xl border border-border bg-surface-2 pl-10 pr-4 py-2.5 text-sm outline-none focus:border-primary"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={issuer}
            onChange={(e) => setIssuer(e.target.value)}
            className="rounded-xl border border-border bg-surface-2 px-3 py-1.5 text-xs outline-none focus:border-primary"
          >
            <option value="">Todos os bancos ({issuers.length})</option>
            {issuers.map((iss) => (
              <option key={iss} value={iss}>
                {iss}
              </option>
            ))}
          </select>

          <div className="flex flex-wrap gap-1">
            {BRANDS.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setBrand(b.id)}
                className={cn(
                  "rounded-full px-2.5 py-1 text-xs font-medium transition-colors",
                  brand === b.id ? "bg-inverse text-inverse-fg" : "bg-surface-2 text-muted hover:text-fg",
                )}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>

        {/* Status / Reset to auto */}
        <div className="flex items-center justify-between text-xs text-muted">
          <span>
            Exibindo <strong className="text-fg">{items.length}</strong> de {CARD_CATALOG.length} artes
          </span>
          {isManual && (
            <button
              type="button"
              onClick={() => {
                onResetAuto();
                onOpenChange(false);
              }}
              className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
            >
              <RotateCcw className="h-3 w-3" /> Restaurar automático
            </button>
          )}
        </div>

        {/* Card Artwork Grid */}
        {items.length === 0 ? (
          <div className="py-10 text-center text-xs text-muted">
            Nenhum cartão encontrado para essa busca.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {items.map((art) => {
              const active = art.id === currentId;
              return (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => {
                    onSelect(art);
                    onOpenChange(false);
                  }}
                  className={cn(
                    "group flex flex-col gap-2 rounded-2xl border p-2 text-left transition-all",
                    active
                      ? "border-primary bg-primary-soft ring-2 ring-primary/25"
                      : "border-border bg-surface-2/50 hover:border-fg/25 hover:bg-surface-2",
                  )}
                >
                  <div className="relative aspect-[1.586/1] w-full flex items-center justify-center rounded-xl bg-surface/60 p-1">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={art.image}
                      alt={art.name}
                      loading="lazy"
                      className="max-h-full max-w-full w-auto h-auto rounded-[8px] object-contain transition-transform duration-200 group-hover:scale-[1.03]"
                    />
                    {active && (
                      <span className="absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-fg shadow-sm">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </div>
                  <div className="px-0.5 min-w-0">
                    <div className="text-xs font-medium leading-snug line-clamp-2 text-fg">{art.name}</div>
                    <div className="text-[11px] text-muted truncate mt-0.5">
                      {art.issuer} · {art.brand}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </Sheet>
  );
}
