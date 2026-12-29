"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "./api-client";
import type { Bootstrap, CardBills, CashflowMonth, TxPage, Wealth } from "./domain/types";
import { addMonths, monthRange, ym } from "./format";

export function useBootstrap(month?: string) {
  const m = month || ym(new Date());
  return useQuery({
    queryKey: ["bootstrap", m],
    queryFn: () => apiFetch<Bootstrap>(`/api/bootstrap?month=${encodeURIComponent(m)}`),
    staleTime: 2 * 60 * 1000,
  });
}

export interface TxFilters {
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
  type?: "CREDIT" | "DEBIT" | "";
  description?: string;
  accountId?: number | null;
  tagId?: number | null;
  budgetId?: number | null;
}

export function useTransactions(filters: TxFilters, enabled = true) {
  const sp = new URLSearchParams();
  if (filters.from) sp.set("from", filters.from);
  if (filters.to) sp.set("to", filters.to);
  if (filters.page) sp.set("page", String(filters.page));
  if (filters.limit) sp.set("limit", String(filters.limit));
  if (filters.type) sp.set("type", filters.type);
  if (filters.description) sp.set("description", filters.description);
  if (filters.accountId) sp.set("accountIds", String(filters.accountId));
  if (filters.tagId) sp.set("tagIds", String(filters.tagId));
  if (filters.budgetId) sp.set("budgetIds", String(filters.budgetId));

  const qs = sp.toString();
  return useQuery({
    queryKey: ["transactions", qs],
    queryFn: () => apiFetch<TxPage>(`/api/transactions?${qs}`),
    staleTime: 2 * 60 * 1000,
    enabled,
  });
}

/** Fetches the last ~5 months of transactions (up to 500 items) for recurrence & installment detection. */
export function useRecurrenceSource(baseMonth: string) {
  const from = monthRange(addMonths(baseMonth, -4)).from;
  const to = monthRange(baseMonth).to;
  return useTransactions({ from, to, limit: 500, page: 1 });
}

export function useCashflow(months = 12) {
  return useQuery({
    queryKey: ["cashflow", months],
    queryFn: () => apiFetch<{ months: CashflowMonth[] }>(`/api/cashflow?months=${months}`),
    staleTime: 10 * 60 * 1000,
  });
}

export function useBills() {
  return useQuery({
    queryKey: ["bills"],
    queryFn: () => apiFetch<{ cards: CardBills[] }>("/api/bills"),
    staleTime: 5 * 60 * 1000,
  });
}

export function useWealth() {
  return useQuery({
    queryKey: ["wealth"],
    queryFn: () => apiFetch<Wealth>("/api/wealth"),
    staleTime: 5 * 60 * 1000,
  });
}

export function useCreateTx() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      descricao: string;
      valor: number;
      data: string;
      tipo: "CREDIT" | "DEBIT";
      contaId?: number;
      categoriaId?: number;
      tagIds?: number[];
      observacoes?: string;
      mesReferencia?: string;
    }) => apiFetch("/api/transactions", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["bootstrap"] });
      qc.invalidateQueries({ queryKey: ["transactions"] });
      qc.invalidateQueries({ queryKey: ["cashflow"] });
    },
  });
}

export function usePatchTx() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...body
    }: {
      id: number;
      descricaoExibida?: string | null;
      categoriaId?: number | null;
      orcamentoId?: number | null;
      observacoes?: string;
      mesReferencia?: string;
      ignore?: boolean;
      addTagIds?: number[];
      removeTagIds?: number[];
    }) => apiFetch(`/api/transactions/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["bootstrap"] });
      qc.invalidateQueries({ queryKey: ["transactions"] });
    },
  });
}

export function useCreateTag() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { name: string; color: string }) =>
      apiFetch("/api/tags", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["bootstrap"] });
    },
  });
}

export function useResync() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => apiFetch("/api/resync", { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries();
    },
  });
}
