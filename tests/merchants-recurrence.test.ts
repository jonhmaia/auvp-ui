import { describe, expect, it } from "vitest";
import type { Tx } from "@/lib/domain/types";
import { cleanDescription, resolveMerchant } from "@/lib/merchants/engine";
import { buildMonthCalendar, detectRecurrences } from "@/lib/recurrence/detect";

function makeTx(partial: Partial<Tx> & { id: number; date: string; description: string; amount: number }): Tx {
  return {
    type: partial.amount < 0 ? "DEBIT" : "CREDIT",
    accountId: 1,
    accountName: "croma-platinum",
    accountSubtype: "CREDIT_CARD",
    bankLogo: "https://cdn.pluggy.ai/assets/connector-icons/212.svg",
    bankColor: "#8a0fbe",
    brand: "MASTERCARD",
    categoryId: 74,
    budgetId: null,
    budgetName: null,
    budgetKey: null,
    tagIds: [],
    ignored: false,
    internalTransfer: false,
    cardLast4: "0000",
    operationType: "PAGAMENTO",
    installment: null,
    referenceMonth: partial.date.slice(0, 7),
    observations: null,
    counterpart: null,
    ...partial,
  };
}

describe("merchant engine", () => {
  it("recognizes known brands and provides icons/suggestions", () => {
    const nf = resolveMerchant({ description: "NETFLIX.COM", categoryId: null });
    expect(nf.id).toBe("netflix");
    expect(nf.icon).toBeDefined();
    expect(nf.suggestedCategoryId).toBe(76);
    expect(nf.suggestedBudgetKey).toBe("CUSTOS_FIXOS");

    const ml = resolveMerchant({ description: "Mercado*Mercadolivre", categoryId: 72 });
    expect(ml.id).toBe("mercadolivre");
    expect(ml.cleanName).toBe("Mercado Livre");
    expect(ml.faviconUrl).toContain("mercadolivre.com.br");
  });

  it("cleans acquirer prefixes and detects PIX counterparts", () => {
    expect(cleanDescription("EBN *HOSTINGER 9a8b7c")).toBe("Hostinger");
    const pix = resolveMerchant({
      description: "Pix de Maria Silva",
      operationType: "PIX",
      counterpart: "Maria Silva",
    });
    expect(pix.isPix).toBe(true);
    expect(pix.personName).toBe("Maria Silva");
  });
});

describe("recurrence detection and calendar projection", () => {
  it("detects monthly subscriptions and active installments and projects them into a month", () => {
    const history: Tx[] = [
      makeTx({ id: 1, date: "2026-10-15T12:00:00Z", description: "Netflix", amount: -55.9 }),
      makeTx({ id: 2, date: "2026-11-15T12:00:00Z", description: "Netflix", amount: -55.9 }),
      makeTx({ id: 3, date: "2026-12-15T12:00:00Z", description: "Netflix", amount: -55.9 }),
      makeTx({
        id: 4,
        date: "2026-12-20T12:00:00Z",
        description: "DECATHLON",
        amount: -120,
        installment: { current: 2, total: 4 },
      }),
      // Investment should be skipped
      makeTx({ id: 5, date: "2026-10-10T12:00:00Z", description: "Aplicação RDB", amount: -500, categoryId: 15 }),
      makeTx({ id: 6, date: "2026-11-10T12:00:00Z", description: "Aplicação RDB", amount: -500, categoryId: 15 }),
      makeTx({ id: 7, date: "2026-12-10T12:00:00Z", description: "Aplicação RDB", amount: -500, categoryId: 15 }),
    ];

    const recs = detectRecurrences(history);
    expect(recs.map((r) => r.name).sort()).toEqual(["Decathlon", "Netflix"]);

    const dec = buildMonthCalendar("2026-12", recs, history.filter((t) => t.date.startsWith("2026-12")));
    expect(dec.every((o) => o.paid)).toBe(true);

    const jan = buildMonthCalendar("2027-01", recs, []);
    expect(jan).toHaveLength(2);
    expect(jan.every((o) => !o.paid)).toBe(true);
    const decathlonJan = jan.find((o) => o.name === "Decathlon");
    expect(decathlonJan?.installment).toEqual({ current: 3, total: 4 });
  });
});
