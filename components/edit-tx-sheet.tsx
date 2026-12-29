"use client";

import { useState } from "react";
import { Lock, Plus, Sparkles } from "lucide-react";
import { Sheet } from "./sheet";
import { MerchantAvatar } from "./merchant-avatar";
import { Money } from "./money";
import { CATEGORY_NAMES, categoryName } from "@/lib/domain/categories";
import type { Budget, TagItem, Tx } from "@/lib/domain/types";
import { cn, fmtDateTime } from "@/lib/format";
import { useCreateTag, usePatchTx } from "@/lib/hooks";
import { resolveMerchant } from "@/lib/merchants/engine";

const CATEGORIES_SORTED = Object.entries(CATEGORY_NAMES)
  .map(([id, name]) => ({ id: Number(id), name }))
  .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

export function EditTxSheet({
  tx,
  onClose,
  canWrite,
  budgets,
  tags,
}: {
  tx: Tx | null;
  onClose: () => void;
  canWrite: boolean;
  budgets: Budget[];
  tags: TagItem[];
}) {
  if (!tx) return null;
  return <EditTxSheetInner key={tx.id} tx={tx} onClose={onClose} canWrite={canWrite} budgets={budgets} tags={tags} />;
}

function EditTxSheetInner({
  tx,
  onClose,
  canWrite,
  budgets,
  tags,
}: {
  tx: Tx;
  onClose: () => void;
  canWrite: boolean;
  budgets: Budget[];
  tags: TagItem[];
}) {
  const patchTx = usePatchTx();
  const createTag = useCreateTag();

  const [displayName, setDisplayName] = useState(tx.description);
  const [categoryId, setCategoryId] = useState<string>(tx.categoryId ? String(tx.categoryId) : "");
  const [budgetId, setBudgetId] = useState<string>(tx.budgetId ? String(tx.budgetId) : "");
  const [selectedTags, setSelectedTags] = useState<number[]>(tx.tagIds);
  const [observations, setObservations] = useState(tx.observations ?? "");
  const [ignored, setIgnored] = useState(tx.ignored);
  const [newTagName, setNewTagName] = useState("");
  const [newTagColor, setNewTagColor] = useState("#1a73e8");
  const [addingTag, setAddingTag] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const merchant = resolveMerchant({
    description: tx.description,
    categoryId: tx.categoryId,
    operationType: tx.operationType,
    counterpart: tx.counterpart,
  });
  const suggestedBudget = merchant.suggestedBudgetKey
    ? budgets.find((b) => b.key === merchant.suggestedBudgetKey)
    : null;

  const toggleTag = (id: number) =>
    setSelectedTags((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  async function onCreateTag() {
    if (!newTagName.trim()) return;
    try {
      await createTag.mutateAsync({ name: newTagName.trim(), color: newTagColor });
      setNewTagName("");
      setAddingTag(false);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const addTagIds = selectedTags.filter((id) => !tx.tagIds.includes(id));
    const removeTagIds = tx.tagIds.filter((id) => !selectedTags.includes(id));

    const payload: Parameters<typeof patchTx.mutateAsync>[0] = { id: tx.id };
    if (displayName.trim() && displayName.trim() !== tx.description) {
      payload.descricaoExibida = displayName.trim();
    }
    const nextCat = categoryId ? Number(categoryId) : null;
    if (nextCat !== tx.categoryId) payload.categoriaId = nextCat;

    const nextBudget = budgetId ? Number(budgetId) : null;
    if (tx.type === "DEBIT" && nextBudget !== tx.budgetId) payload.orcamentoId = nextBudget;
    if (tx.type === "CREDIT" && nextBudget === null && tx.budgetId !== null) payload.orcamentoId = null;

    if (observations !== (tx.observations ?? "")) payload.observacoes = observations;
    if (ignored !== tx.ignored) payload.ignore = ignored;
    if (addTagIds.length) payload.addTagIds = addTagIds;
    if (removeTagIds.length) payload.removeTagIds = removeTagIds;

    try {
      await patchTx.mutateAsync(payload);
      onClose();
    } catch (err) {
      setError((err as Error).message || "Não foi possível atualizar a transação.");
    }
  }

  return (
    <Sheet open onOpenChange={(o) => !o && onClose()} title="Detalhes da transação" description={fmtDateTime(tx.date)}>
      <div className="space-y-3">
        <div className="flex items-center gap-3.5 rounded-2xl bg-surface-2/80 p-4">
          <MerchantAvatar
            description={tx.description}
            categoryId={tx.categoryId}
            operationType={tx.operationType}
            counterpart={tx.counterpart}
            bankLogo={tx.bankLogo}
            size="lg"
          />
          <div className="min-w-0 flex-1">
            <div className="font-medium text-sm truncate">{merchant.cleanName}</div>
            <div className="text-xs text-muted truncate">
              {tx.accountName || "Manual"}
              {tx.cardLast4 ? ` ••${tx.cardLast4}` : ""}
              {tx.operationType ? ` · ${tx.operationType}` : ""}
            </div>
          </div>
          <Money
            value={tx.amount}
            signed
            className={cn("text-base font-medium shrink-0", tx.type === "CREDIT" ? "text-success" : "text-fg")}
          />
        </div>

        {canWrite && tx.type === "DEBIT" && (merchant.suggestedCategoryId || (suggestedBudget && !tx.budgetId)) && (
          <div className="rounded-2xl border bg-primary-soft/60 p-3.5 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="h-4 w-4 text-primary shrink-0" />
              <div className="truncate">
                <span className="font-medium text-primary">Sugestão automática: </span>
                <span className="text-fg">
                  {merchant.suggestedCategoryId ? categoryName(merchant.suggestedCategoryId) : ""}
                  {merchant.suggestedCategoryId && suggestedBudget ? " · " : ""}
                  {suggestedBudget?.name ?? ""}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                if (merchant.suggestedCategoryId) setCategoryId(String(merchant.suggestedCategoryId));
                if (suggestedBudget) setBudgetId(String(suggestedBudget.id));
              }}
              className="shrink-0 rounded-full bg-primary px-3 py-1 text-[11px] font-medium text-primary-fg"
            >
              Preencher
            </button>
          </div>
        )}

        {!canWrite && (
          <div className="flex items-center gap-2 rounded-xl bg-warning-soft px-3.5 py-2.5 text-xs text-warning font-medium">
            <Lock className="h-3.5 w-3.5 shrink-0" />
            Modo somente leitura — sua API key não permite modificações.
          </div>
        )}

        <form onSubmit={onSave} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted">Descrição exibida</span>
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              disabled={!canWrite}
              className="w-full rounded-xl border border-border bg-surface-2 px-3.5 py-2.5 text-sm outline-none focus:border-primary disabled:opacity-65"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted">Categoria</span>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              disabled={!canWrite}
              className="w-full rounded-xl border border-border bg-surface-2 px-3.5 py-2.5 text-sm outline-none focus:border-primary disabled:opacity-65"
            >
              <option value="">Sem categoria</option>
              {CATEGORIES_SORTED.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted">
              Orçamento AUVP {tx.type === "CREDIT" && "(apenas saídas)"}
            </span>
            <select
              value={budgetId}
              onChange={(e) => setBudgetId(e.target.value)}
              disabled={!canWrite || tx.type === "CREDIT"}
              className="w-full rounded-xl border border-border bg-surface-2 px-3.5 py-2.5 text-sm outline-none focus:border-primary disabled:opacity-65"
            >
              <option value="">Sem orçamento</option>
              {budgets.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.goalPct}%)
                </option>
              ))}
            </select>
          </label>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted">Tags</span>
              {canWrite && (
                <button
                  type="button"
                  onClick={() => setAddingTag((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  <Plus className="h-3 w-3" /> Nova tag
                </button>
              )}
            </div>

            {addingTag && (
              <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-2 p-2">
                <input
                  type="color"
                  value={newTagColor}
                  onChange={(e) => setNewTagColor(e.target.value)}
                  className="h-7 w-7 rounded cursor-pointer border-0 bg-transparent"
                />
                <input
                  value={newTagName}
                  onChange={(e) => setNewTagName(e.target.value)}
                  placeholder="Nome da tag"
                  className="flex-1 bg-transparent text-xs outline-none"
                />
                <button
                  type="button"
                  onClick={onCreateTag}
                  disabled={createTag.isPending}
                  className="rounded-lg bg-primary px-2.5 py-1 text-xs font-medium text-primary-fg"
                >
                  Criar
                </button>
              </div>
            )}

            <div className="flex flex-wrap gap-1.5">
              {tags.map((t) => {
                const active = selectedTags.includes(t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    disabled={!canWrite}
                    onClick={() => toggleTag(t.id)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium border transition-all",
                      active ? "border-primary bg-primary-soft text-primary" : "border-border bg-surface-2 text-muted hover:text-fg",
                      !canWrite && "cursor-default",
                    )}
                  >
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: t.color }} />
                    {t.name}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-muted">Observações</span>
            <textarea
              rows={2}
              value={observations}
              onChange={(e) => setObservations(e.target.value)}
              disabled={!canWrite}
              className="w-full rounded-xl border border-border bg-surface-2 px-3.5 py-2 text-sm outline-none focus:border-primary disabled:opacity-65"
            />
          </label>

          {canWrite && (
            <label className="flex items-center justify-between rounded-xl border border-border bg-surface-2 px-3.5 py-2.5 cursor-pointer">
              <div>
                <div className="text-xs font-medium">Ignorar nos cálculos</div>
                <div className="text-[11px] text-muted">Exclui esta movimentação dos totais do mês</div>
              </div>
              <input
                type="checkbox"
                checked={ignored}
                onChange={(e) => setIgnored(e.target.checked)}
                className="h-4 w-4 accent-primary"
              />
            </label>
          )}

          {error && <p className="text-xs font-medium text-danger bg-danger-soft rounded-xl px-3 py-2">{error}</p>}

          {canWrite && (
            <button
              type="submit"
              disabled={patchTx.isPending}
              className="w-full btn-solid rounded-full py-3 text-sm font-medium hover:opacity-95 disabled:opacity-50"
            >
              {patchTx.isPending ? "Salvando alterações..." : "Salvar alterações"}
            </button>
          )}
        </form>
      </div>
    </Sheet>
  );
}
