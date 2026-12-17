import { ChevronRight, Crown, ListOrdered, Loader2, RefreshCw, Trophy } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import ButtonGroup from '@/features/admin/components/ButtonGroup';
import Pagination from '@/features/admin/components/Pagination';
import Panel from '@/features/admin/components/Panel';
import { EmptyState, ErrorState, LoadingState } from '@/features/admin/components/States';
import { useListMatchesQuery } from '@/features/matches/api/matchesApi';
import StatusBadge from '@/features/matches/components/StatusBadge';
import { formatINR, formatShort, matchSummary } from '@/features/matches/utils/format';
import { SITE } from '@/shared/config/site.config';

import { useGetTopWinnersQuery } from '../api/leaderboardApi';

/** Only these stages have a leaderboard; "processing" is where results get entered. */
const TABS = [
  { value: 'processing', label: 'Needs results', hint: 'Finished in-game: enter ranks and kills, then pay the winners.' },
  { value: 'live', label: 'Live', hint: 'In progress: mark one as processing when it ends to build its board.' },
  { value: 'completed', label: 'Completed', hint: 'Final standings, read-only.' }
];
const PAGE_SIZE = 15;

const dayFmt = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' });

/** Monday … Sunday of the backend's week (its `end` is next Monday 00:00). */
const weekLabel = (week) => {
  if (!week?.start || !week?.end) return 'This week';
  const last = new Date(new Date(week.end).getTime() - 1);
  return `${dayFmt.format(new Date(week.start))} – ${dayFmt.format(last)}`;
};

/**
 * Matches with a board, by stage, beside this week's top winners. On desktop
 * the page fits the screen and each box scrolls inside itself.
 */
export default function LeaderboardIndexPage() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.find((t) => t.value === params.get('status')) ?? TABS[0];
  const page = Math.max(1, Number.parseInt(params.get('page'), 10) || 1);
  const { data, error, isLoading, isFetching, refetch } = useListMatchesQuery({ page, limit: PAGE_SIZE, status: tab.value });
  const items = data?.items ?? [];

  useEffect(() => {
    document.title = `Leaderboard — ${SITE.name} Admin`;
  }, []);

  const go = (status, pg = 1) => {
    const p = new URLSearchParams();
    if (status !== TABS[0].value) p.set('status', status);
    if (pg > 1) p.set('page', String(pg));
    setParams(p, { replace: true });
  };

  return (
    <div className="flex flex-col gap-3 lg:h-[calc(100dvh-7rem)] lg:min-h-[28rem]">
      {/* Header */}
      <div className="shrink-0">
        <p className="font-display text-2xl leading-none font-bold tracking-wide uppercase">Leaderboard</p>
        <p className="mt-1 text-xs text-muted">
          Every team is added when a match moves to processing. Record ranks and kills, then pay the winners.
        </p>
      </div>

      <div className="grid gap-3 lg:min-h-0 lg:flex-1 lg:grid-cols-12 lg:grid-rows-1">
        {/* Matches */}
        <Panel
          title="Boards"
          icon={ListOrdered}
          className="min-h-0 lg:col-span-8"
          bodyClassName="flex min-h-0 flex-col"
          right={
            <span className="inline-flex items-center gap-2 text-xs text-muted tabular-nums">
              {isFetching && <Loader2 size={13} className="animate-spin" />}
              {data?.pagination?.totalDocs ?? 0} matches
              <button type="button" onClick={refetch} aria-label="Reload" className="hover:text-brand">
                <RefreshCw size={13} />
              </button>
            </span>
          }
        >
          <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-line bg-surface-2/40 px-4 py-2.5">
            <ButtonGroup label="Match stage" size="sm" options={TABS} value={tab.value} onChange={(v) => go(v)} />
            <p className="text-xs text-muted">{tab.hint}</p>
          </div>

          <div className="thin-scroll min-h-0 flex-1 overscroll-contain lg:overflow-y-auto" aria-busy={isFetching}>
            {isLoading ? (
              <LoadingState label="Loading matches" className="py-10" />
            ) : error ? (
              <ErrorState error={error} onRetry={refetch} className="py-8" />
            ) : items.length === 0 ? (
              <EmptyState icon={ListOrdered} title="Nothing here" text="No matches are at this stage right now." className="py-10" />
            ) : (
              <ul className="divide-y divide-line">
                {items.map((m) => (
                  <li key={m._id}>
                    <Link
                      to={`/admin/leaderboard/${m._id}`}
                      className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-2/60"
                    >
                      <span className="grid h-9 w-9 shrink-0 -skew-x-6 place-items-center bg-brand/10 text-brand transition-colors group-hover:bg-brand group-hover:text-white">
                        <ListOrdered size={17} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="min-w-0 truncate font-display text-lg leading-tight font-bold tracking-wide uppercase group-hover:text-brand">
                            {m.title}
                          </span>
                          <StatusBadge status={m.status} match={m} />
                        </span>
                        <span className="mt-0.5 block truncate text-[0.6875rem] text-muted">
                          {matchSummary(m)} · {m.filledSlots} teams · started {formatShort(m.matchStart)}
                        </span>
                      </span>
                      <span className="hidden shrink-0 text-right sm:block">
                        <span className="block text-[0.625rem] tracking-wide text-muted uppercase">Prize pool</span>
                        <span className="text-sm font-semibold text-gold tabular-nums">{formatINR(m.prizePool)}</span>
                      </span>
                      <ChevronRight size={18} className="shrink-0 text-muted group-hover:text-brand" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {(data?.pagination?.totalPages ?? 1) > 1 && (
            <div className="shrink-0 border-t border-line px-4 py-2">
              <Pagination pagination={data.pagination} onPage={(p) => go(tab.value, p)} disabled={isFetching} noun="matches" />
            </div>
          )}
        </Panel>

        <TopWinners className="min-h-0 lg:col-span-4" />
      </div>
    </div>
  );
}

/** GET /app/leaderboard/top-winners: winnings paid this week, per player. */
function TopWinners({ className }) {
  const { data, error, isLoading, isFetching, refetch } = useGetTopWinnersQuery(undefined, {
    pollingInterval: 120_000,
    skipPollingIfUnfocused: true
  });
  const winners = data?.winners ?? [];

  return (
    <Panel
      title="Top winners"
      icon={Trophy}
      className={className}
      bodyClassName="flex min-h-0 flex-col"
      right={
        <span className="inline-flex items-center gap-2 text-xs text-muted">
          {isFetching && <Loader2 size={13} className="animate-spin" />}
          <button type="button" onClick={refetch} aria-label="Reload top winners" className="hover:text-brand">
            <RefreshCw size={13} />
          </button>
        </span>
      }
    >
      <p className="shrink-0 border-b border-line bg-surface-2/40 px-4 py-2 text-xs text-muted">
        <b className="text-fg">{weekLabel(data?.week)}</b> · winnings paid since Monday, India time
      </p>
      <div className="thin-scroll min-h-0 flex-1 overscroll-contain lg:overflow-y-auto">
        {isLoading ? (
          <LoadingState label="Adding up winnings" className="py-10" />
        ) : error ? (
          <ErrorState error={error} onRetry={refetch} className="py-8" />
        ) : winners.length === 0 ? (
          <EmptyState icon={Trophy} title="No winners yet" text="Players show here once winnings are paid this week." className="py-10" />
        ) : (
          <ol className="divide-y divide-line">
            {winners.map((w) => (
              <li key={w.user ?? w.rank}>
                <Link
                  to={`/admin/players?id=${w.user}`}
                  className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-2/60"
                >
                  <span
                    className={`grid h-8 w-8 shrink-0 -skew-x-6 place-items-center font-display text-base font-bold ${
                      w.rank === 1 ? 'bg-gold text-black' : 'bg-surface-2 text-muted'
                    }`}
                  >
                    {w.rank === 1 ? <Crown size={15} /> : w.rank}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold group-hover:text-brand">{w.name}</span>
                    <span className="block truncate text-[0.6875rem] text-muted">
                      {[w.username && `@${w.username}`, `${w.wins} win${w.wins === 1 ? '' : 's'}`, `${w.totalKills} kills`]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block font-display text-lg leading-none font-bold text-gold tabular-nums">{formatINR(w.totalWinnings)}</span>
                    <span
                      className="block text-[0.625rem] text-muted tabular-nums"
                      title={`${formatINR(w.cashWin)} cash, ${formatINR(w.bonusWin ?? 0)} bonus`}
                    >
                      {w.bonusWin ? `incl. ${formatINR(w.bonusWin)} bonus` : 'all cash'}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </div>
    </Panel>
  );
}
