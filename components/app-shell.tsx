"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  BarChart3,
  Building2,
  CalendarClock,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Eye,
  EyeOff,
  Flame,
  Home,
  LayoutGrid,
  Moon,
  Palette,
  PieChart,
  Plus,
  RefreshCw,
  Settings,
  Sun,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { addMonths, cn, fmtMonthLong, initials, ym } from "@/lib/format";
import { useBootstrap } from "@/lib/hooks";
import { THEMES, usePrefs, type ColorMode } from "@/lib/prefs";
import { Segmented } from "./bento";
import { AppLogoMark } from "./app-logo";
import { ManualTxSheet } from "./manual-tx-sheet";
import { Sheet } from "./sheet";

interface ShellContextValue {
  month: string;
  setMonth: (m: string) => void;
  openNewTx: () => void;
}

const ShellContext = createContext<ShellContextValue | null>(null);

export function useAppShell() {
  const ctx = useContext(ShellContext);
  if (!ctx) throw new Error("useAppShell must be used inside AppShell");
  return ctx;
}

/** `short` is what fits in the top pill; the page heading uses `label`. */
const NAV_MAIN = [
  { href: "/", label: "Visão geral", short: "Início", icon: Home },
  { href: "/transacoes", label: "Transações", short: "Transações", icon: ArrowLeftRight },
  { href: "/fluxo", label: "Fluxo de caixa", short: "Fluxo", icon: BarChart3 },
  { href: "/faturas", label: "Faturas", short: "Faturas", icon: CreditCard },
  { href: "/orcamentos", label: "Orçamentos", short: "Orçamentos", icon: PieChart },
  { href: "/patrimonio", label: "Patrimônio", short: "Patrimônio", icon: Wallet },
];

const NAV_MORE = [
  { href: "/recorrencias", label: "Recorrências", icon: CalendarClock },
  { href: "/simuladores/dividas", label: "Abatedor de dívidas", icon: Flame },
  { href: "/simuladores/investimentos", label: "Simulador de investimentos", icon: TrendingUp },
  { href: "/contas", label: "Contas e bancos", icon: Building2 },
];

const NAV_MOBILE = [
  { href: "/", label: "Início", icon: Home },
  { href: "/transacoes", label: "Extrato", icon: ArrowLeftRight },
  { href: "/orcamentos", label: "Metas", icon: PieChart },
  { href: "/recorrencias", label: "Agenda", icon: CalendarClock },
];

const ALL_NAV = [...NAV_MAIN, ...NAV_MORE, { href: "/ajustes", label: "Ajustes e temas", icon: Settings }];
const PAGE_TITLES: Record<string, string> = Object.fromEntries(ALL_NAV.map((n) => [n.href, n.label]));
const MONTH_PAGES = new Set(["/", "/orcamentos", "/recorrencias"]);

const MODES: ReadonlyArray<{ id: ColorMode; label: ReactNode }> = [
  { id: "dark", label: <><Moon className="h-3.5 w-3.5" /> Escuro</> },
  { id: "light", label: <><Sun className="h-3.5 w-3.5" /> Claro</> },
  { id: "system", label: "Sistema" },
];

function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5 shrink-0" aria-label="AUVP UI, ir para o início">
      <AppLogoMark />
      <span className="hidden sm:block text-lg font-medium tracking-tight">AUVP UI</span>
    </Link>
  );
}

function MoreMenu({ isActive }: { isActive: (href: string) => boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = NAV_MORE.find((n) => isActive(n.href));

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium whitespace-nowrap transition-colors",
          current ? "bg-inverse text-inverse-fg" : "text-fg/85 hover:bg-surface-2",
        )}
      >
        {current ? <current.icon className="h-4 w-4" /> : <LayoutGrid className="h-4 w-4" />}
        <span>Mais</span>
        <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-3 w-64 rounded-3xl border border-border bg-surface p-2 shadow-2xl">
          {NAV_MORE.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm transition-colors",
                isActive(item.href) ? "bg-surface-2 font-medium" : "text-fg/85 hover:bg-surface-2",
              )}
            >
              <item.icon className="h-4 w-4 text-muted" />
              {item.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function MonthPicker({ month, setMonth }: { month: string; setMonth: (m: string) => void }) {
  return (
    <div className="flex items-center gap-1 rounded-full bg-surface p-1 text-sm">
      <button type="button" onClick={() => setMonth(addMonths(month, -1))} className="rounded-full p-2 text-muted hover:bg-surface-2 hover:text-fg" aria-label="Mês anterior">
        <ChevronLeft className="h-4 w-4" />
      </button>
      <span className="min-w-[132px] text-center font-medium">{fmtMonthLong(month)}</span>
      <button type="button" onClick={() => setMonth(addMonths(month, 1))} className="rounded-full p-2 text-muted hover:bg-surface-2 hover:text-fg" aria-label="Próximo mês">
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const qc = useQueryClient();
  const { prefs, update, toggleHide } = usePrefs();
  const [month, setMonth] = useState(() => ym(new Date()));
  const [newTxOpen, setNewTxOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const boot = useBootstrap(month);
  const canWrite = boot.data?.capabilities.write ?? false;
  const userName = prefs.displayName || boot.data?.user.name || "";
  const firstName = userName.split(" ")[0];
  const title = pathname === "/" ? (firstName ? `Olá, ${firstName}` : "Visão geral") : (PAGE_TITLES[pathname] ?? "AUVP UI");

  async function onRefresh() {
    setRefreshing(true);
    try {
      await qc.invalidateQueries();
    } finally {
      setTimeout(() => setRefreshing(false), 450);
    }
  }

  const ctxValue = useMemo(() => ({ month, setMonth, openNewTx: () => setNewTxOpen(true) }), [month]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const topIcon = "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface text-fg/85 hover:bg-surface-2 transition-colors";

  return (
    <ShellContext.Provider value={ctxValue}>
      <div className="min-h-dvh bg-bg text-fg">
        {/* ==================== TOP BAR ==================== */}
        <header className="sticky top-0 z-30 bg-bg/85 backdrop-blur-xl">
          <div className="mx-auto flex h-[68px] max-w-[1480px] items-center justify-between gap-3 px-4 lg:px-6">
            <div className="flex lg:flex-1">
              <Logo />
            </div>

            <nav aria-label="Principal" className="hidden lg:flex items-center gap-0.5 rounded-full bg-surface p-1">
              {NAV_MAIN.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    aria-label={item.label}
                    title={item.label}
                    className={cn(
                      "flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium whitespace-nowrap transition-colors",
                      active ? "bg-inverse text-inverse-fg" : "text-fg/85 hover:bg-surface-2",
                    )}
                  >
                    <item.icon className="h-4 w-4" />
                    <span className={cn(!active && "hidden xl:inline")}>{item.short}</span>
                  </Link>
                );
              })}
              <MoreMenu isActive={isActive} />
            </nav>

            <div className="flex items-center justify-end gap-1.5 lg:flex-1">
              <button type="button" onClick={toggleHide} className={topIcon} title={prefs.hideValues ? "Mostrar valores" : "Ocultar valores"} aria-label={prefs.hideValues ? "Mostrar valores" : "Ocultar valores"}>
                {prefs.hideValues ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
              <button type="button" onClick={() => setThemeOpen(true)} className={topIcon} title="Temas e aparência" aria-label="Temas e aparência">
                <Palette className="h-4 w-4" />
              </button>
              <button type="button" onClick={onRefresh} className={cn(topIcon, "hidden sm:flex")} title="Atualizar dados" aria-label="Atualizar dados">
                <RefreshCw className={cn("h-4 w-4", (refreshing || boot.isFetching) && "animate-spin")} />
              </button>
              <Link
                href="/ajustes"
                aria-label="Ajustes"
                title={`${userName || "Ajustes"} · ${canWrite ? "leitura e edição" : "somente leitura"}`}
                className="hero-surface flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[13px] font-medium"
              >
                {initials(userName) || <Settings className="h-4 w-4" />}
              </Link>
            </div>
          </div>
        </header>

        {/* ==================== PAGE ==================== */}
        <main className="mx-auto w-full max-w-[1480px] px-4 lg:px-6 pt-1 pb-28 lg:pb-10">
          <div className="mb-4 flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <h1 className="text-[22px] font-medium tracking-tight">{title}</h1>
            <div className="flex items-center gap-2">
              {MONTH_PAGES.has(pathname) && <MonthPicker month={month} setMonth={setMonth} />}
              <button
                type="button"
                onClick={() => setNewTxOpen(true)}
                className="hidden lg:inline-flex h-11 items-center gap-1.5 rounded-full btn-solid px-5 text-sm font-medium hover:opacity-90 transition-opacity"
                title={canWrite ? "Nova transação manual" : "API key somente leitura"}
              >
                <Plus className="h-4 w-4" />
                Lançar
              </button>
            </div>
          </div>
          {children}
        </main>

        {/* ==================== MOBILE PILL NAV + FAB ==================== */}
        <div className="lg:hidden fixed bottom-4 inset-x-4 z-30 flex items-center justify-center gap-2.5 pointer-events-none pb-[env(safe-area-inset-bottom)]">
          <nav aria-label="Principal" className="pointer-events-auto flex items-center gap-0.5 rounded-full border border-border bg-surface/95 backdrop-blur-lg p-1.5 shadow-2xl">
            {NAV_MOBILE.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-label={item.label}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full px-3.5 py-2.5 text-xs font-medium transition-colors",
                    active ? "bg-inverse text-inverse-fg" : "text-muted hover:text-fg",
                  )}
                >
                  <item.icon className="h-[18px] w-[18px]" />
                  {active && <span>{item.label}</span>}
                </Link>
              );
            })}
            <button type="button" onClick={() => setMoreOpen(true)} className="flex items-center justify-center rounded-full px-3.5 py-2.5 text-muted hover:text-fg" aria-label="Mais páginas">
              <LayoutGrid className="h-[18px] w-[18px]" />
            </button>
          </nav>
          <button
            type="button"
            onClick={() => setNewTxOpen(true)}
            className="pointer-events-auto flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full btn-solid shadow-2xl active:scale-95 transition-transform"
            aria-label="Nova transação"
          >
            <Plus className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Quick Manual Transaction Sheet */}
      <ManualTxSheet
        open={newTxOpen}
        onOpenChange={setNewTxOpen}
        canWrite={canWrite}
        accounts={boot.data?.accounts ?? []}
        tags={boot.data?.tags ?? []}
      />

      {/* Mobile "More" Drawer */}
      <Sheet open={moreOpen} onOpenChange={setMoreOpen} title="Navegação" description={userName || undefined}>
        <div className="grid grid-cols-2 gap-2.5">
          {ALL_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMoreOpen(false)}
              className={cn(
                "flex flex-col gap-4 rounded-3xl p-4 text-sm font-medium transition-colors",
                isActive(item.href) ? "bg-inverse text-inverse-fg" : "bg-surface-2 hover:bg-surface-3",
              )}
            >
              <item.icon className="h-5 w-5 shrink-0" />
              <span className="leading-tight">{item.label}</span>
            </Link>
          ))}
        </div>
      </Sheet>

      {/* Quick Theme Switcher Sheet */}
      <Sheet open={themeOpen} onOpenChange={setThemeOpen} title="Aparência e temas" description="O tema muda o card em destaque e os gráficos">
        <div className="space-y-5">
          <Segmented label="Modo de cor" options={MODES} value={prefs.mode} onChange={(mode) => update({ mode })} className="flex" />
          <ThemeGrid />
        </div>
      </Sheet>
    </ShellContext.Provider>
  );
}

/** Theme choices, each previewed as a miniature of the hero tile. */
export function ThemeGrid({ className }: { className?: string }) {
  const { prefs, update } = usePrefs();
  return (
    <div role="group" aria-label="Tema de cor" className={cn("grid grid-cols-2 sm:grid-cols-3 gap-2.5", className)}>
      {THEMES.map((t) => {
        const active = prefs.theme === t.id;
        return (
          <button
            key={t.id}
            type="button"
            aria-pressed={active}
            onClick={() => update({ theme: t.id })}
            className={cn(
              "flex h-20 items-end rounded-2xl p-3 text-left text-[13px] font-medium text-[#111113] transition-shadow",
              active && "ring-2 ring-fg ring-offset-2 ring-offset-surface",
            )}
            style={{ background: `radial-gradient(75% 120% at 58% -5%, rgba(255,255,255,.92), transparent 62%), linear-gradient(100deg, ${t.swatch}, ${t.swatch2} 55%, ${t.swatch})` }}
          >
            {t.name}
          </button>
        );
      })}
    </div>
  );
}
