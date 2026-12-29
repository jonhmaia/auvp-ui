import { memo, withSession } from "@/lib/api-handler";
import { mapWealth } from "@/lib/domain/mappers";
import type { Wealth } from "@/lib/domain/types";
import { getInvestments, getNetWorth } from "@/lib/mcp/tools";

export const GET = withSession(async (_req, s): Promise<Wealth> => {
  return memo(`${s.userId}:wealth`, 45_000, async () => {
    const [nw, inv] = await Promise.all([
      getNetWorth(s.apiKey),
      getInvestments(s.apiKey).catch(() => null),
    ]);
    return mapWealth(nw, inv);
  });
});
