"use client";

import { useState } from "react";
import {
  ArrowLeftRight,
  Car,
  CircleDashed,
  CreditCard,
  GraduationCap,
  HeartPulse,
  Home,
  Landmark,
  MonitorPlay,
  Plane,
  Receipt,
  ShieldCheck,
  ShoppingBag,
  Ticket,
  TrendingUp,
  UtensilsCrossed,
  Wallet,
  Wifi,
  type LucideIcon,
} from "lucide-react";
import { cn, initials } from "@/lib/format";
import { resolveMerchant } from "@/lib/merchants/engine";

const ICON_MAP: Record<string, LucideIcon> = {
  Wallet,
  Landmark,
  TrendingUp,
  ArrowLeftRight,
  CreditCard,
  Wifi,
  GraduationCap,
  HeartPulse,
  Ticket,
  ShoppingBag,
  MonitorPlay,
  UtensilsCrossed,
  Plane,
  Receipt,
  Home,
  Car,
  ShieldCheck,
  CircleDashed,
};

export function CategoryIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICON_MAP[name] ?? CircleDashed;
  return <Icon className={className} />;
}

export function MerchantAvatar({
  description,
  categoryId,
  operationType,
  counterpart,
  bankLogo,
  size = "md",
  showBankBadge = true,
  className,
}: {
  description: string;
  categoryId?: number | null;
  operationType?: string | null;
  counterpart?: string | null;
  bankLogo?: string | null;
  size?: "sm" | "md" | "lg";
  showBankBadge?: boolean;
  className?: string;
}) {
  const [faviconErr, setFaviconErr] = useState(false);
  const [bankErr, setBankErr] = useState(false);
  const m = resolveMerchant({ description, categoryId, operationType, counterpart });

  const box =
    size === "sm"
      ? "h-8 w-8 rounded-xl"
      : size === "lg"
        ? "h-12 w-12 rounded-2xl"
        : "h-10 w-10 rounded-xl";
  const iconCls = size === "sm" ? "h-4 w-4" : size === "lg" ? "h-6 w-6" : "h-5 w-5";

  let inner: React.ReactNode;
  let style: React.CSSProperties = {};

  if (m.icon) {
    style = { backgroundColor: m.bg, color: m.fg };
    inner = (
      <svg viewBox="0 0 24 24" className={iconCls} fill="currentColor" aria-hidden="true">
        <path d={m.icon.path} />
      </svg>
    );
  } else if (m.faviconUrl && !faviconErr) {
    style = { backgroundColor: "#ffffff" };
    inner = (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={m.faviconUrl}
        alt={m.cleanName}
        className="h-[68%] w-[68%] object-contain rounded-sm"
        loading="lazy"
        onError={() => setFaviconErr(true)}
      />
    );
  } else if (m.id) {
    style = { backgroundColor: m.bg, color: m.fg };
    inner = <span className="text-xs font-bold tracking-tight">{initials(m.cleanName)}</span>;
  } else if (m.isPix && m.personName) {
    style = { backgroundColor: `${m.categoryGroup.color}20`, color: m.categoryGroup.color };
    inner = <span className="text-xs font-bold tracking-tight">{initials(m.personName)}</span>;
  } else {
    style = { backgroundColor: `${m.categoryGroup.color}1c`, color: m.categoryGroup.color };
    inner = <CategoryIcon name={m.categoryGroup.icon} className={iconCls} />;
  }

  return (
    <div className={cn("relative inline-flex shrink-0", className)}>
      <div
        className={cn(
          "flex items-center justify-center border border-black/5 dark:border-white/10 shadow-xs overflow-hidden",
          box,
        )}
        style={style}
        title={m.cleanName}
      >
        {inner}
      </div>
      {showBankBadge && bankLogo && !bankErr && (
        <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-white ring-2 ring-surface overflow-hidden shadow-xs">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={bankLogo}
            alt="Instituição"
            className="h-3 w-3 object-contain"
            loading="lazy"
            onError={() => setBankErr(true)}
          />
        </span>
      )}
    </div>
  );
}
