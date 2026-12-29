"use client";

import { useState } from "react";
import { Building2, CreditCard } from "lucide-react";
import { cn } from "@/lib/format";

export function BankLogo({
  src,
  name,
  color,
  isCard = false,
  size = "md",
  className,
}: {
  src?: string | null;
  name?: string | null;
  color?: string | null;
  isCard?: boolean;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const dims =
    size === "xs"
      ? "h-4 w-4 p-0.5 rounded-full"
      : size === "sm"
        ? "h-6 w-6 p-1 rounded-lg"
        : size === "lg"
          ? "h-11 w-11 p-1.5 rounded-2xl"
          : "h-8 w-8 p-1 rounded-xl";

  if (src && !failed) {
    return (
      <span
        className={cn("inline-flex shrink-0 items-center justify-center bg-white border border-border overflow-hidden", dims, className)}
        title={name ?? undefined}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={name || "Banco"}
          className="h-full w-full object-contain"
          loading="lazy"
          onError={() => setFailed(true)}
        />
      </span>
    );
  }

  return (
    <span
      className={cn("inline-flex shrink-0 items-center justify-center text-white", dims, className)}
      style={{ backgroundColor: color || "var(--primary)" }}
      title={name ?? undefined}
    >
      {isCard ? <CreditCard className="h-3/4 w-3/4" /> : <Building2 className="h-3/4 w-3/4" />}
    </span>
  );
}
