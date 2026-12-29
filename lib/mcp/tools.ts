import "server-only";
import { callEndpoint, callTool } from "./client";
import {
  BillEstimateSchema,
  CategoriasSchema,
  ConnectionsSchema,
  ContasResponseSchema,
  DashboardSchema,
  FaturasSchema,
  InvestmentsSchema,
  NetWorthSchema,
  OrcamentosSchema,
  ProfileSchema,
  RestTransactionSchema,
  RestTransactionsPageSchema,
  SaudeSchema,
  TagsSchema,
  lenient,
} from "./schemas";

export async function getProfile(apiKey: string) {
  const raw = await callEndpoint(apiKey, "GET", "/users/profile");
  return lenient(ProfileSchema, raw, "profile");
}

export async function getAccounts(apiKey: string) {
  const raw = await callTool(apiKey, "listar_contas");
  return lenient(ContasResponseSchema, raw, "listar_contas");
}

export async function getConnections(apiKey: string) {
  const raw = await callEndpoint(apiKey, "GET", "/accounts/connections");
  return lenient(ConnectionsSchema, raw, "connections");
}

export async function getDashboard(apiKey: string, opts: { mes?: string; dataInicial?: string; dataFinal?: string } = {}) {
  const args: Record<string, unknown> = {};
  if (opts.mes) args.mes = opts.mes;
  if (opts.dataInicial) args.dataInicial = opts.dataInicial;
  if (opts.dataFinal) args.dataFinal = opts.dataFinal;
  const raw = await callTool(apiKey, "resumo_dashboard", args);
  return lenient(DashboardSchema, raw, "resumo_dashboard");
}

export async function getBudgets(apiKey: string, mes?: string) {
  const raw = await callTool(apiKey, "listar_orcamentos", mes ? { mes } : {});
  return lenient(OrcamentosSchema, raw, "listar_orcamentos");
}

export async function getTags(apiKey: string) {
  const raw = await callTool(apiKey, "listar_tags");
  return lenient(TagsSchema, raw, "listar_tags");
}

export async function getHealth(apiKey: string) {
  const raw = await callTool(apiKey, "saude_das_conexoes");
  return lenient(SaudeSchema, raw, "saude_das_conexoes");
}

export async function getCategories(apiKey: string) {
  const raw = await callTool(apiKey, "listar_categorias");
  return lenient(CategoriasSchema, raw, "listar_categorias");
}

export interface TxQuery {
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
  type?: "CREDIT" | "DEBIT";
  description?: string;
  accountIds?: number[];
  tagIds?: number[];
  budgetIds?: number[];
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export async function getTransactions(apiKey: string, q: TxQuery = {}) {
  const query: Record<string, unknown> = {
    page: q.page ?? 1,
    limit: Math.min(q.limit ?? 50, 500),
    sortBy: q.sortBy ?? "date",
    sortOrder: q.sortOrder ?? "desc",
  };
  if (q.from) query.from = q.from;
  if (q.to) query.to = q.to;
  if (q.type) query.type = q.type;
  if (q.description) query.description = q.description;
  if (q.accountIds?.length) query.accountIds = q.accountIds.join(",");
  if (q.tagIds?.length) query.tagIds = q.tagIds.join(",");
  if (q.budgetIds?.length) query.budgetIds = q.budgetIds.join(",");
  const raw = await callEndpoint(apiKey, "GET", "/transactions", { query });
  return lenient(RestTransactionsPageSchema, raw, "transactions");
}

export async function getTransactionDetail(apiKey: string, id: number) {
  const raw = await callEndpoint(apiKey, "GET", `/transactions/${id}`);
  return lenient(RestTransactionSchema, raw, `transaction:${id}`);
}

export async function getBills(apiKey: string, contaExternaId: string, faturaId?: string) {
  const args: Record<string, unknown> = { contaExternaId };
  if (faturaId) args.faturaId = faturaId;
  const raw = await callTool(apiKey, "listar_faturas", args);
  return lenient(FaturasSchema, raw, `faturas:${contaExternaId}`);
}

export async function getBillEstimate(apiKey: string, accountId: number) {
  const raw = await callEndpoint(apiKey, "GET", `/bills/account/${accountId}/estimated`);
  return lenient(BillEstimateSchema, raw, `bill_estimate:${accountId}`);
}

export async function getInvestments(apiKey: string) {
  const raw = await callEndpoint(apiKey, "GET", "/investments");
  return lenient(InvestmentsSchema, raw, "investments");
}

export async function getNetWorth(apiKey: string) {
  const raw = await callEndpoint(apiKey, "GET", "/dashboard/net-worth");
  return lenient(NetWorthSchema, raw, "net-worth");
}

export async function createManualTx(
  apiKey: string,
  input: {
    descricao: string;
    valor: number;
    data: string;
    tipo: "CREDIT" | "DEBIT";
    contaId?: number;
    categoriaId?: number;
    tagIds?: number[];
    observacoes?: string;
    mesReferencia?: string;
  },
) {
  const valor = input.tipo === "DEBIT" ? -Math.abs(input.valor) : Math.abs(input.valor);
  return callTool(apiKey, "criar_transacao_manual", { ...input, valor });
}

export async function editTx(
  apiKey: string,
  input: {
    id: number;
    descricaoExibida?: string | null;
    descricao?: string;
    categoriaId?: number | null;
    orcamentoId?: number | null;
    observacoes?: string;
    mesReferencia?: string;
  },
) {
  return callTool(apiKey, "editar_transacao", input);
}

export async function setTxIgnored(apiKey: string, id: number, ignore: boolean) {
  return callEndpoint(apiKey, "PATCH", `/transactions/${id}`, { corpo: { ignore } });
}

export async function addTxTags(apiKey: string, id: number, tagIds: number[]) {
  if (!tagIds.length) return null;
  return callTool(apiKey, "marcar_transacao_com_tags", { id, tagIds });
}

export async function removeTxTags(apiKey: string, id: number, tagIds: number[]) {
  if (!tagIds.length) return null;
  return callTool(apiKey, "desmarcar_transacao_tags", { id, tagIds });
}

export async function createTag(apiKey: string, name: string, color: string) {
  return callEndpoint(apiKey, "POST", "/tags", { corpo: { name, color } });
}

export async function resyncItems(apiKey: string) {
  return callEndpoint(apiKey, "POST", "/items/resync");
}
