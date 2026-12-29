"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound, Lock, LogOut, Moon, Palette, ShieldCheck, Sun, Trash2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { ThemeGrid, useAppShell } from "@/components/app-shell";
import { Segmented } from "@/components/bento";
import { apiFetch } from "@/lib/api-client";
import { cn } from "@/lib/format";
import { useBootstrap } from "@/lib/hooks";
import { usePrefs } from "@/lib/prefs";
import { clearPersistedCache } from "@/lib/query-provider";

export default function SettingsPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const { month } = useAppShell();
  const boot = useBootstrap(month);
  const { prefs, update, resetPrefs } = usePrefs();

  const [nameDraft, setNameDraft] = useState(prefs.displayName ?? boot.data?.user.name ?? "");
  const [limitDraft, setLimitDraft] = useState(prefs.monthlyLimit ? String(prefs.monthlyLimit) : "");
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [disconnecting, setDisconnecting] = useState(false);

  const canWrite = boot.data?.capabilities.write ?? false;

  function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    const limit = Number(limitDraft.replace(/\./g, "").replace(",", "."));
    update({
      displayName: nameDraft.trim() || null,
      monthlyLimit: Number.isFinite(limit) && limit > 0 ? limit : null,
    });
    setSavedMsg("Preferências salvas localmente.");
    setTimeout(() => setSavedMsg(null), 2500);
  }

  async function clearCacheOnly() {
    await clearPersistedCache();
    qc.clear();
    setSavedMsg("Cache da sessão limpo. Recarregando dados do MCP...");
    setTimeout(() => setSavedMsg(null), 3000);
  }

  async function logout() {
    setDisconnecting(true);
    try {
      await apiFetch("/api/session", { method: "DELETE" });
      await clearPersistedCache();
      qc.clear();
      resetPrefs();
      router.replace("/onboarding");
    } finally {
      setDisconnecting(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-3">
      {/* Theme Palette & Dark/Light Mode */}
      <section className="card p-6 space-y-5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Palette className="h-4 w-4 text-primary" />
            <h2 className="text-base font-medium">Temas e aparência</h2>
          </div>

          <Segmented
            label="Modo de cor"
            options={[
              { id: "dark", label: <><Moon className="h-3.5 w-3.5" /> Escuro</> },
              { id: "light", label: <><Sun className="h-3.5 w-3.5" /> Claro</> },
              { id: "system", label: "Sistema" },
            ]}
            value={prefs.mode}
            onChange={(mode) => update({ mode })}
          />
        </div>

        <ThemeGrid />
      </section>

      {/* Personal Preferences */}
      <form onSubmit={saveProfile} className="card p-6 space-y-4">
        <h2 className="text-base font-medium">Preferências do painel</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1.5">
            <span className="text-xs font-medium text-muted">Nome de exibição</span>
            <input
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              placeholder={boot.data?.user.name || "Seu nome"}
              className="w-full rounded-xl border border-border bg-surface-2 px-3.5 py-2.5 text-sm outline-none focus:border-primary"
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-xs font-medium text-muted">Limite mensal de gastos (R$)</span>
            <input
              value={limitDraft}
              onChange={(e) => setLimitDraft(e.target.value)}
              placeholder="Automático (70% da renda)"
              inputMode="decimal"
              className="w-full rounded-xl border border-border bg-surface-2 px-3.5 py-2.5 text-sm tabular-nums outline-none focus:border-primary"
            />
          </label>
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          {savedMsg ? <span className="text-xs font-medium text-success">{savedMsg}</span> : <span />}
          <button type="submit" className="btn-solid rounded-full px-5 py-2.5 text-xs font-medium">
            Salvar preferências
          </button>
        </div>
      </form>

      {/* MCP Session & Cache */}
      <section className="card p-6 space-y-4">
        <h2 className="text-base font-medium">Conexão MCP e sessão</h2>

        <div className="rounded-2xl bg-surface-2/70 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5 text-xs">
            <div className="font-medium text-sm">{boot.data?.user.name || "Conectado"}</div>
            {boot.data?.user.email && <div className="text-muted">{boot.data.user.email}</div>}
          </div>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium",
              canWrite ? "bg-success-soft text-success" : "bg-warning-soft text-warning",
            )}
          >
            {canWrite ? <ShieldCheck className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
            {canWrite ? "Leitura e modificação" : "Somente leitura"}
          </span>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/onboarding"
            className="inline-flex items-center gap-2 rounded-full border border-border bg-surface-2 px-4 py-2.5 text-xs font-medium hover:border-primary"
          >
            <KeyRound className="h-4 w-4 text-primary" /> Trocar API key
          </Link>

          <button
            type="button"
            onClick={clearCacheOnly}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-surface-2 px-4 py-2.5 text-xs font-medium hover:border-primary"
          >
            <Trash2 className="h-4 w-4 text-muted" /> Limpar cache local
          </button>

          <button
            type="button"
            onClick={logout}
            disabled={disconnecting}
            className="inline-flex items-center gap-2 rounded-full border border-danger/30 bg-danger-soft/60 text-danger px-4 py-2.5 text-xs font-medium hover:bg-danger-soft ml-auto"
          >
            <LogOut className="h-4 w-4" />
            {disconnecting ? "Saindo..." : "Desconectar"}
          </button>
        </div>
      </section>
    </div>
  );
}
