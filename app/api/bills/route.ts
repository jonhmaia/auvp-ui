import { memo, withSession } from "@/lib/api-handler";
import { mapAccounts } from "@/lib/domain/mappers";
import type { CardBills } from "@/lib/domain/types";
import { getAccounts, getBillEstimate, getBills, getConnections } from "@/lib/mcp/tools";

export const GET = withSession(async (_req, s): Promise<{ cards: CardBills[] }> => {
  return memo(`${s.userId}:bills`, 45_000, async () => {
    const [contas, connections] = await Promise.all([
      getAccounts(s.apiKey),
      getConnections(s.apiKey).catch(() => []),
    ]);
    const accounts = mapAccounts(contas, connections);
    const creditCards = accounts.filter((a) => a.subtype === "CREDIT_CARD" || a.type === "CREDIT");

    const cards: CardBills[] = await Promise.all(
      creditCards.map(async (account) => {
        const [billsRes, estRes] = await Promise.all([
          account.externalId ? getBills(s.apiKey, account.externalId).catch(() => null) : Promise.resolve(null),
          getBillEstimate(s.apiKey, account.id).catch(() => null),
        ]);
        const creditData = estRes?.transactions?.[0]?.user_account?.credit_account_data;
        return {
          account,
          limitTotal: creditData?.total_limit ?? null,
          limitAvailable: creditData?.available_limit ?? null,
          level: creditData?.level ?? null,
          estimate: estRes
            ? {
                projectedTotal: estRes.projectedTotal,
                totalPurchases: estRes.totalPurchases,
                totalAnticipated: estRes.totalAnticipated,
                billMonth: estRes.billMonth ? estRes.billMonth.slice(0, 7) : null,
              }
            : null,
          bills: (billsRes?.faturas ?? []).map((f) => ({
            id: f.id,
            dueDate: f.due_date,
            total: f.total_amount,
            minimum: f.minimum_payment_amount ?? null,
            status: f.status ?? null,
            paid: f.paid_amount ?? null,
          })),
        };
      }),
    );

    return { cards };
  });
});
