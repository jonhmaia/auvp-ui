"use client";

import { useState } from "react";
import { Lock } from "lucide-react";
import { Sheet } from "./sheet";
import { CATEGORY_NAMES } from "@/lib/domain/categories";
import type { Account, TagItem } from "@/lib/domain/types";
import { useCreateTx } from "@/lib/hooks";
import { cn, ymd } from "@/lib/format";

const CATEGORIES_SORTED = Object.entries(CATEGORY_NAMES)
  .map(([id, name]) => ({ id: Number(id), name }))
  .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

export function ManualTxSheet({
  open,
  onOpenChange,
  canWrite,
  accounts,
  tags,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  canWrite: boolean;
  accounts: Account[];
  tags: TagItem[];
}) {
  const createTx = useCreateTx();
  const [tipo, setTipo] = useState<"DEBIT" | "CREDIT">("DEBIT");
  const [descricao, setDescricao] = useState("");
  const [valorStr, setValorStr] = useState("");
  const [data, setData] = useState(() => ymd(new Date()));
  const [contaId, setContaId] = useState<string>("");
  const [categoriaId, setCategoriaId] = useState<string>("");
  const [selectedTags, setSelectedTags] = useState<number[]>([]);
  const [observacoes, setObservacoes] = useState("");
  const [error, setError] = useState<string | null>(null);

  const toggleTag = (id: number) =>
    setSelectedTags((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const num = Number(valorStr.replace(/\./g, "").replace(",", "."));
    if (!descricao.trim()) return setError("Informe uma descrição.");
    if (!Number.isFinite(num) || num <= 0) return setError("Informe um valor maior que zero.");

    try {
      await createTx.mutateAsync({
        descricao: descricao.trim(),
        valor: tipo === "DEBIT" ? -num : num,
        data,
        tipo,
        contaId: contaId ? Number(contaId) : undefined,
        categoriaId: categoriaId ? Number(categoriaId) : undefined,
        tagIds: selectedTags.length ? selectedTags : undefined,
        observacoes: observacoes.trim() || undefined,
      });
      setDescricao("");
      setValorStr("");
      setObservacoes("");
      setSelectedTags([]);
      onOpenChange(false);
    } catch (err) {
      setError((err as Error).message || "Não foi possível salvar.");
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Nova transação manual" description="Lançamento direto no AUVP Financeiro">
      {!canWrite ? (
        <div className="rounded-2xl border border-warning/30 bg-warning-soft p-5 text-sm space-y-2">
          <div className="flex items-center gap-2 font-medium text-warning">
            <Lock className="h-4 w-4" />
            API key somente leitura
          </div>
          <p className="text-muted">
            A API key conectada nesta sessão não possui permissão de escrita. Para lançar ou editar transações, gere uma key com permissão de modificação no app AUVP e troque em Ajustes.
          </p>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-surface-2">
            {(["DEBIT", "CREDIT"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTipo(t)}
                className={cn(
                  "py-2 rounded-xl text-sm font-medium transition-all",
                  tipo === t
                    ? t === "DEBIT"
                      ? "bg-danger text-white"
                      : "bg-success text-white"
                    : "text-muted hover:text-fg",
                )}
              >
                {t === "DEBIT" ? "Saída (Gasto)" : "Entrada (Receita)"}
              </button>
            ))}
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted">Descrição</span>
            <input
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Ex.: Almoço, Freelance, Aluguel..."
              className="w-full rounded-xl border border-border bg-surface-2 px-3.5 py-2.5 text-sm outline-none focus:border-primary"
              required
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-muted">Valor (R$)</span>
              <input
                value={valorStr}
                onChange={(e) => setValorStr(e.target.value)}
                placeholder="150,00"
                inputMode="decimal"
                className="w-full rounded-xl border border-border bg-surface-2 px-3.5 py-2.5 text-sm tabular-nums outline-none focus:border-primary"
                required
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-muted">Data</span>
              <input
                type="date"
                value={data}
                onChange={(e) => setData(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface-2 px-3.5 py-2.5 text-sm outline-none focus:border-primary"
                required
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted">Conta (opcional)</span>
            <select
              value={contaId}
              onChange={(e) => setContaId(e.target.value)}
              className="w-full rounded-xl border border-border bg-surface-2 px-3.5 py-2.5 text-sm outline-none focus:border-primary"
            >
              <option value="">Sem vínculo de conta</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.bankName ? `${a.bankName} — ` : ""}{a.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted">Categoria</span>
            <select
              value={categoriaId}
              onChange={(e) => setCategoriaId(e.target.value)}
              className="w-full rounded-xl border border-border bg-surface-2 px-3.5 py-2.5 text-sm outline-none focus:border-primary"
            >
              <option value="">Automática / sem categoria</option>
              {CATEGORIES_SORTED.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          {tags.length > 0 && (
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-muted">Tags</span>
              <div className="flex flex-wrap gap-1.5">
                {tags.map((t) => {
                  const active = selectedTags.includes(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => toggleTag(t.id)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium border transition-all",
                        active ? "border-primary bg-primary-soft text-primary" : "border-border bg-surface-2 text-muted hover:text-fg",
                      )}
                    >
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: t.color }} />
                      {t.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted">Observações</span>
            <textarea
              rows={2}
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              placeholder="Detalhes opcionais..."
              className="w-full rounded-xl border border-border bg-surface-2 px-3.5 py-2 text-sm outline-none focus:border-primary"
            />
          </label>

          {error && <p className="text-xs font-medium text-danger bg-danger-soft rounded-xl px-3 py-2">{error}</p>}

          <button
            type="submit"
            disabled={createTx.isPending}
            className="w-full btn-solid rounded-full py-3 text-sm font-medium hover:opacity-95 disabled:opacity-50 transition-opacity"
          >
            {createTx.isPending ? "Salvando..." : "Salvar transação"}
          </button>
        </form>
      )}
    </Sheet>
  );
}
