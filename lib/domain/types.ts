/** Domain models shared by server (mappers) and client (UI). */

export type TxType = "CREDIT" | "DEBIT";

export interface Tx {
  id: number;
  date: string; // ISO
  description: string;
  amount: number; // signed: CREDIT > 0, DEBIT < 0
  type: TxType;
  accountId: number | null;
  accountName: string | null;
  accountSubtype: string | null;
  bankLogo: string | null;
  bankColor: string | null;
  brand: string | null;
  categoryId: number | null;
  budgetId: number | null;
  budgetName: string | null;
  budgetKey: string | null;
  tagIds: number[];
  ignored: boolean;
  internalTransfer: boolean;
  cardLast4: string | null;
  operationType: string | null;
  installment: { current: number; total: number } | null;
  referenceMonth: string | null; // YYYY-MM
  observations: string | null;
  counterpart: string | null; // payer / receiver name
}

export interface Account {
  id: number;
  externalId: string | null;
  name: string;
  type: string; // BANK | CREDIT
  subtype: string | null; // CHECKING_ACCOUNT | SAVINGS_ACCOUNT | CREDIT_CARD
  balance: number | null;
  balanceUnknown: boolean;
  cardDebt: number | null;
  number: string | null;
  brand: string | null;
  bankName: string | null;
  bankLogo: string | null;
  bankColor: string | null;
  itemId: string | null;
}

export interface TagItem {
  id: number;
  name: string;
  color: string;
}

export interface Budget {
  id: number;
  key: string;
  kind: "SPENDING" | "SAVINGS" | string;
  name: string;
  goalPct: number;
  planned: number;
  spent: number;
  remaining: number;
  utilized: number;
  txCount: number;
}

export interface ConnectionHealth {
  itemId: string;
  institution: string | null;
  logo: string | null;
  severity: string | null; // ok | warning | error
  needsReconnect: boolean;
  lastUpdatedAt: string | null;
  advisories: { title: string; summary: string | null }[];
  incidents: { title: string; summary: string | null; severity: string | null }[];
}

export interface SpendPoint {
  id: number;
  date: string; // ISO
  amount: number; // positive = spent, negative = refund
  categoryId: number | null;
  budgetId: number | null;
  description: string;
}

export interface UserInfo {
  id: number;
  name: string;
  email: string | null;
  monthlyIncome: number | null;
  financialGoals: string | null;
  monthStartDay: number;
  currentReferenceMonth: string; // YYYY-MM
}

export interface Capabilities {
  write: boolean;
  tools: string[];
  checkedAt: string;
}

export interface Bootstrap {
  month: string; // YYYY-MM
  user: UserInfo;
  capabilities: Capabilities;
  accounts: Account[];
  accountsSummary: { total: number; checking: number; cardDebt: number; cardCredit: number };
  budgets: Budget[];
  totals: {
    spent: number;
    income: number;
    invested: number;
    uncategorized: number;
    result: number;
    remaining: number;
    utilized: number;
  };
  spending: SpendPoint[];
  byTag: { debits: { name: string; color: string; value: number }[]; credits: { name: string; color: string; value: number }[] };
  tags: TagItem[];
  health: ConnectionHealth[];
  fetchedAt: string;
}

export interface TxPage {
  items: Tx[];
  page: number;
  totalPages: number;
  totalCount: number;
  credits: number | null;
  debits: number | null;
}

export interface CashflowMonth {
  month: string; // YYYY-MM
  income: number;
  expense: number;
  contributions: number;
}

export interface CardBills {
  account: Account;
  limitTotal: number | null;
  limitAvailable: number | null;
  level: string | null;
  estimate: { projectedTotal: number; totalPurchases: number; totalAnticipated: number; billMonth: string | null } | null;
  bills: { id: string; dueDate: string | null; total: number; minimum: number | null; status: string | null; paid: number | null }[];
}

export interface Wealth {
  netWorth: number;
  assets: { total: number; accounts: number; investments: number };
  liabilities: { total: number; creditCards: number; loans: number; financings: number; overdraft: number };
  dataAsOf: string | null;
  investments: {
    total: number;
    count: number;
    updatedAt: string | null;
    invested: number | null;
    gain: number | null;
    gainPct: number | null;
    byType: { type: string; balance: number; share: number }[];
    byInstitution: { institution: string; logo: string | null; balance: number; share: number }[];
    positions: {
      id: string;
      institution: string | null;
      type: string;
      subtype: string | null;
      name: string;
      balance: number;
      invested: number | null;
      gain: number | null;
      dueDate: string | null;
      rate: number | null;
      rateType: string | null;
    }[];
  } | null;
}

export interface Category {
  id: number;
  name: string;
}
