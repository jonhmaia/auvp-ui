import { memo, withSession } from "@/lib/api-handler";
import { mapBootstrap } from "@/lib/domain/mappers";
import { toMesParam, ym } from "@/lib/format";
import { getAccounts, getBudgets, getConnections, getDashboard, getHealth, getProfile, getTags } from "@/lib/mcp/tools";

export const GET = withSession(async (req, s) => {
  const url = new URL(req.url);
  const reqMonth = url.searchParams.get("month"); // YYYY-MM
  const month = reqMonth && /^\d{4}-\d{2}$/.test(reqMonth) ? reqMonth : ym(new Date());
  const mes = toMesParam(month);
  const refresh = url.searchParams.get("refresh") === "1";

  const fetcher = async () => {
    const [profile, contas, connections, dashboard, orcamentos, tagsRes, saude] = await Promise.all([
      getProfile(s.apiKey),
      getAccounts(s.apiKey),
      getConnections(s.apiKey).catch(() => []),
      getDashboard(s.apiKey, { mes }),
      getBudgets(s.apiKey, mes),
      getTags(s.apiKey),
      getHealth(s.apiKey).catch(() => ({ conexoes: [] })),
    ]);

    return mapBootstrap({
      month,
      profile,
      capabilities: s.capabilities ?? { write: false, tools: [], checkedAt: "" },
      contas,
      connections,
      dashboard,
      orcamentos,
      tags: tagsRes.tags,
      saude,
    });
  };

  if (refresh) return fetcher();
  return memo(`${s.userId}:bootstrap:${month}`, 25_000, fetcher);
});
