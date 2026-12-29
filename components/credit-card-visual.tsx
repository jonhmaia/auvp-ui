"use client";

import { useState } from "react";
import type { CardArtwork } from "@/lib/cards/catalog";
import { cn } from "@/lib/format";
import { BankLogo } from "./bank-logo";

export function BrandMark({ brand, className }: { brand?: string | null; className?: string }) {
  const b = (brand ?? "").toUpperCase();
  if (b.includes("VISA")) {
    return <span className={cn("text-xl font-bold italic leading-none tracking-tight", className)}>VISA</span>;
  }
  if (b.includes("MASTER")) {
    return (
      <svg viewBox="0 0 44 28" className={cn("h-6", className)} role="img" aria-label="Mastercard">
        <circle cx="14" cy="14" r="13" fill="#eb001b" />
        <circle cx="30" cy="14" r="13" fill="#f79e1b" fillOpacity="0.92" />
      </svg>
    );
  }
  if (b.includes("AMEX") || b.includes("AMERICAN")) {
    return <span className={cn("text-sm font-bold tracking-wider uppercase leading-none", className)}>AMEX</span>;
  }
  if (b.includes("ELO")) {
    return <span className={cn("text-base font-bold lowercase leading-none tracking-tight", className)}>elo</span>;
  }
  return <span className={cn("text-sm font-medium leading-none", className)}>{b && b !== "OTHER" ? b : "Cartão"}</span>;
}

/**
 * Renders the physical Brazilian credit card artwork at its true natural proportions
 * inside an ISO 7810 ID-1 (1.586:1) stage — zero cropping, zero distortion.
 */
export function CreditCardVisual({
  artwork,
  name,
  bankName,
  bankLogo,
  bankColor,
  brand,
  number,
  size = "md",
  className,
}: {
  artwork: CardArtwork | null;
  name: string;
  bankName?: string | null;
  bankLogo?: string | null;
  bankColor?: string | null;
  brand?: string | null;
  number?: string | null;
  size?: "thumb" | "sm" | "md";
  className?: string;
}) {
  const [imgErr, setImgErr] = useState(false);

  const imgRadius = size === "thumb" ? "rounded-[5px]" : size === "sm" ? "rounded-[10px]" : "rounded-[14px]";

  if (artwork && !imgErr) {
    return (
      <div
        className={cn(
          "relative aspect-[1.586/1] flex items-center justify-center select-none shrink-0",
          className,
        )}
        title={artwork.name}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={artwork.image}
          alt={artwork.name}
          className={cn(
            "max-h-full max-w-full w-auto h-auto object-contain",
            imgRadius,
            size === "md" && "drop-shadow-[0_12px_24px_rgba(0,0,0,0.35)]",
            size === "sm" && "drop-shadow-[0_6px_12px_rgba(0,0,0,0.28)]",
          )}
          loading="lazy"
          onError={() => setImgErr(true)}
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "deep-surface relative aspect-[1.586/1] overflow-hidden flex flex-col justify-between shrink-0",
        size === "thumb" ? "rounded-md p-1.5" : size === "sm" ? "rounded-xl p-3" : "rounded-2xl p-4",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-1">
        <BankLogo src={bankLogo} name={bankName || name} color={bankColor} isCard size={size === "thumb" ? "xs" : "sm"} />
        {size !== "thumb" && <BrandMark brand={brand} className={size === "sm" ? "text-xs h-4" : undefined} />}
      </div>
      {size !== "thumb" && (
        <div className="flex items-center justify-between gap-2 text-[11px] text-white/80">
          <span className="truncate font-medium">{name}</span>
          {number && <span className="tabular-nums shrink-0">•{number}</span>}
        </div>
      )}
    </div>
  );
}
