import {
  AlertOctagon,
  ArrowUpRight,
  BadgeIndianRupee,
  BarChart3,
  Gamepad2,
  Landmark,
  LineChart,
  Loader2,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Table2,
  TrendingUp,
  Trophy,
  Users,
  Vault,
  WalletCards
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, useSearchParams } from 'react-router-dom';

import Panel from '@/features/admin/components/Panel';
import { ErrorState } from '@/features/admin/components/States';
import { selectAdmin } from '@/features/auth/authSlice';
import { SITE } from '@/shared/config/site.config';

import {
  useGetDashboardFlowsQuery,
  useGetDashboardPaymentsQuery,
  useGetDashboardSummaryQuery,
  useGetDashboardTournamentsQuery
} from '../api/dashboardApi';
import {
  AlertsList,
  BarList,
  Check,
  HealthBadge,
  KpiSkeleton,
  KpiTile,
  Meter,
  PanelLoading,
  Ring,
  Row,
  Segmented,
  Stat,
  SubHead
} from '../components/DashboardParts';
import TimeChart from '../components/TimeChart';
import {
  count,
  MATCH_STATUS_LABEL,
  money,
  moneyShort,
  PAYMENT_STATUS_LABEL,
  percent,
  periodLabel,
  RANGES,
  rangeFor,
  rangeLabel,
  stamp
} from '../utils/dashboard.util';

const GAME_LABEL = { bgmi: 'BGMI', free_fire: 'Free Fire' };

/** Panel body that scrolls inside its box instead of growing the page. */
const SCROLL_BODY = 'thin-scroll p-4 lg:overflow-y-auto';
/** Grid cell: fixed box on desktop, capped scrolling box on small screens. */
const CELL = 'min-h-0';

/**
 * Admin home: the platform's financial health now (GET /app/dashboard/summary)
 * and what happened over a period (flows, payments, tournaments). Amounts are
 * paise; days are India time. The backend caches figures (summary ~1 min);
 * Refresh asks it to recompute.
 *
 * On desktop the page is exactly one screen tall: the panels share the space
 * and scroll inside themselves.
 */
export default function DashboardPage() {
  const admin = useSelector(selectAdmin);
  const [params, setParams] = useSearchParams();
  const rangeKey = RANGES.some((r) => r.value === params.get('range')) ? params.get('range') : '30d';
  const range = useMemo(() => rangeFor(rangeKey), [rangeKey]);
  const [nonce, setNonce] = useState(0);

  const summaryQ = useGetDashboardSummaryQuery({ nonce });
  const flowsQ = useGetDashboardFlowsQuery({ ...range, nonce });
  const paymentsQ = useGetDashboardPaymentsQuery({ from: range.from, to: range.to, nonce });
  const tournamentsQ = useGetDashboardTournamentsQuery({ from: range.from, to: range.to, nonce });
  const refreshing = [summaryQ, flowsQ, paymentsQ, tournamentsQ].some((q) => q.isFetching);

  useEffect(() => {
    document.title = `Dashboard — ${SITE.name} Admin`;
  }, []);

  const setRange = (value) => {
    const p = new URLSearchParams(params);
    if (value === '30d') p.delete('range');
    else p.set('range', value);
    setParams(p, { replace: true });
  };

  const s = summaryQ.data;
  const critical = s?.alerts?.filter((a) => a.level === 'critical') ?? [];
  const firstName = admin?.name?.split(/\s+/)[0];

  return (
    <div className="flex flex-col gap-3 lg:h-[calc(100dvh-7rem)] lg:min-h-[34rem]">
      {/* Toolbar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-display text-2xl leading-none font-bold tracking-wide uppercase">
            Welcome back{firstName ? `, ${firstName}` : ''}
          </p>
          <p className="mt-1 truncate text-xs text-muted">
            {rangeLabel(range.from, range.to)} · India time
            {s?.generatedAt && ` · Updated ${stamp(s.generatedAt)}${s.cached ? ' (cached)' : ''}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {s && <HealthBadge status={s.status} />}
          <Segmented label="Period" options={RANGES} value={rangeKey} onChange={setRange} />
          <button
            type="button"
            onClick={() => setNonce(Date.now())}
            disabled={refreshing}
            aria-label="Refresh figures"
            title="Recompute the figures now"
            className="grid h-9 w-9 place-items-center border border-line bg-surface text-muted transition-colors hover:border-brand hover:text-brand disabled:opacity-50"
          >
            {refreshing ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
          </button>
        </div>
      </div>

      {/* Critical banner (only when something is badly wrong) */}
      {critical.length > 0 && (
        <p role="alert" className="flex shrink-0 items-center gap-2 border border-brand bg-brand/10 px-3 py-2 text-sm">
          <AlertOctagon size={16} className="shrink-0 text-brand" />
          <span className="min-w-0 truncate">{critical[0].message}</span>
          {critical.length > 1 && <span className="shrink-0 text-xs font-semibold text-brand">+{critical.length - 1} more in Health</span>}
        </p>
      )}

      {/* Position now */}
      <KpiStrip q={summaryQ} />

      {/* Panels: two rows sharing the rest of the screen */}
      <div className="grid gap-3 lg:min-h-0 lg:flex-1 lg:grid-cols-12 lg:grid-rows-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <FlowsPanel q={flowsQ} className="min-h-0 lg:col-span-8" />
        <PaymentsPanel q={paymentsQ} className={`${CELL} lg:col-span-4`} />
        <TournamentsPanel q={tournamentsQ} className={`${CELL} lg:col-span-5`} />
        <BooksPanel q={summaryQ} superAdmin={admin?.role === 'super_admin'} className={`${CELL} lg:col-span-4`} />
        <HealthPanel q={summaryQ} className={`${CELL} lg:col-span-3`} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ KPI strip */

function KpiStrip({ q }) {
  const s = q.data;
  if (q.isLoading) {
    return (
      <div className="grid shrink-0 grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {Array.from({ length: 6 }, (_, i) => (
          <KpiSkeleton key={i} />
        ))}
      </div>
    );
  }
  if (q.error) {
    return <ErrorState error={q.error} onRetry={q.refetch} className="hud shrink-0 border border-line bg-surface !py-5" />;
  }
  if (!s) return null;

  const unpaid = s.winnings.unpaid;
  return (
    <div className="grid shrink-0 grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      <KpiTile
        icon={Users}
        label="Players"
        value={count(s.players.total)}
        sub={`+${count(s.players.joinedToday)} today · +${count(s.players.joinedLast7Days)} this week`}
      />
      <KpiTile
        icon={WalletCards}
        label="Player cash"
        value={moneyShort(s.balances.liabilities.playerCash)}
        sub={`${moneyShort(s.balances.liabilities.playerBonus)} bonus`}
      />
      <KpiTile
        icon={Vault}
        label="Match escrow"
        value={moneyShort(s.escrow.wallet)}
        sub={s.escrow.balanced ? 'Matches the matches' : `Off by ${money(s.escrow.difference)}`}
        tone={s.escrow.balanced ? 'text-fg' : 'text-brand'}
      />
      <KpiTile
        icon={ShieldAlert}
        label="Cash coverage"
        value={percent(s.coverage.ratio, 0)}
        sub={s.coverage.shortfall > 0 ? `Short ${money(s.coverage.shortfall)}` : 'Withdrawals covered'}
        tone={s.coverage.shortfall > 0 ? 'text-brand' : 'text-up'}
      />
      <KpiTile
        icon={TrendingUp}
        label="Net income · all time"
        value={moneyShort(s.balances.income.net)}
        sub={`${moneyShort(s.balances.income.revenue)} in · ${moneyShort(s.balances.income.expense)} out`}
        tone={s.balances.income.net < 0 ? 'text-brand' : 'text-up'}
      />
      <KpiTile
        icon={Trophy}
        label="Unpaid winnings"
        value={moneyShort(unpaid.cash + unpaid.bonus)}
        sub={`${count(unpaid.teams)} teams · ${count(unpaid.overdue)} overdue`}
        tone={unpaid.overdue > 0 ? 'text-warn' : 'text-fg'}
      />
    </div>
  );
}

/** Loading / error / content switch for a panel body. */
function Body({ q, label, children }) {
  if (q.isLoading) return <PanelLoading label={label} />;
  if (q.error) return <ErrorState error={q.error} onRetry={q.refetch} className="!py-6" />;
  return q.data ? children(q.data) : null;
}

/* ---------------------------------------------------------------- flows */

const FLOW_VIEWS = [
  { value: 'flow', label: 'Flow', icon: LineChart },
  { value: 'net', label: 'Net', icon: BarChart3 },
  { value: 'table', label: 'Table', icon: Table2 }
];

function FlowsPanel({ q, className }) {
  const [view, setView] = useState('flow');
  const f = q.data;

  const chart = useMemo(() => {
    if (!f) return null;
    return {
      labels: f.series.map((p) => periodLabel(p.label, f.groupBy)),
      tooltipLabels: f.series.map((p) => periodLabel(p.label, f.groupBy, { long: true })),
      money: [
        { key: 'deposit', label: 'Deposits', color: 'var(--series-1)', values: f.series.map((p) => p.events.deposit?.amount ?? 0) },
        {
          key: 'winnings',
          label: 'Winnings paid',
          color: 'var(--series-2)',
          values: f.series.map((p) => p.events.tournament_winnings?.amount ?? 0)
        }
      ],
      net: [{ key: 'net', label: 'Net income', color: 'var(--series-1)', values: f.series.map((p) => p.netIncome) }]
    };
  }, [f]);

  return (
    <Panel
      title="Money flow"
      icon={BadgeIndianRupee}
      className={className}
      bodyClassName="flex min-h-0 flex-col"
      right={f && <Segmented size="sm" label="Chart view" options={FLOW_VIEWS} value={view} onChange={setView} />}
    >
      <Body q={q} label="Adding up the ledger">
        {(f) => (
          <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
            {/* chart / table */}
            <div className="flex min-h-0 min-w-0 flex-1 flex-col p-4">
              {view === 'table' ? (
                <div className="thin-scroll max-h-80 min-h-0 flex-1 overflow-auto lg:max-h-none">
                  <FlowsTable f={f} />
                </div>
              ) : (
                <>
                  <div className="mb-2 flex shrink-0 flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold">{view === 'flow' ? 'Deposits vs winnings paid' : `Net income per ${f.groupBy}`}</p>
                    <ul className="flex flex-wrap gap-4 text-xs text-muted">
                      {(view === 'flow' ? chart.money : chart.net).map((sr) => (
                        <li key={sr.key} className="inline-flex items-center gap-1.5">
                          <span className={view === 'flow' ? 'h-0.5 w-4' : 'h-2.5 w-2.5'} style={{ background: sr.color }} /> {sr.label}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="relative h-56 min-h-0 lg:h-auto lg:flex-1">
                    <TimeChart
                      key={view}
                      kind={view === 'flow' ? 'line' : 'bar'}
                      labels={chart.labels}
                      tooltipLabels={chart.tooltipLabels}
                      series={view === 'flow' ? chart.money : chart.net}
                      format={money}
                      formatAxis={moneyShort}
                      ariaLabel={`${view === 'flow' ? 'Deposits and winnings paid' : 'Net income'} per period. Use the arrow keys to read each period, or switch to the table.`}
                    />
                  </div>
                </>
              )}
            </div>

            {/* period totals */}
            <aside className="thin-scroll shrink-0 border-t border-line bg-surface-2/40 lg:w-56 lg:overflow-y-auto lg:border-t-0 lg:border-l">
              <div className="grid grid-cols-2 gap-px bg-line sm:grid-cols-4 lg:grid-cols-1">
                <FlowStat label="Deposits" value={moneyShort(f.totals.events.deposit?.amount)} sub={`${count(f.totals.events.deposit?.count)} payments`} />
                <FlowStat label="Net entry fees" value={moneyShort(f.totals.kpis.netEntryFees)} sub={`${moneyShort(f.totals.events.tournament_refund?.amount)} refunded`} />
                <FlowStat label="Winnings paid" value={moneyShort(f.totals.events.tournament_winnings?.amount)} sub={`${count(f.totals.events.tournament_winnings?.count)} payouts`} />
                <FlowStat
                  label="Net income"
                  value={moneyShort(f.totals.netIncome)}
                  sub={`Take rate ${percent(f.totals.kpis.takeRate)}`}
                  tone={f.totals.netIncome < 0 ? 'text-brand' : 'text-up'}
                />
              </div>
              <dl className="border-t border-line px-4 py-2 text-[0.8125rem]">
                <Row label="Withdrawals paid" value={moneyShort(f.totals.events.withdrawal_payout?.amount)} />
                <Row label="Net deposits" value={moneyShort(f.totals.kpis.netDeposits)} />
                <Row label="Bonuses" value={moneyShort(f.totals.events.bonus?.amount)} />
                <Row label="Prize funding" value={moneyShort(f.totals.events.tournament_prize_funding?.amount)} />
                <Row label="Revenue" value={moneyShort(f.totals.revenue.total)} />
                <Row label="Expense" value={moneyShort(f.totals.expense.total)} />
                <Row label="Bills paid" value={moneyShort(f.totals.events.operating_expense?.amount)} />
                <Row label="Owner capital in" value={moneyShort(f.totals.events.capital_injection?.amount)} />
                <Row label="Owner withdrawals" value={moneyShort(f.totals.events.owner_withdrawal?.amount)} />
                <Row label="New players" value={count(f.totals.signups)} />
                <Row label="Reversals" value={count(f.totals.events.reversal?.count)} />
              </dl>
            </aside>
          </div>
        )}
      </Body>
    </Panel>
  );
}

function FlowStat(props) {
  return (
    <div className="bg-surface px-4 py-2.5">
      <Stat {...props} />
    </div>
  );
}

function FlowsTable({ f }) {
  const head = 'sticky top-0 bg-surface py-2 font-bold';
  return (
    <table className="w-full min-w-[34rem] text-left text-sm">
      <caption className="sr-only">Money flow per {f.groupBy}</caption>
      <thead className="font-display text-xs tracking-widest text-muted uppercase">
        <tr className="border-b border-line">
          <th scope="col" className={`${head} pr-3`}>{f.groupBy === 'month' ? 'Month' : f.groupBy === 'week' ? 'Week of' : 'Day'}</th>
          <th scope="col" className={`${head} px-3 text-right`}>Deposits</th>
          <th scope="col" className={`${head} px-3 text-right`}>Entry fees</th>
          <th scope="col" className={`${head} px-3 text-right`}>Winnings</th>
          <th scope="col" className={`${head} px-3 text-right`}>Net income</th>
          <th scope="col" className={`${head} pl-3 text-right`}>Sign-ups</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-line tabular-nums">
        {[...f.series].reverse().map((p) => (
          <tr key={p.label} className="hover:bg-surface-2/60">
            <th scope="row" className="py-1.5 pr-3 font-medium whitespace-nowrap">{periodLabel(p.label, f.groupBy, { long: true })}</th>
            <td className="px-3 py-1.5 text-right">{money(p.events.deposit?.amount)}</td>
            <td className="px-3 py-1.5 text-right">{money(p.events.tournament_entry?.amount)}</td>
            <td className="px-3 py-1.5 text-right">{money(p.events.tournament_winnings?.amount)}</td>
            <td className={`px-3 py-1.5 text-right font-semibold ${p.netIncome < 0 ? 'text-brand' : ''}`}>{money(p.netIncome)}</td>
            <td className="py-1.5 pl-3 text-right">{count(p.signups)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/* ------------------------------------------------------------- payments */

function PaymentsPanel({ q, className }) {
  return (
    <Panel title="Deposits" icon={WalletCards} className={className} bodyClassName={SCROLL_BODY}>
      <Body q={q} label="Counting deposits">
        {(p) => (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <Ring value={p.successRate} text={percent(p.successRate, 0)} />
              <div className="min-w-0 text-sm">
                <p className="font-display text-xs font-bold tracking-[0.2em] text-muted uppercase">Success rate</p>
                <p className="mt-0.5 font-semibold">
                  {count(p.paid.count)} paid <span className="font-normal text-muted">of {count(p.created)} created</span>
                </p>
                <p className="text-xs text-muted">{count(p.paid.payers)} paying players</p>
              </div>
            </div>

            <dl className="border-y border-line py-1 text-sm">
              <Row label="Paid in" value={money(p.paid.amount)} strong />
              <Row label="Gateway fee + tax" value={`− ${money(p.paid.fee + p.paid.tax)}`} />
              <Row label="Reached the platform" value={money(p.paid.net)} tone="text-up" />
              <Row label="Average deposit" value={money(p.paid.average)} />
            </dl>

            <div>
              <SubHead>By method</SubHead>
              <BarList
                rows={p.byMethod.map((m) => ({
                  key: m.method ?? 'unknown',
                  label: (m.method ?? 'Unknown').toUpperCase(),
                  value: m.amount,
                  sub: `×${count(m.count)}`
                }))}
                format={moneyShort}
                empty="No paid deposits in this period."
              />
            </div>

            <div>
              <SubHead>By outcome</SubHead>
              <ul className="flex flex-wrap gap-1.5">
                {Object.entries(p.byStatus)
                  .filter(([, v]) => v.count > 0)
                  .map(([status, v]) => (
                    <li key={status} className="border border-line bg-surface-2/60 px-2 py-1 text-xs">
                      <span className="text-muted">{PAYMENT_STATUS_LABEL[status] ?? status}</span>{' '}
                      <span className="font-semibold tabular-nums">{count(v.count)}</span>
                      <span className="text-muted"> · {moneyShort(v.amount)}</span>
                    </li>
                  ))}
                {p.created === 0 && <li className="text-sm text-muted">No deposits started in this period.</li>}
              </ul>
            </div>
          </div>
        )}
      </Body>
    </Panel>
  );
}

/* ---------------------------------------------------------- tournaments */

const STATUS_DOT = {
  open: 'bg-[var(--series-1)]',
  live: 'bg-brand',
  processing: 'bg-warn',
  completed: 'bg-up',
  cancelled: 'bg-muted'
};

function TournamentsPanel({ q, className }) {
  return (
    <Panel title="Tournaments" icon={Gamepad2} className={className} bodyClassName={SCROLL_BODY}>
      <Body q={q} label="Counting matches">
        {(t) => (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
              <Stat label="Matches" value={count(t.totals.matches)} sub={`${count(t.totals.paidMatches)} paid entry`} />
              <Stat label="Entry volume" value={moneyShort(t.totals.entryVolume)} sub="Excl. cancelled" />
              <Stat label="Prize pools" value={moneyShort(t.totals.prizePool)} />
              <Stat
                label="Cancelled"
                value={percent(t.totals.cancellationRate, 0)}
                sub={`${count(t.totals.byStatus.cancelled)} matches`}
                tone={t.totals.cancellationRate > 0.2 ? 'text-warn' : ''}
              />
            </div>

            <Meter
              value={t.totals.fillRate}
              label={`Slots filled · ${count(t.totals.filledSlots)} of ${count(t.totals.totalSlots)}`}
              right={percent(t.totals.fillRate, 0)}
            />

            <ul className="space-y-2">
              {Object.entries(t.byGame).map(([game, g]) => (
                <li key={game} className="border border-line bg-surface-2/50 px-3 py-2.5">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="font-display text-lg leading-none font-bold tracking-wide uppercase">{GAME_LABEL[game] ?? game}</p>
                    <p className="text-xs text-muted tabular-nums">
                      <span className="font-semibold text-fg">{count(g.matches)}</span> matches ·{' '}
                      <span className="font-semibold text-fg">{moneyShort(g.entryVolume)}</span>
                    </p>
                  </div>
                  <div className="mt-2">
                    <Meter value={g.fillRate} label="Fill" right={percent(g.fillRate, 0)} />
                  </div>
                  <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[0.6875rem] text-muted">
                    {Object.keys(MATCH_STATUS_LABEL).map((st) => (
                      <li key={st} className="inline-flex items-center gap-1">
                        <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[st]}`} /> {MATCH_STATUS_LABEL[st]}{' '}
                        <span className="font-semibold text-fg tabular-nums">{count(g.byStatus?.[st])}</span>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Body>
    </Panel>
  );
}

/* ---------------------------------------------------------------- books */

function BooksPanel({ q, superAdmin, className }) {
  return (
    <Panel
      title="The books"
      icon={Landmark}
      className={className}
      bodyClassName={SCROLL_BODY}
      right={q.data && <Check ok={q.data.trialBalance.balanced} badText={`Off by ${moneyShort(q.data.trialBalance.difference)}`} />}
    >
      <Body q={q} label="Checking the books">
        {(s) => {
          const { assets, liabilities, equity, income } = s.balances;
          return (
            <div className="space-y-4 text-[0.8125rem]">
              <dl>
                <SubHead>Trial balance</SubHead>
                <Row label="Debits" value={money(s.trialBalance.debits)} />
                <Row label="Credits" value={money(s.trialBalance.credits)} />
              </dl>

              <div className="grid gap-x-5 gap-y-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                <dl>
                  <SubHead>Assets</SubHead>
                  <Row label="Gateway" value={moneyShort(assets.gatewayCash)} />
                  <Row label="Platform" value={moneyShort(assets.platformCash)} />
                  <Row label="Payout" value={moneyShort(assets.payoutCash)} />
                  <Row label="Total" value={moneyShort(assets.total)} strong />
                </dl>
                <dl>
                  <SubHead>Owed</SubHead>
                  <Row label="Player cash" value={moneyShort(liabilities.playerCash)} />
                  <Row label="Player bonus" value={moneyShort(liabilities.playerBonus)} />
                  <Row label="Escrow" value={moneyShort(liabilities.escrow)} />
                  <Row label="Payout hold" value={moneyShort(liabilities.payoutHold)} />
                  <Row label="Total" value={moneyShort(liabilities.total)} strong />
                </dl>
              </div>

              <dl className="border-y border-line py-1">
                <SubHead className="mt-1.5">Owner</SubHead>
                <Row label="Capital put in" value={money(equity.capital ?? equity.total)} />
                {equity.drawings !== undefined && <Row label="Taken out" value={`− ${money(equity.drawings)}`} />}
                <Row label="Profit so far" value={money(equity.retainedProfit ?? income.net)} tone={income.net < 0 ? 'text-brand' : 'text-up'} />
                {equity.ownersEquity !== undefined && <Row label="Owner’s equity" value={money(equity.ownersEquity)} strong />}
              </dl>

              {s.owner && (
                <div className="space-y-1.5">
                  <SubHead
                    right={
                      superAdmin && (
                        <Link to="/admin/finance" className="inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-brand">
                          Platform finance <ArrowUpRight size={12} />
                        </Link>
                      )
                    }
                  >
                    Free cash
                  </SubHead>
                  <Row
                    label="Owner can take out now"
                    value={money(s.owner.availableToWithdraw)}
                    strong
                    tone={s.owner.availableToWithdraw > 0 ? 'text-up' : ''}
                  />
                  <Row label="Free beyond what players are owed" value={money(s.owner.freeCash)} tone={s.owner.freeCash < 0 ? 'text-brand' : ''} />
                  <Row label="Reserve always kept" value={money(s.owner.reserve)} />
                </div>
              )}

              <div className="space-y-2.5">
                <SubHead>Cash coverage</SubHead>
                <Meter
                  value={s.coverage.ratio}
                  label="Cash vs withdrawable"
                  right={percent(s.coverage.ratio)}
                  tone={s.coverage.shortfall > 0 ? 'bg-brand' : 'bg-up'}
                />
                <Meter
                  value={s.coverage.includingBonus.ratio}
                  label="Including bonus"
                  right={percent(s.coverage.includingBonus.ratio)}
                  tone={s.coverage.includingBonus.shortfall > 0 ? 'bg-warn' : 'bg-up'}
                />
              </div>

              <dl>
                <SubHead right={<Check ok={s.escrow.balanced} okText="Matches" badText={`Off by ${moneyShort(s.escrow.difference)}`} />}>
                  Escrow by match
                </SubHead>
                {Object.entries(s.escrow.byStatus)
                  .filter(([, v]) => v.matches > 0 || v.balance !== 0)
                  .map(([st, v]) => (
                    <Row key={st} label={`${MATCH_STATUS_LABEL[st] ?? st} · ${count(v.matches)}`} value={money(v.balance)} />
                  ))}
                <Row label="Held by matches" value={money(s.escrow.heldByMatches)} strong />
              </dl>
            </div>
          );
        }}
      </Body>
    </Panel>
  );
}

/* --------------------------------------------------------------- health */

function HealthPanel({ q, className }) {
  const alerts = q.data?.alerts ?? [];
  return (
    <Panel
      title="Health"
      icon={ShieldCheck}
      className={className}
      bodyClassName={SCROLL_BODY}
      right={
        alerts.length > 0 && (
          <span className="grid h-6 min-w-6 place-items-center bg-brand px-1.5 font-display text-sm font-bold text-white tabular-nums">
            {alerts.length}
          </span>
        )
      }
    >
      <Body q={q} label="Checking">
        {(s) => {
          const check = s.ledger.lastCheck;
          return (
            <div className="space-y-4 text-[0.8125rem]">
              <AlertsList alerts={s.alerts} />

              <dl>
                <SubHead>Deposits</SubHead>
                <Row label="Manual review" value={`${count(s.payments.manualReview.count)} · ${moneyShort(s.payments.manualReview.amount)}`} />
                {s.payments.manualReview.oldest && <Row label="Oldest" value={stamp(s.payments.manualReview.oldest)} />}
                <Row label="Awaiting payment" value={`${count(s.payments.open.count)} · ${moneyShort(s.payments.open.amount)}`} />
                <Row label="Past their link" value={count(s.payments.open.stale)} tone={s.payments.open.stale ? 'text-warn' : ''} />
              </dl>

              {s.withdrawals && (
                <dl>
                  <SubHead
                    right={
                      <Check
                        ok={s.withdrawals.payoutHold.balanced}
                        okText="Hold matches"
                        badText={`Hold off by ${moneyShort(s.withdrawals.payoutHold.difference)}`}
                      />
                    }
                  >
                    Withdrawals
                  </SubHead>
                  <Row
                    label="In the queue"
                    value={`${count(s.withdrawals.requested.count)} · ${moneyShort(s.withdrawals.requested.amount)}`}
                  />
                  <Row label="Waiting over 24 h" value={count(s.withdrawals.requested.late)} tone={s.withdrawals.requested.late ? 'text-warn' : ''} />
                  <Row
                    label="Being paid"
                    value={`${count(s.withdrawals.processing.count)} · ${moneyShort(s.withdrawals.processing.amount)}`}
                  />
                  <Row label="Claimed over 2 h" value={count(s.withdrawals.processing.late)} tone={s.withdrawals.processing.late ? 'text-warn' : ''} />
                  {s.withdrawals.requested.oldest && <Row label="Oldest request" value={stamp(s.withdrawals.requested.oldest)} />}
                </dl>
              )}

              <dl>
                <SubHead>Winnings unpaid</SubHead>
                <Row label="Teams · matches" value={`${count(s.winnings.unpaid.teams)} · ${count(s.winnings.unpaid.matches)}`} />
                <Row label="Cash · bonus" value={`${moneyShort(s.winnings.unpaid.cash)} · ${moneyShort(s.winnings.unpaid.bonus)}`} />
                <Row label="Over 24 h" value={count(s.winnings.unpaid.overdue)} tone={s.winnings.unpaid.overdue ? 'text-warn' : ''} />
              </dl>

              <dl>
                <SubHead>Referrals pending</SubHead>
                <Row label="Count · amount" value={`${count(s.referrals.pending.count)} · ${moneyShort(s.referrals.pending.amount)}`} />
                <Row label="Past deadline" value={count(s.referrals.pending.overdue)} tone={s.referrals.pending.overdue ? 'text-warn' : ''} />
              </dl>

              <dl>
                <SubHead
                  right={
                    check ? (
                      <Check ok={check.healthy} okText="Healthy" badText={`${count(check.mismatchCount)} off`} />
                    ) : (
                      <span className="text-xs text-muted">No result</span>
                    )
                  }
                >
                  Ledger check
                </SubHead>
                {check && (
                  <>
                    <Row label="Last run" value={stamp(check.finishedAt)} tone={s.ledger.stale ? 'text-warn' : ''} />
                    <Row label="Wallets checked" value={count(check.walletsChecked)} />
                    <Row
                      label="Trial balance"
                      value={check.trialBalanceDifference == null ? '—' : check.trialBalanceDifference === 0 ? 'Balanced' : `Off by ${money(check.trialBalanceDifference)}`}
                      tone={check.trialBalanceDifference ? 'text-brand' : ''}
                    />
                  </>
                )}
              </dl>

              <div>
                <SubHead>Top player balances</SubHead>
                <BarList
                  rows={(s.players.topCashBalances ?? []).map((b, i) => ({
                    key: b.walletId ?? i,
                    label: b.telegramId ? `TG ${b.telegramId}` : 'Unknown player',
                    value: b.balance
                  }))}
                  format={moneyShort}
                  empty="No player holds cash yet."
                />
                <p className="mt-2 text-xs text-muted">
                  {count(s.players.withCash)} hold cash · {count(s.players.withBonus)} bonus · {count(s.players.banned)} banned
                </p>
              </div>
            </div>
          );
        }}
      </Body>
    </Panel>
  );
}
