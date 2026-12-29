"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Lock,
  Moon,
  Palette,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
} from "lucide-react";
import { AppLogoMark } from "@/components/app-logo";
import { ThemeGrid } from "@/components/app-shell";
import { Segmented } from "@/components/bento";
import { apiFetch } from "@/lib/api-client";
import type { Capabilities, UserInfo } from "@/lib/domain/types";
import { cn, fmtBRL0 } from "@/lib/format";
import { usePrefs } from "@/lib/prefs";
import { clearPersistedCache } from "@/lib/query-provider";

type Step = 1 | 2 | 3;

export default function OnboardingPage() {
  const router = useRouter();
  const { prefs, update } = usePrefs();
  const [step, setStep] = useState<Step>(1);

  // Step 1: API key
  const [apiKey, setApiKey] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Connected profile
  const [user, setUser] = useState<UserInfo | null>(null);
  const [caps, setCaps] = useState<Capabilities | null>(null);

  // Step 2 & 3 customization
  const [displayName, setDisplayName] = useState("");
  const [limitStr, setLimitStr] = useState("");

  async function connectKey(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const cleaned = apiKey.trim();
    if (cleaned.length < 10) {
      setError("Cole a sua API key completa do AUVP Financeiro.");
      return;
    }
    setLoading(true);
    try {
      await clearPersistedCache();
      const res = await apiFetch<{ user: UserInfo; capabilities: Capabilities }>("/api/session", {
        method: "POST",
        body: JSON.stringify({ apiKey: cleaned }),
      });
      setUser(res.user);
      setCaps(res.capabilities);
      setDisplayName(res.user.name);
      const suggested = res.user.monthlyIncome ? Math.round(res.user.monthlyIncome * 0.7) : 5000;
      setLimitStr(String(suggested));
      setStep(2);
    } catch (err) {
      setError((err as Error).message || "Não foi possível validar sua API key.");
    } finally {
      setLoading(false);
    }
  }

  function finish() {
    const parsedLimit = Number(limitStr.replace(/\./g, "").replace(",", "."));
    update({
      displayName: displayName.trim() || null,
      monthlyLimit: Number.isFinite(parsedLimit) && parsedLimit > 0 ? parsedLimit : null,
      onboardingDone: true,
    });
    router.replace("/");
    router.refresh();
  }

  return (
    <div className="min-h-dvh bg-bg text-fg flex flex-col justify-center items-center px-4 py-10">
      <div className="w-full max-w-xl">
        {/* Brand Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2.5">
            <AppLogoMark className="h-10 w-10 rounded-2xl" iconClassName="h-6 w-6" />
            <div>
              <div className="font-medium text-lg leading-none">AUVP UI</div>
              <div className="text-xs text-muted mt-0.5">Conectado via MCP oficial</div>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {[1, 2, 3].map((n) => (
              <span
                key={n}
                className={cn(
                  "h-2 rounded-full transition-all",
                  step === n ? "w-7 bg-primary" : step > n ? "w-2 bg-primary/60" : "w-2 bg-border",
                )}
              />
            ))}
          </div>
        </div>

        {/* Main Wizard Card */}
        <div className="card p-6 sm:p-8 shadow-lg">
          {step === 1 && (
            <form onSubmit={connectKey} className="space-y-6">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft text-primary px-3 py-1 text-xs font-medium">
                  <Sparkles className="h-3.5 w-3.5" />
                  Sem login ou senha
                </div>
                <h1 className="text-2xl sm:text-3xl tracking-tight">
                  Conecte sua API key da AUVP
                </h1>
                <p className="text-sm text-muted leading-relaxed">
                  Cole a chave MCP da sua conta AUVP Financeiro. Ela fica protegida em um cookie criptografado no servidor e seus dados ficam em cache local para carregamento instantâneo.
                </p>
              </div>

              <div className="space-y-2">
                <label htmlFor="apiKey" className="text-xs font-medium text-muted flex items-center gap-1.5">
                  <KeyRound className="h-3.5 w-3.5" />
                  Sua API key (x-api-key)
                </label>
                <input
                  id="apiKey"
                  type="password"
                  autoComplete="off"
                  spellCheck={false}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="auvp_..."
                  className="w-full rounded-2xl border border-border bg-surface-2 px-4 py-3.5 text-sm font-mono outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all"
                  required
                />
              </div>

              <div className="rounded-2xl bg-surface-2/80 p-4 text-xs text-muted space-y-1.5">
                <div className="font-medium text-fg">Como encontrar sua chave:</div>
                <p>1. Abra o app ou painel do <strong>AUVP Financeiro</strong> → Configurações → Conexões MCP / API Keys.</p>
                <p>2. Crie uma chave escolhendo se libera apenas <strong>leitura</strong> ou <strong>leitura e modificação</strong>.</p>
                <p>3. Nosso painel detecta automaticamente as permissões liberadas por você.</p>
              </div>

              {error && (
                <div className="rounded-2xl border border-danger/30 bg-danger-soft px-4 py-3 text-xs font-medium text-danger">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full btn-solid rounded-full py-3.5 px-5 text-sm font-medium hover:opacity-95 disabled:opacity-60 transition-opacity flex items-center justify-center gap-2"
              >
                {loading ? "Validando chave e permissões..." : "Conectar ao AUVP MCP"}
                {!loading && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>
          )}

          {step === 2 && user && caps && (
            <div className="space-y-3">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-success-soft text-success px-3 py-1 text-xs font-medium">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Conectado com sucesso
                </div>
                <h1 className="text-2xl tracking-tight">
                  Olá, {user.name.split(" ")[0]}!
                </h1>
                <p className="text-sm text-muted">
                  Personalize o visual do seu painel. Você pode trocar de tema a qualquer momento.
                </p>
              </div>

              {/* Permission status banner */}
              <div
                className={cn(
                  "rounded-2xl border p-4 flex items-start gap-3",
                  caps.write ? "border-success/30 bg-success-soft/60" : "border-warning/30 bg-warning-soft/70",
                )}
              >
                {caps.write ? (
                  <ShieldCheck className="h-5 w-5 text-success shrink-0 mt-0.5" />
                ) : (
                  <Lock className="h-5 w-5 text-warning shrink-0 mt-0.5" />
                )}
                <div className="text-xs space-y-0.5">
                  <div className="font-medium text-sm text-fg">
                    {caps.write ? "Leitura e modificação liberadas" : "Modo somente leitura detectado"}
                  </div>
                  <p className="text-muted">
                    {caps.write
                      ? "Você poderá criar lançamentos manuais, renomear transações, categorizar e gerenciar tags."
                      : "Sua chave não liberou escrita — exibiremos todos os seus dados, gráficos e simuladores sem opções de alteração."}
                  </p>
                </div>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-muted">Como prefere ser chamado</span>
                <input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full rounded-2xl border border-border bg-surface-2 px-4 py-3 text-sm outline-none focus:border-primary"
                />
              </label>

              {/* Mode + Color Theme selector with live preview */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted flex items-center gap-1.5">
                    <Palette className="h-3.5 w-3.5" />
                    Escolha seu tema
                  </span>
                  <Segmented
                    label="Modo de cor"
                    options={[
                      { id: "dark", label: <><Moon className="h-3.5 w-3.5" /> Escuro</> },
                      { id: "light", label: <><Sun className="h-3.5 w-3.5" /> Claro</> },
                    ]}
                    value={prefs.mode === "light" ? "light" : "dark"}
                    onChange={(mode) => update({ mode })}
                  />
                </div>
                <ThemeGrid />
              </div>

              <button
                type="button"
                onClick={() => setStep(3)}
                className="w-full btn-solid rounded-full py-3.5 text-sm font-medium hover:opacity-95 flex items-center justify-center gap-2"
              >
                Continuar
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft text-primary px-3 py-1 text-xs font-medium">
                  <Target className="h-3.5 w-3.5" />
                  Último passo
                </div>
                <h1 className="text-2xl tracking-tight">Defina seu teto de gastos mensal</h1>
                <p className="text-sm text-muted">
                  Usamos esse valor para calcular a curva de ritmo na Visão Geral e quanto você pode gastar por dia até o fim do mês.
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-muted">
                  Limite mensal de gastos (R$)
                </label>
                <input
                  value={limitStr}
                  onChange={(e) => setLimitStr(e.target.value)}
                  inputMode="decimal"
                  className="w-full rounded-2xl border border-border bg-surface-2 px-4 py-3.5 text-lg font-medium tabular-nums outline-none focus:border-primary"
                />
                {user?.monthlyIncome && (
                  <p className="text-xs text-muted">
                    Renda cadastrada no AUVP: <strong>{fmtBRL0(user.monthlyIncome)}</strong> (sugerimos ~70% para gastos).
                  </p>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[3000, 6000, 12000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setLimitStr(String(preset))}
                    className="rounded-xl border border-border bg-surface-2 py-2 text-xs font-medium hover:border-primary hover:text-primary transition-colors"
                  >
                    {fmtBRL0(preset)}
                  </button>
                ))}
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="rounded-2xl border border-border px-5 py-3.5 text-sm font-medium text-muted hover:text-fg"
                >
                  Voltar
                </button>
                <button
                  type="button"
                  onClick={finish}
                  className="flex-1 btn-solid rounded-full py-3.5 text-sm font-medium hover:opacity-95 flex items-center justify-center gap-2"
                >
                  Abrir meu painel
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        <p className="text-center text-xs text-muted mt-5">
          Sua chave nunca é exposta ao JavaScript do navegador e só se comunica com <code>financas-api.auvp.com.br</code>.
        </p>
      </div>
    </div>
  );
}
