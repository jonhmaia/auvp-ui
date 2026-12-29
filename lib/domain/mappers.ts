import type {
  Connection,
  ContasResponse,
  Dashboard,
  Investments,
  NetWorth,
  Orcamentos,
  Profile,
  RestTransaction,
  Saude,
  Tag,
} from "@/lib/mcp/schemas";
import type {
  Account,
  Bootstrap,
  Budget,
  Capabilities,
  ConnectionHealth,
  SpendPoint,
  TagItem,
  Tx,
  UserInfo,
  Wealth,
} from "./types";

export function mapUser(p: Profile): UserInfo {
  const income = p.monthly_income != null ? Number(p.monthly_income) : null;
  const now = new Date();
  const fallbackMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  return {
    id: p.id,
    name: p.name,
    email: p.email ?? null,
    monthlyIncome: income != null && !Number.isNaN(income) ? income : null,
    financialGoals: p.financial_goals ?? null,
    monthStartDay: p.month_start_day ?? 1,
    currentReferenceMonth: p.current_reference_month ?? fallbackMonth,
  };
}

export function mapAccounts(contasRes: ContasResponse, connections: Connection[]): Account[] {
  const byAccId = new Map<number, { bankName: string | null; logo: string | null; color: string | null; itemId: string }>();
  for (const c of connections) {
    for (const a of c.accounts) {
      byAccId.set(a.id, {
        bankName: c.bankName ?? null,
        logo: c.connectorImageUrl ?? null,
        color: c.connectorPrimaryColor ? (c.connectorPrimaryColor.startsWith("#") ? c.connectorPrimaryColor : `#${c.connectorPrimaryColor}`) : null,
        itemId: c.itemId,
      });
    }
  }
  return contasRes.contas.map((c) => {
    const conn = byAccId.get(c.id);
    return {
      id: c.id,
      externalId: c.idExterno,
      name: c.nome,
      type: c.tipo,
      subtype: c.subtipo,
      balance: c.saldo,
      balanceUnknown: Boolean(c.saldoNaoInformado),
      cardDebt: c.dividaDoCartao ?? null,
      number: c.numero ?? null,
      brand: c.marca ?? null,
      bankName: conn?.bankName ?? null,
      bankLogo: conn?.logo ?? null,
      bankColor: conn?.color ?? null,
      itemId: conn?.itemId ?? null,
    };
  });
}

export function mapRestTransaction(t: RestTransaction): Tx {
  const inst = t.transaction_credit_data?.installments;
  const cur = t.transaction_credit_data?.current_installment;
  const colorRaw = t.connectorPrimaryColor ?? null;
  const color = colorRaw ? (colorRaw.startsWith("#") ? colorRaw : `#${colorRaw}`) : null;
  const counterpart = t.payment_data?.payer?.name || t.payment_data?.receiver?.name || null;
  return {
    id: t.id,
    date: t.date,
    description: t.display_description || t.description,
    amount: t.amount,
    type: t.type,
    accountId: t.accountId,
    accountName: t.user_account?.name ?? null,
    accountSubtype: t.user_account?.subtype ?? null,
    bankLogo: t.connectorImageUrl ?? t.user_account?.connector_image_url ?? null,
    bankColor: color,
    brand: t.brand ?? null,
    categoryId: t.categoryId,
    budgetId: t.budgetId,
    budgetName: t.budget?.name ?? null,
    budgetKey: t.budget?.key ?? null,
    tagIds: t.tagIds ?? [],
    ignored: Boolean(t.ignore),
    internalTransfer: Boolean(t.is_internal_transfer),
    cardLast4: t.card_last_digits ?? null,
    operationType: t.operation_type ?? null,
    installment: inst && cur ? { current: cur, total: inst } : null,
    referenceMonth: t.reference_month ? t.reference_month.slice(0, 7) : null,
    observations: t.observations ?? null,
    counterpart,
  };
}

export function mapHealth(saude: Saude, connections: Connection[]): ConnectionHealth[] {
  const logoByItem = new Map(connections.map((c) => [c.itemId, c.connectorImageUrl ?? null]));
  return saude.conexoes.map((c) => ({
    itemId: c.itemId,
    institution: c.institutionName ?? null,
    logo: logoByItem.get(c.itemId) ?? null,
    severity: c.severity ?? null,
    needsReconnect: Boolean(c.needsReconnect),
    lastUpdatedAt: c.lastUpdatedAt ?? null,
    advisories: (c.advisories ?? [])
      .filter((a) => a.title)
      .map((a) => ({ title: a.title!, summary: a.summary ?? null })),
    incidents: (c.institution?.incidents ?? [])
      .filter((i) => i.title)
      .map((i) => ({ title: i.title!, summary: i.summary ?? null, severity: i.severity ?? null })),
  }));
}

export function mapBudgets(o: Orcamentos): { budgets: Budget[]; spending: SpendPoint[] } {
  const budgets: Budget[] = o.orcamentos.resume.map((r) => ({
    id: r.id,
    key: r.key,
    kind: r.kind,
    name: r.name,
    goalPct: r.goal,
    planned: r.amountToSpent,
    spent: r.amountSpent,
    remaining: r.remaining,
    utilized: r.utilized,
    txCount: r.transactions.length,
  }));

  // Exact transactions that sum to `totals.totalSpent`: SPENDING budgets + uncategorized DEBITs.
  const spending: SpendPoint[] = [];
  for (const r of o.orcamentos.resume) {
    if (r.kind !== "SPENDING") continue;
    for (const tx of r.transactions) {
      spending.push({
        id: tx.id,
        date: tx.date,
        amount: tx.type === "DEBIT" ? Math.abs(tx.amount) : -Math.abs(tx.amount),
        categoryId: tx.categoryId,
        budgetId: tx.budgetId,
        description: tx.description,
      });
    }
  }
  for (const tx of o.orcamentos.uncategorizedTransactions) {
    if (tx.type !== "DEBIT") continue;
    spending.push({
      id: tx.id,
      date: tx.date,
      amount: Math.abs(tx.amount),
      categoryId: tx.categoryId,
      budgetId: null,
      description: tx.description,
    });
  }
  spending.sort((a, b) => a.date.localeCompare(b.date));
  return { budgets, spending };
}

export function mapTags(tags: Tag[]): TagItem[] {
  return tags
    .filter((t) => !t.status || t.status === "ACTIVE")
    .map((t) => ({ id: t.id, name: t.name, color: t.color || "#64748b" }));
}

export function mapBootstrap(args: {
  month: string;
  profile: Profile;
  capabilities: Capabilities;
  contas: ContasResponse;
  connections: Connection[];
  dashboard: Dashboard;
  orcamentos: Orcamentos;
  tags: Tag[];
  saude: Saude;
}): Bootstrap {
  const user = mapUser(args.profile);
  const accounts = mapAccounts(args.contas, args.connections);
  const { budgets, spending } = mapBudgets(args.orcamentos);
  const t = args.orcamentos.orcamentos.totals;
  const checking = accounts
    .filter((a) => a.type === "BANK" && !a.balanceUnknown)
    .reduce((acc, a) => acc + (a.balance ?? 0), 0);

  return {
    month: args.month,
    user,
    capabilities: args.capabilities,
    accounts,
    accountsSummary: {
      total: args.contas.resumo.totalAccounts.totalValue,
      checking,
      cardDebt: args.contas.resumo.creditCards.totalDebt ?? Math.abs(Math.min(0, args.contas.resumo.creditCards.totalValue)),
      cardCredit: args.contas.resumo.creditCards.totalCredit ?? 0,
    },
    budgets,
    totals: {
      spent: t.totalSpent,
      income: t.totalToSpend,
      invested: t.invested,
      uncategorized: t.uncategorized,
      result: t.result,
      remaining: t.remaining,
      utilized: t.utilized,
    },
    spending,
    byTag: {
      debits: args.dashboard.dashboard.transactionsByTags.debits,
      credits: args.dashboard.dashboard.transactionsByTags.credits,
    },
    tags: mapTags(args.tags),
    health: mapHealth(args.saude, args.connections),
    fetchedAt: new Date().toISOString(),
  };
}

export function mapWealth(nw: NetWorth, inv: Investments | null): Wealth {
  return {
    netWorth: nw.netWorth,
    assets: {
      total: nw.assets.total,
      accounts: nw.assets.accounts,
      investments: nw.assets.investments,
    },
    liabilities: {
      total: nw.liabilities.total,
      creditCards: nw.liabilities.creditCards,
      loans: nw.liabilities.loans,
      financings: nw.liabilities.financings,
      overdraft: nw.liabilities.overdraft,
    },
    dataAsOf: nw.dataAsOf?.newest ?? null,
    investments: inv
      ? {
          total: inv.total_balance,
          count: inv.positions_count,
          updatedAt: inv.updated_at ?? null,
          invested: inv.fixed_income?.invested ?? null,
          gain: inv.fixed_income?.gain ?? null,
          gainPct: inv.fixed_income?.gain_pct ?? null,
          byType: inv.by_type,
          byInstitution: inv.by_institution.map((b) => ({
            institution: b.institution,
            logo: b.image_url ?? null,
            balance: b.balance,
            share: b.share,
          })),
          positions: inv.positions.map((p) => ({
            id: p.id,
            institution: p.institution ?? null,
            type: p.type,
            subtype: p.subtype ?? null,
            name: p.name,
            balance: p.balance,
            invested: p.invested ?? null,
            gain: p.gain ?? null,
            dueDate: p.due_date ?? null,
            rate: p.rate ?? null,
            rateType: p.rate_type ?? null,
          })),
        }
      : null,
  };
}
