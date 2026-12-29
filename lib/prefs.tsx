"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";
import type { DebtItem } from "@/lib/simulators/debt";

export type ThemeId = "blue" | "emerald" | "violet" | "amber" | "rose" | "graphite";
export type ColorMode = "light" | "dark" | "system";

/** Swatches mirror --hero-a / --hero-b in globals.css. */
export const THEMES: Array<{ id: ThemeId; name: string; swatch: string; swatch2: string }> = [
  { id: "blue", name: "Gelo", swatch: "#8cc3f8", swatch2: "#d3eaff" },
  { id: "emerald", name: "Menta", swatch: "#85deb8", swatch2: "#cff6e2" },
  { id: "violet", name: "Lavanda", swatch: "#b9a5fa", swatch2: "#e6deff" },
  { id: "amber", name: "Mel", swatch: "#f4c06a", swatch2: "#fdeac6" },
  { id: "rose", name: "Quartzo", swatch: "#f8a5b8", swatch2: "#ffe0e7" },
  { id: "graphite", name: "Grafite", swatch: "#bfbfc6", swatch2: "#ededf0" },
];

export interface Prefs {
  theme: ThemeId;
  mode: ColorMode;
  hideValues: boolean;
  monthlyLimit: number | null;
  displayName: string | null;
  dismissedRecurrences: string[];
  manualDebts: DebtItem[];
  /** Optional user-picked artwork id from CARD_CATALOG keyed by account id. */
  cardArtOverrides: Record<string, string>;
  onboardingDone: boolean;
  /** Visual generation the prefs were saved under; see migrate(). */
  look: number;
}

const CURRENT_LOOK = 2;

const DEFAULT_PREFS: Prefs = {
  theme: "blue",
  mode: "dark",
  hideValues: false,
  monthlyLimit: null,
  displayName: null,
  dismissedRecurrences: [],
  manualDebts: [],
  cardArtOverrides: {},
  onboardingDone: false,
  look: CURRENT_LOOK,
};

/** The bento look is dark-first: prefs saved before it switch to dark once, then the user's choice sticks. */
function migrate(saved: Partial<Prefs>): Prefs {
  const next = { ...DEFAULT_PREFS, ...saved };
  if ((saved.look ?? 1) < CURRENT_LOOK) {
    next.mode = "dark";
    next.look = CURRENT_LOOK;
  }
  return next;
}

const STORAGE_KEY = "auvp_ui_prefs_v1";

let cachedRaw: string | null | undefined = undefined;
let cachedPrefs: Prefs = DEFAULT_PREFS;
const listeners = new Set<() => void>();

function readSnapshot(): Prefs {
  if (typeof window === "undefined") return DEFAULT_PREFS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedPrefs;
    cachedRaw = raw;
    cachedPrefs = raw ? migrate(JSON.parse(raw) as Partial<Prefs>) : DEFAULT_PREFS;
    return cachedPrefs;
  } catch {
    return DEFAULT_PREFS;
  }
}

function getServerSnapshot(): Prefs {
  return DEFAULT_PREFS;
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) cb();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

function writePrefs(next: Prefs) {
  const raw = JSON.stringify(next);
  cachedRaw = raw;
  cachedPrefs = next;
  try {
    localStorage.setItem(STORAGE_KEY, raw);
  } catch {
    // ignore quota errors
  }
  for (const l of listeners) l();
}

function applyDomTheme(theme: ThemeId, mode: ColorMode) {
  if (typeof document === "undefined") return;
  const el = document.documentElement;
  el.setAttribute("data-theme", theme);
  const prefersDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
  const isDark = mode === "dark" || (mode === "system" && prefersDark);
  el.classList.toggle("dark", isDark);
}

interface PrefsCtxValue {
  prefs: Prefs;
  update: (patch: Partial<Prefs> | ((prev: Prefs) => Prefs)) => void;
  toggleHide: () => void;
  resetPrefs: () => void;
}

const PrefsContext = createContext<PrefsCtxValue | null>(null);

export function PrefsProvider({ children }: { children: ReactNode }) {
  const prefs = useSyncExternalStore(subscribe, readSnapshot, getServerSnapshot);

  useEffect(() => {
    applyDomTheme(prefs.theme, prefs.mode);
  }, [prefs.theme, prefs.mode]);

  useEffect(() => {
    if (prefs.mode !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyDomTheme(prefs.theme, "system");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [prefs.theme, prefs.mode]);

  const update = useCallback((patch: Partial<Prefs> | ((prev: Prefs) => Prefs)) => {
    const cur = readSnapshot();
    const next = typeof patch === "function" ? patch(cur) : { ...cur, ...patch };
    writePrefs(next);
  }, []);

  const toggleHide = useCallback(() => {
    const cur = readSnapshot();
    writePrefs({ ...cur, hideValues: !cur.hideValues });
  }, []);

  const resetPrefs = useCallback(() => {
    cachedRaw = null;
    cachedPrefs = DEFAULT_PREFS;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    for (const l of listeners) l();
  }, []);

  const value = useMemo(() => ({ prefs, update, toggleHide, resetPrefs }), [prefs, update, toggleHide, resetPrefs]);
  return <PrefsContext.Provider value={value}>{children}</PrefsContext.Provider>;
}

export function usePrefs() {
  const ctx = useContext(PrefsContext);
  if (!ctx) throw new Error("usePrefs must be used inside PrefsProvider");
  return ctx;
}
