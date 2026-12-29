import { z } from "zod";

/**
 * Schemas derived from REAL responses of the AUVP MCP (probed 2026-12-28).
 * `.passthrough()` everywhere so new fields never break the app.
 */

const num = z.coerce.number();
const nullableStr = z.string().nullable().optional();

export const ProfileSchema = z
  .object({
    id: z.number(),
    name: z.string(),
    email: z.string().optional(),
    monthly_income: z.union([z.string(), z.number()]).nullable().optional(),
    financial_goals: nullableStr,
    month_start_day: z.number().nullable().optional(),
    current_reference_month: nullableStr,
    connected_accounts_count: z.number().optional(),
  })
  .passthrough();
export type Profile = z.infer<typeof ProfileSchema>;

export const ContaSchema = z
  .object({
    id: z.number(),
    idExterno: z.string().nullable(),
    nome: z.string(),
    tipo: z.string(),
    subtipo: z.string().nullable(),
    saldo: z.number().nullable(),
    saldoNaoInformado: z.boolean().optional(),
    dividaDoCartao: z.number().nullable().optional(),
    moeda: z.string().optional(),
    numero: z.string().nullable().optional(),
    status: z.string().optional(),
    marca: z.string().nullable().optional(),
  })
  .passthrough();

export const ContasResponseSchema = z
  .object({
    resumo: z
      .object({
        totalAccounts: z.object({ totalQuantity: z.number(), totalValue: z.number() }).passthrough(),
        creditCards: z
          .object({ totalQuantity: z.number(), totalValue: z.number(), totalDebt: z.number().optional(), totalCredit: z.number().optional() })
          .passthrough(),
      })
      .passthrough(),
    contas: z.array(ContaSchema),
  })
  .passthrough();
export type ContasResponse = z.infer<typeof ContasResponseSchema>;

export const ConnectionSchema = z
  .object({
    itemId: z.string(),
    isManual: z.boolean().optional(),
    bankName: z.string().nullable(),
    connectorImageUrl: z.string().nullable().optional(),
    connectorPrimaryColor: z.string().nullable().optional(),
    accounts: z.array(z.object({ id: z.number(), name: z.string(), number: nullableStr, type: z.string(), subtype: nullableStr }).passthrough()),
  })
  .passthrough();
export const ConnectionsSchema = z.array(ConnectionSchema);
export type Connection = z.infer<typeof ConnectionSchema>;

const BudgetTxSchema = z
  .object({
    id: z.number(),
    description: z.string(),
    amount: z.number(),
    date: z.string(),
    referenceMonth: z.string().nullable().optional(),
    budgetId: z.number().nullable(),
    categoryId: z.number().nullable(),
    type: z.enum(["CREDIT", "DEBIT"]),
    status: z.string().nullable().optional(),
  })
  .passthrough();
export type BudgetTx = z.infer<typeof BudgetTxSchema>;

export const OrcamentosSchema = z
  .object({
    mes: z.string().optional(),
    orcamentos: z
      .object({
        totals: z
          .object({
            totalSpent: z.number(),
            totalToSpend: z.number(),
            utilized: z.number(),
            uncategorized: z.number(),
            invested: z.number(),
            remaining: z.number(),
            result: z.number(),
          })
          .passthrough(),
        resume: z.array(
          z
            .object({
              id: z.number(),
              key: z.string(),
              kind: z.string(),
              name: z.string(),
              goal: z.number(),
              amountToSpent: z.number(),
              amountSpent: z.number(),
              remaining: z.number(),
              utilized: z.number(),
              transactions: z.array(BudgetTxSchema),
            })
            .passthrough(),
        ),
        uncategorizedTransactions: z.array(BudgetTxSchema),
      })
      .passthrough(),
  })
  .passthrough();
export type Orcamentos = z.infer<typeof OrcamentosSchema>;

export const DashboardSchema = z
  .object({
    dashboard: z
      .object({
        mainChart: z.object({ patrimonyData: z.object({ valuation: z.number() }).passthrough() }).passthrough(),
        incomeChart: z.array(z.object({ title: z.string(), valuation: z.number() }).passthrough()),
        expenseChart: z.array(z.object({ title: z.string(), valuation: z.number() }).passthrough()),
        budgets: z.array(z.object({ name: z.string(), utilized: z.number() }).passthrough()),
        transactionsByTags: z
          .object({
            credits: z.array(z.object({ name: z.string(), color: z.string(), value: z.number() })),
            debits: z.array(z.object({ name: z.string(), color: z.string(), value: z.number() })),
          })
          .passthrough(),
        passiveIncome: z.number().optional(),
      })
      .passthrough(),
    fluxoDeCaixa: z
      .object({
        income: z.number(),
        expense: z.number(),
        months: z.array(
          z.object({ reference_month: z.string(), income: z.number(), expense: z.number(), contributions: z.number().optional() }).passthrough(),
        ),
      })
      .passthrough()
      .optional(),
  })
  .passthrough();
export type Dashboard = z.infer<typeof DashboardSchema>;

export const CategoriasSchema = z.object({
  categories: z.array(z.object({ category_id: z.number(), description: z.string(), type: z.string().optional() }).passthrough()),
});

export const TagSchema = z.object({ id: z.number(), name: z.string(), color: z.string().nullable(), status: z.string().optional() }).passthrough();
export const TagsSchema = z.object({ tags: z.array(TagSchema) });
export type Tag = z.infer<typeof TagSchema>;

export const SaudeSchema = z
  .object({
    conexoes: z.array(
      z
        .object({
          itemId: z.string(),
          pluggyStatus: z.string().nullable().optional(),
          executionStatus: z.string().nullable().optional(),
          lastUpdatedAt: z.string().nullable().optional(),
          severity: z.string().nullable().optional(),
          needsReconnect: z.boolean().optional(),
          institutionName: z.string().nullable().optional(),
          advisories: z
            .array(z.object({ title: z.string().nullable().optional(), summary: z.string().nullable().optional(), kind: z.string().nullable().optional() }).passthrough())
            .optional(),
          institution: z
            .object({
              status: z.string().nullable().optional(),
              incidents: z.array(z.object({ title: z.string().nullable().optional(), summary: z.string().nullable().optional(), severity: z.string().nullable().optional() }).passthrough()).optional(),
            })
            .passthrough()
            .nullable()
            .optional(),
        })
        .passthrough(),
    ),
  })
  .passthrough();
export type Saude = z.infer<typeof SaudeSchema>;

export const RestTransactionSchema = z
  .object({
    id: z.number(),
    amount: z.number(),
    type: z.enum(["CREDIT", "DEBIT"]),
    date: z.string(),
    description: z.string(),
    display_description: z.string().nullable().optional(),
    budgetId: z.number().nullable(),
    budget: z.object({ id: z.number(), name: z.string(), key: z.string() }).nullable().optional(),
    categoryId: z.number().nullable(),
    accountId: z.number().nullable(),
    user_account: z
      .object({
        name: z.string().nullable().optional(),
        subtype: z.string().nullable().optional(),
        connector_image_url: z.string().nullable().optional(),
      })
      .passthrough()
      .nullable()
      .optional(),
    connectorImageUrl: z.string().nullable().optional(),
    connectorPrimaryColor: z.string().nullable().optional(),
    brand: z.string().nullable().optional(),
    reference_month: z.string().nullable().optional(),
    tagIds: z.array(z.number()).optional(),
    ignore: z.boolean().optional(),
    is_internal_transfer: z.boolean().optional(),
    is_recurrent: z.boolean().optional(),
    observations: z.string().nullable().optional(),
    transaction_credit_data: z
      .object({ installments: z.number().nullable().optional(), current_installment: z.number().nullable().optional() })
      .passthrough()
      .nullable()
      .optional(),
    card_last_digits: z.string().nullable().optional(),
    operation_type: z.string().nullable().optional(),
    payment_data: z
      .object({
        payer: z.object({ name: z.string().nullable().optional() }).passthrough().nullable().optional(),
        receiver: z.object({ name: z.string().nullable().optional() }).passthrough().nullable().optional(),
      })
      .passthrough()
      .nullable()
      .optional(),
  })
  .passthrough();
export type RestTransaction = z.infer<typeof RestTransactionSchema>;

export const RestTransactionsPageSchema = z
  .object({
    totals: z.object({ totalCredits: z.number(), totalDebits: z.number() }).passthrough().optional(),
    filtered: z.object({ filteredCredits: z.number(), filteredDebits: z.number() }).passthrough().optional(),
    pagination: z.object({ page: z.number(), limit: z.number(), totalCount: z.number(), totalPages: z.number() }),
    transactions: z.array(RestTransactionSchema),
  })
  .passthrough();

export const FaturaSchema = z
  .object({
    id: z.string(),
    due_date: z.string().nullable(),
    total_amount: num,
    minimum_payment_amount: num.nullable().optional(),
    status: z.string().nullable().optional(),
    paid_amount: num.nullable().optional(),
    close_date: z.string().nullable().optional(),
  })
  .passthrough();
export const FaturasSchema = z.object({ contaExternaId: z.string(), faturas: z.array(FaturaSchema) }).passthrough();
export type Fatura = z.infer<typeof FaturaSchema>;

export const BillEstimateSchema = z
  .object({
    billMonth: z.string().nullable().optional(),
    totalPurchases: z.number(),
    totalAnticipated: z.number(),
    projectedTotal: z.number(),
    transactions: z
      .array(
        z
          .object({
            user_account: z
              .object({
                credit_account_data: z
                  .object({ available_limit: num.nullable().optional(), total_limit: num.nullable().optional(), level: nullableStr, brand: nullableStr, due_day: z.number().nullable().optional(), closing_day: z.number().nullable().optional() })
                  .passthrough()
                  .nullable()
                  .optional(),
              })
              .passthrough()
              .nullable()
              .optional(),
          })
          .passthrough(),
      )
      .optional(),
  })
  .passthrough();
export type BillEstimate = z.infer<typeof BillEstimateSchema>;

export const InvestmentsSchema = z
  .object({
    total_balance: z.number(),
    positions_count: z.number(),
    updated_at: z.string().nullable().optional(),
    by_type: z.array(z.object({ type: z.string(), balance: z.number(), share: z.number() }).passthrough()),
    by_institution: z.array(z.object({ institution: z.string(), image_url: z.string().nullable().optional(), balance: z.number(), share: z.number() }).passthrough()),
    fixed_income: z.object({ balance: z.number(), invested: z.number(), gain: z.number(), gain_pct: z.number() }).passthrough().nullable().optional(),
    positions: z.array(
      z
        .object({
          id: z.string(),
          institution: z.string().nullable().optional(),
          type: z.string(),
          subtype: z.string().nullable().optional(),
          name: z.string(),
          balance: z.number(),
          invested: z.number().nullable().optional(),
          gain: z.number().nullable().optional(),
          due_date: z.string().nullable().optional(),
          rate: z.number().nullable().optional(),
          rate_type: z.string().nullable().optional(),
        })
        .passthrough(),
    ),
  })
  .passthrough();
export type Investments = z.infer<typeof InvestmentsSchema>;

export const NetWorthSchema = z
  .object({
    netWorth: z.number(),
    assets: z.object({ total: z.number(), accounts: z.number(), investments: z.number() }).passthrough(),
    liabilities: z.object({ total: z.number(), creditCards: z.number(), loans: z.number(), financings: z.number(), overdraft: z.number() }).passthrough(),
    dataAsOf: z.object({ newest: z.string().nullable() }).passthrough().optional(),
  })
  .passthrough();
export type NetWorth = z.infer<typeof NetWorthSchema>;

/** Parses leniently: validates in dev/tests, but never crashes production on drift. */
export function lenient<T extends z.ZodTypeAny>(schema: T, data: unknown, label: string): z.infer<T> {
  const r = schema.safeParse(data);
  if (!r.success) {
    console.warn(`[schema drift] ${label}:`, r.error.issues.slice(0, 3));
    return data as z.infer<T>;
  }
  return r.data;
}
