"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Building2, ChevronLeft, ChevronRight, Flame, SlidersHorizontal, TrendingUp } from "lucide-react";
import { useAppShell } from "@/components/app-shell";
import { BankLogo } from "@/components/bank-logo";
import { CardHead, DeltaPill, OpenLink, Segmented, StatCard } from "@/components/bento";
import { CreditCardTile } from "@/components/credit-card-tile";
import { MerchantAvatar } from "@/components/merchant-avatar";
import { Money } from "@/components/money";
import { MonthStackChart } from "@/components/month-stack-chart";
import { PaceChart } from "@/components/pace-chart";
import { SpendGauge } from "@/components/spend-gauge";
import type { Bootstrap } from "@/lib/domain/types";
import { addMonths, cn, fmtBRL0, fmtDateTime, fmtPct, monthRange } from "@/lib/format";
import { useBootstrap, useCashflow, useRecurrenceSource, useTransactions, useWealth } from "@/lib/hooks";
import { buildInsights, buildPaceSeries, type InsightCard } from "@/lib/insights";
import { resolveMerchant } from "@/lib/merchants/engine";
import { usePrefs } from "@/lib/prefs";
import { buildMonthCalendar, detectRecurrences } from "@/lib/recurrence/detect";

type TxTab = "" | "CREDIT" | "DEBIT";
const RESERVE_TARGET = 6;

/** Tile order on phones/tablets; from lg up the three columns take over. */
const at = {
  hero: "order-1 col-span-2 lg:order-none",
  income: "order-2 lg:order-none",
  spent: "order-3 lg:order-none",
  limit: "order-4 lg:order-none",
  invest: "order-5 lg:order-none",
  tx: "order-6 col-span-2 lg:order-none",
  card: "order-7 col-span-2 md:col-span-1 lg:order-none",
  gauge: "order-8 col-span-2 md:col-span-1 lg:order-none",
  chart: "order-9 col-span-2 lg:order-none",
  accounts: "order-10 col-span-2 lg:order-none",
};
const COLUMN = "contents lg:flex lg:min-w-0 lg:flex-col lg:gap-3";

export default function OverviewPage() {
  const { month } = useAppShell();
  const { prefs } = usePrefs();
  const boot = useBootstrap(month);
  const wealth = useWealth();
  const cashflow = useCashflow(12);
  const recSrc = useRecurrenceSource(month);

  const data = boot.data;

  const monthlyLimit = useMemo(() => {
    if (prefs.monthlyLimit && prefs.monthlyLimit > 0) return prefs.monthlyLimit;
    if (!data) return 5000;
    const base = data.user.monthlyIncome || data.totals.income || data.totals.spent;
    return Math.round(base * 0.7);
  }, [prefs.monthlyLimit, data]);

  const pace = useMemo(() => (data ? buildPaceSeries(data, monthlyLimit) : null), [data, monthlyLimit]);
  const insights = useMemo(() => (data ? buildInsights(data, monthlyLimit) : []), [data, monthlyLimit]);

  const upcoming = useMemo(() => {
    const items = recSrc.data?.items;
    if (!items) return [];
    const recs = detectRecurrences(items, prefs.dismissedRecurrences);
    // The source already covers this month, so "paid" is checked against all of it.
    return buildMonthCalendar(month, recs, items.filter((t) => t.date.startsWith(month))).filter((c) => !c.paid);
  }, [recSrc.data, prefs.dismissedRecurrences, month]);

  if (boot.isLoading && !data) return <OverviewSkeleton />;

  if (boot.error && !data) {
    return (
      <div className="card p-10 text-center space-y-4">
        <AlertTriangle className="h-8 w-8 text-warning mx-auto" />
        <h2 className="text-lg font-medium">Não foi possível carregar o painel</h2>
        <p className="text-sm text-muted">{(boot.error as Error).message}</p>
        <button type="button" onClick={() => boot.refetch()} className="btn-solid rounded-full px-5 py-2.5 text-sm font-medium">
          Tentar novamente
        </button>
      </div>
    );
  }
  if (!data || !pace) return null;

  const months = cashflow.data?.months ?? [];
  const prev = months.find((m) => m.month === addMonths(month, -1));
  const change = (now: number, before?: number) => (before && before > 0 ? ((now - before) / before) * 100 : null);

  const cards = data.accounts.filter((a) => a.subtype === "CREDIT_CARD" || a.type === "CREDIT");
  const banks = data.accounts.filter((a) => a.type === "BANK");
  const investments = wealth.data?.investments;
  const over = pace.deltaVsIdeal > 0;

  return (
    <div className="space-y-3">
      {/* ==================== MAIN BENTO ==================== */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.75fr)_minmax(0,1.4fr)]">
        <div className={COLUMN}>
          <StatCard
            className={at.income}
            label="Entradas"
            badge={<DeltaPill value={change(data.totals.income, prev?.income)} />}
            value={<Money value={data.totals.income} split />}
          />
          <StatCard
            className={at.spent}
            label="Gastos"
            badge={<DeltaPill value={change(data.totals.spent, prev?.expense)} />}
            value={<Money value={data.totals.spent} split />}
          />
          <section className={cn("card flex flex-1 flex-col gap-3 p-5", at.gauge)}>
            <CardHead title="Maiores gastos" href="/orcamentos" hrefLabel="Ver orçamentos" />
            <SpendGauge data={data} />
          </section>
          <AccountsTile className={at.accounts} banks={banks} health={data.health} />
        </div>

        <div className={COLUMN}>
          <BalanceHero className={at.hero} data={data} netWorth={wealth.data?.netWorth} />

          <div className="contents lg:grid lg:grid-cols-2 lg:gap-3">
            <LimitTile className={at.limit} spent={data.totals.spent} limit={monthlyLimit} />
            <StatCard
              className={at.invest}
              label="Investimentos"
              href="/patrimonio"
              value={<Money value={investments?.total ?? data.totals.invested} split />}
              hint={
                <>
                  <Money value={data.totals.invested} cents={false} /> aportados no mês
                </>
              }
            />
          </div>

          <MonthlyTile className={at.chart} months={months} loading={cashflow.isLoading} />
        </div>

        <div className={COLUMN}>
          <TransactionsTile className={at.tx} month={month} />
          <CreditCardTile className={at.card} cards={cards} />
        </div>
      </div>

      {/* ==================== SECOND ROW: PACE, TIP, UPCOMING ==================== */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-12">
        <section className="card p-5 md:col-span-2 lg:col-span-5">
          <CardHead title="Ritmo do mês">
            <span className={cn("rounded-full px-3 py-1.5 text-xs font-medium", over ? "bg-danger-soft text-danger" : "bg-success-soft text-success")}>
              <Money value={Math.abs(pace.deltaVsIdeal)} cents={false} /> {over ? "acima do ideal" : "abaixo do ideal"}
            </span>
          </CardHead>
          <PaceChart points={pace.points} limit={pace.limit} />
        </section>

        <TipTile className="lg:col-span-3" insights={insights} />

        <section className="card flex flex-col gap-3 p-5 lg:col-span-4">
          <CardHead title="Próximas contas" href="/recorrencias" hrefLabel="Abrir calendário" />
          {upcoming.length === 0 ? (
            <p className="flex flex-1 items-center text-sm text-muted">
              {recSrc.isLoading ? "Analisando histórico..." : "Nenhuma conta prevista até o fim do mês."}
            </p>
          ) : (
            <>
              <ul className="flex-1 space-y-3">
                {upcoming.slice(0, 3).map((b) => (
                  <li key={b.id} className="flex items-center gap-3">
                    <MerchantAvatar description={b.rawDescription} categoryId={b.categoryId} showBankBadge={false} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{b.name}</div>
                      <div className="text-xs text-muted">
                        Dia {b.day}
                        {b.installment ? ` · parcela ${b.installment.current} de ${b.installment.total}` : ""}
                      </div>
                    </div>
                    <Money value={b.amount} className="text-sm" />
                  </li>
                ))}
              </ul>
              <div className="flex items-center justify-between text-xs text-muted">
                <span>{upcoming.length === 1 ? "1 conta prevista" : `${upcoming.length} contas previstas`}</span>
                <Money value={upcoming.reduce((s, b) => s + b.amount, 0)} className="text-fg" />
              </div>
            </>
          )}
        </section>
      </div>

      {/* ==================== THIRD ROW: BUDGETS, RESERVE, SIMULATORS ==================== */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-12">
        <section className="card p-5 md:col-span-2 lg:col-span-5">
          <CardHead title="Orçamentos" href="/orcamentos" hrefLabel="Ver orçamentos" className="mb-4" />
          <ul className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
            {data.budgets.slice(0, 6).map((b) => {
              const exceeded = b.kind === "SPENDING" && b.utilized > 100;
              return (
                <li key={b.id} className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[13px]">
                    <span className="truncate">{b.name}</span>
                    <span className={cn("tabular-nums", exceeded ? "text-danger" : "text-muted")}>{fmtPct(Math.round(b.utilized))}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-surface-3">
                    <div
                      className={cn("h-full rounded-full", exceeded ? "bg-danger" : "bg-primary")}
                      style={{ width: `${Math.min(100, Math.max(0, b.utilized))}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <ReserveTile className="lg:col-span-3" invested={investments?.total ?? 0} monthlySpend={data.totals.spent || data.user.monthlyIncome || 0} />

        <div className="grid grid-cols-2 gap-3 lg:col-span-4">
          {[
            { href: "/simuladores/dividas", icon: Flame, title: "Abatedor de dívidas", body: "Quanto antes você quita pagando um extra" },
            { href: "/simuladores/investimentos", icon: TrendingUp, title: "Simulador de investimentos", body: "Projete CDI, IPCA+ e prefixado" },
          ].map((s) => (
            <Link key={s.href} href={s.href} className="card flex flex-col justify-between gap-6 p-5 transition-colors hover:bg-surface-2">
              <span className="icon-chip">
                <s.icon className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-[15px] font-medium leading-tight">{s.title}</h2>
                <p className="mt-1.5 text-xs leading-snug text-muted">{s.body}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

function OverviewSkeleton() {
  return (
    <div aria-label="Carregando" className="grid animate-pulse grid-cols-2 gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.75fr)_minmax(0,1.4fr)]">
      <div className={COLUMN}>
        <div className="card h-28" />
        <div className="card h-28" />
        <div className="card hidden h-80 lg:block" />
      </div>
      <div className={COLUMN}>
        <div className="card order-first col-span-2 h-56 bg-surface-3 lg:order-none" />
        <div className="card col-span-2 h-80" />
      </div>
      <div className={COLUMN}>
        <div className="card col-span-2 h-80" />
        <div className="card col-span-2 h-48" />
      </div>
    </div>
  );
}

function BalanceHero({ data, netWorth, className }: { data: Bootstrap; netWorth?: number; className?: string }) {
  const daily = useMemo(() => {
    const { days } = monthRange(data.month);
    const byDay = Array.from({ length: days }, () => 0);
    for (const s of data.spending) {
      if (!s.date.startsWith(data.month)) continue;
      const i = new Date(s.date).getDate() - 1;
      byDay[i] = (byDay[i] ?? 0) + Math.max(0, s.amount);
    }
    return byDay;
  }, [data]);
  const max = Math.max(...daily, 1);

  return (
    <section className={cn("hero-surface flex min-h-52 flex-col justify-between gap-4 p-5 sm:p-6", className)}>
      <div className="flex items-center justify-between">
        <h2 className="text-[17px] font-medium">Saldo em contas</h2>
        <OpenLink href="/contas" label="Ver contas" />
      </div>
      <Money value={data.accountsSummary.checking} split className="text-[42px] leading-none tracking-tight sm:text-[56px]" />
      <div className="flex items-end justify-between gap-4">
        <div className="flex flex-wrap gap-2 text-xs font-medium">
          <span className="whitespace-nowrap rounded-full bg-white/75 px-3 py-1.5">
            <Money value={data.totals.result} signed cents={false} /> no mês
          </span>
          {netWorth != null && (
            <span className="whitespace-nowrap rounded-full bg-white/75 px-3 py-1.5">
              Patrimônio <Money value={netWorth} cents={false} />
            </span>
          )}
        </div>
        <figure className="hidden shrink-0 sm:block">
          <div className="flex h-14 items-end gap-[3px]" role="img" aria-label="Gastos de cada dia do mês">
            {daily.map((v, i) => (
              <span
                key={i}
                title={`Dia ${i + 1}`}
                className="w-1 rounded-t-[2px] bg-[var(--hero-ink)] opacity-75"
                // Square root keeps ordinary days visible next to one very large payment.
                style={{ height: `${Math.max(4, Math.sqrt(v / max) * 100)}%` }}
              />
            ))}
          </div>
          <figcaption className="mt-1 text-right text-[11px] opacity-65">gastos por dia</figcaption>
        </figure>
      </div>
    </section>
  );
}

function LimitTile({ spent, limit, className }: { spent: number; limit: number; className?: string }) {
  const { update } = usePrefs();
  const [draft, setDraft] = useState<string | null>(null);
  const pct = Math.min(100, (spent / limit) * 100);
  const exceeded = spent > limit;

  function save(e: React.FormEvent) {
    e.preventDefault();
    const v = Number((draft ?? "").replace(/\./g, "").replace(",", "."));
    if (Number.isFinite(v) && v > 0) update({ monthlyLimit: v });
    setDraft(null);
  }

  return (
    <section className={cn("card relative flex min-w-0 flex-col justify-between gap-3 overflow-hidden p-4 sm:p-5", className)}>
      {/* The tile itself is the progress bar. */}
      <div aria-hidden="true" className={cn("absolute inset-y-0 left-0", exceeded ? "bg-danger-soft" : "bg-surface-3")} style={{ width: `${pct}%` }} />
      <div className="relative flex items-center justify-between gap-2">
        <h2 className="truncate text-sm font-medium">Limite do mês</h2>
        <button
          type="button"
          onClick={() => setDraft(draft == null ? String(limit) : null)}
          className="icon-chip"
          aria-label="Ajustar limite mensal"
          title="Ajustar limite mensal"
        >
          <SlidersHorizontal className="h-4 w-4" />
        </button>
      </div>
      {draft != null ? (
        <form onSubmit={save} className="relative flex items-center gap-2">
          <input
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            inputMode="decimal"
            aria-label="Limite mensal em reais"
            className="field w-full min-w-0 px-3 py-2 text-sm tabular-nums"
          />
          <button type="submit" className="btn-solid shrink-0 rounded-full px-3.5 py-2 text-xs font-medium">
            Salvar
          </button>
        </form>
      ) : (
        <div className="relative">
          <Money value={spent} split className="text-xl leading-tight tracking-tight sm:text-[26px]" />
          <div className="mt-1 text-xs text-muted">
            {fmtPct(Math.round((spent / limit) * 100))} de <Money value={limit} cents={false} />
          </div>
        </div>
      )}
    </section>
  );
}

function MonthlyTile({ months, loading, className }: { months: Parameters<typeof MonthStackChart>[0]["months"]; loading: boolean; className?: string }) {
  const [span, setSpan] = useState<6 | 12>(6);
  return (
    <section className={cn("card flex flex-1 flex-col gap-3 p-5", className)}>
      <CardHead title="Mês a mês" href="/fluxo" hrefLabel="Ver fluxo de caixa">
        <Segmented
          label="Período"
          options={[
            { id: 6, label: "6 meses" },
            { id: 12, label: "12" },
          ]}
          value={span}
          onChange={setSpan}
        />
      </CardHead>
      {months.length === 0 ? (
        <p className="flex min-h-[210px] flex-1 items-center justify-center text-sm text-muted">
          {loading ? "Carregando..." : "Sem histórico de meses."}
        </p>
      ) : (
        <MonthStackChart months={months.slice(-span)} />
      )}
    </section>
  );
}

function TransactionsTile({ month, className }: { month: string; className?: string }) {
  const [tab, setTab] = useState<TxTab>("");
  const range = monthRange(month);
  const query = useTransactions({ from: range.from, to: range.to, type: tab, limit: 8, page: 1 });
  const items = (query.data?.items ?? []).slice(0, 7);

  return (
    <section className={cn("card flex flex-1 flex-col gap-4 p-5", className)}>
      <CardHead title="Transações" href="/transacoes" hrefLabel="Ver extrato completo" />
      <Segmented<TxTab>
        label="Tipo de transação"
        className="self-start"
        options={[
          { id: "", label: "Todas" },
          { id: "CREDIT", label: "Entradas" },
          { id: "DEBIT", label: "Gastos" },
        ]}
        value={tab}
        onChange={setTab}
      />
      <ul className="flex flex-1 flex-col gap-4">
        {items.map((tx) => {
          const m = resolveMerchant({
            description: tx.description,
            categoryId: tx.categoryId,
            operationType: tx.operationType,
            counterpart: tx.counterpart,
          });
          return (
            <li key={tx.id} className="flex items-center gap-3">
              <MerchantAvatar
                description={tx.description}
                categoryId={tx.categoryId}
                operationType={tx.operationType}
                counterpart={tx.counterpart}
                bankLogo={tx.bankLogo}
              />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium">{m.cleanName}</div>
                <div className="truncate text-xs text-muted">
                  {fmtDateTime(tx.date)}
                  {tx.installment ? ` · ${tx.installment.current}/${tx.installment.total}` : ""}
                </div>
              </div>
              <Money value={tx.amount} signed className={cn("shrink-0 text-sm", tx.type === "CREDIT" && "text-success")} />
            </li>
          );
        })}
        {items.length === 0 && (
          <li className="flex flex-1 items-center justify-center py-10 text-sm text-muted">
            {query.isLoading ? "Carregando..." : "Nenhuma transação neste mês."}
          </li>
        )}
      </ul>
    </section>
  );
}

function AccountsTile({ banks, health, className }: { banks: Bootstrap["accounts"]; health: Bootstrap["health"]; className?: string }) {
  const broken = health.filter((h) => h.needsReconnect).length;
  return (
    <section className={cn("card flex flex-col gap-3 p-5", className)}>
      <CardHead title="Contas conectadas" />
      <div className="flex items-center gap-2">
        {banks.slice(0, 3).map((b) => (
          <BankLogo key={b.id} src={b.bankLogo} name={b.bankName || b.name} color={b.bankColor} size="lg" />
        ))}
        <Link href="/contas" aria-label="Ver todas as contas" title="Ver todas as contas" className="flex h-11 w-11 items-center justify-center rounded-2xl bg-surface-2 text-sm transition-colors hover:bg-surface-3">
          {banks.length > 3 ? `+${banks.length - 3}` : <Building2 className="h-4 w-4" />}
        </Link>
      </div>
      {broken > 0 && (
        <p className="text-xs text-warning">{broken === 1 ? "1 conexão precisa" : `${broken} conexões precisam`} ser refeita no app AUVP.</p>
      )}
    </section>
  );
}

function TipTile({ insights, className }: { insights: InsightCard[]; className?: string }) {
  const [idx, setIdx] = useState(0);
  const tip = insights[idx % Math.max(1, insights.length)];
  if (!tip) return null;
  const step = (d: number) => setIdx((i) => (i + d + insights.length) % insights.length);
  return (
    <section className={cn("deep-surface flex min-h-56 flex-col justify-between gap-5 p-5", className)}>
      <div className="flex items-start justify-between gap-3">
        <h2 className="pt-1.5 text-[17px] font-medium leading-tight">{tip.title}</h2>
        <OpenLink href={tip.href} label="Abrir detalhes" />
      </div>
      <div className="space-y-4">
        <p className="text-sm leading-relaxed text-white/85">{tip.body}</p>
        {insights.length > 1 && (
          <div className="flex items-center justify-between">
            <span className="text-xs tabular-nums text-white/70">
              {(idx % insights.length) + 1} de {insights.length}
            </span>
            <div className="flex gap-1.5">
              <button type="button" onClick={() => step(-1)} className="icon-chip" aria-label="Dica anterior">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => step(1)} className="icon-chip" aria-label="Próxima dica">
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function ReserveTile({ invested, monthlySpend, className }: { invested: number; monthlySpend: number; className?: string }) {
  const { prefs } = usePrefs();
  const months = invested > 0 && monthlySpend > 0 ? Math.round((invested / monthlySpend) * 10) / 10 : 0;
  return (
    <section className={cn("card flex flex-col justify-between gap-5 p-5", className)}>
      <CardHead title="Reserva de emergência" href="/simuladores/investimentos" hrefLabel="Simular reserva" />
      <div>
        <div className="text-[34px] leading-none tracking-tight">
          {months.toLocaleString("pt-BR")} <span className="text-base text-muted">{months === 1 ? "mês" : "meses"}</span>
        </div>
        <div className="mt-4 flex gap-1" role="img" aria-label={`${months.toLocaleString("pt-BR")} de ${RESERVE_TARGET} meses`}>
          {Array.from({ length: RESERVE_TARGET }, (_, i) => (
            <span key={i} className="h-2 flex-1 overflow-hidden rounded-full bg-surface-3">
              <span className="block h-full rounded-full bg-primary" style={{ width: `${Math.min(1, Math.max(0, months - i)) * 100}%` }} />
            </span>
          ))}
        </div>
        <p className="mt-2.5 text-xs text-muted">
          Ideal: {RESERVE_TARGET} meses{prefs.hideValues ? "" : `, ou ${fmtBRL0(monthlySpend * RESERVE_TARGET)}`}
        </p>
      </div>
    </section>
  );
}
