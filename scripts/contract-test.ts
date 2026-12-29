/**
 * Read-only live contract test against https://financas-api.auvp.com.br/mcp.
 * Reads AUVP_API_KEY from `.env.local` and validates real payloads against our Zod schemas + mappers.
 */
import "dotenv/config";
import dotenv from "dotenv";
import {
  ConnectionsSchema,
  ContasResponseSchema,
  DashboardSchema,
  InvestmentsSchema,
  NetWorthSchema,
  OrcamentosSchema,
  ProfileSchema,
  RestTransactionsPageSchema,
  SaudeSchema,
  TagsSchema,
} from "../lib/mcp/schemas";
import { mapBootstrap, mapRestTransaction, mapWealth } from "../lib/domain/mappers";

dotenv.config({ path: ".env.local" });

const KEY = process.env.AUVP_API_KEY;
const URL = process.env.AUVP_MCP_URL ?? "https://financas-api.auvp.com.br/mcp";

if (!KEY) {
  console.error("Defina AUVP_API_KEY no .env.local para rodar o teste de contrato.");
  process.exit(1);
}

async function callTool(name: string, args: Record<string, unknown> = {}) {
  const res = await fetch(URL, {
    method: "POST",
    headers: {
      "x-api-key": KEY!,
      Accept: "application/json, text/event-stream",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: crypto.randomUUID(), method: "tools/call", params: { name, arguments: args } }),
  });
  if (!res.ok) throw new Error(`${name} HTTP ${res.status}`);
  const text = await res.text();
  const lines = text.split(/\r?\n/).filter((l) => l.startsWith("data:"));
  const msg = JSON.parse(lines.length ? lines[lines.length - 1]!.slice(5) : text);
  if (msg.error) throw new Error(`${name} RPC error: ${msg.error.message}`);
  const raw = msg.result?.content?.[0]?.text ?? "";
  if (msg.result?.isError) throw new Error(`${name} tool error: ${raw}`);
  return JSON.parse(raw);
}

async function callEndpoint(caminho: string, query?: Record<string, unknown>) {
  let out = await callTool("chamar_endpoint", { metodo: "GET", caminho, ...(query ? { query } : {}) });
  if (out && typeof out === "object" && "resposta" in out) out = out.resposta;
  if (out && typeof out === "object" && !Array.isArray(out) && "data" in out && "status" in out) return out.data;
  return out;
}

async function main() {
  console.log("Running read-only contract test against", URL);
  const [profileRaw, contasRaw, connsRaw, dashRaw, orcRaw, tagsRaw, saudeRaw, txRaw, nwRaw, invRaw] = await Promise.all([
    callEndpoint("/users/profile"),
    callTool("listar_contas"),
    callEndpoint("/accounts/connections"),
    callTool("resumo_dashboard"),
    callTool("listar_orcamentos"),
    callTool("listar_tags"),
    callTool("saude_das_conexoes"),
    callEndpoint("/transactions", { limit: 15, page: 1 }),
    callEndpoint("/dashboard/net-worth"),
    callEndpoint("/investments"),
  ]);

  const profile = ProfileSchema.parse(profileRaw);
  const contas = ContasResponseSchema.parse(contasRaw);
  const connections = ConnectionsSchema.parse(connsRaw);
  const dashboard = DashboardSchema.parse(dashRaw);
  const orcamentos = OrcamentosSchema.parse(orcRaw);
  const tags = TagsSchema.parse(tagsRaw);
  const saude = SaudeSchema.parse(saudeRaw);
  const txPage = RestTransactionsPageSchema.parse(txRaw);
  const nw = NetWorthSchema.parse(nwRaw);
  const inv = InvestmentsSchema.parse(invRaw);

  const boot = mapBootstrap({
    month: profile.current_reference_month || "2026-12",
    profile,
    capabilities: { write: true, tools: [], checkedAt: new Date().toISOString() },
    contas,
    connections,
    dashboard,
    orcamentos,
    tags: tags.tags,
    saude,
  });

  const wealth = mapWealth(nw, inv);
  const mappedTx = txPage.transactions.map(mapRestTransaction);

  console.log("ALL 10 SCHEMAS PASSED!");
  console.log({
    userId: boot.user.id,
    accounts: boot.accounts.length,
    accountsWithLogo: boot.accounts.filter((a) => a.bankLogo).length,
    budgets: boot.budgets.length,
    spent: boot.totals.spent,
    income: boot.totals.income,
    result: boot.totals.result,
    spendingPointsCount: boot.spending.length,
    spendingPointsSum: Math.round(boot.spending.reduce((s, p) => s + p.amount, 0) * 100) / 100,
    mappedTransactions: mappedTx.length,
    netWorth: wealth.netWorth,
    investmentsTotal: wealth.investments?.total,
  });
}

main().catch((err) => {
  console.error("Contract test failed:", err);
  process.exit(1);
});
