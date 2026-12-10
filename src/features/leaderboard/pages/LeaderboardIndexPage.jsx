import { ChevronRight, ListOrdered } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import Pagination from '@/features/admin/components/Pagination';
import { EmptyState, ErrorState, LoadingState } from '@/features/admin/components/States';
import { useListMatchesQuery } from '@/features/matches/api/matchesApi';
import StatusBadge from '@/features/matches/components/StatusBadge';
import { formatINR, formatShort, matchSummary } from '@/features/matches/utils/format';
import { SITE } from '@/shared/config/site.config';

/** Only these stages have a leaderboard; "processing" is where results get entered. */
const TABS = [
  { value: 'processing', label: 'Needs results', hint: 'Matches finished in-game — enter ranks and kills.' },
  { value: 'live', label: 'Live', hint: 'Matches in progress — mark one as processing when it ends to build its board.' },
  { value: 'completed', label: 'Completed', hint: 'Final standings, read-only.' }
];
const PAGE_SIZE = 15;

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
    setParams(p);
  };

  return (
    <div className="space-y-5">
      <div>
        <p className="font-display text-sm font-bold tracking-[0.25em] text-brand uppercase">Tournaments</p>
        <h1 className="text-5xl leading-[0.9] sm:text-6xl">Leaderboard</h1>
        <p className="mt-2 text-sm text-muted">Every team is added when a match moves to processing; record ranks and kills, then pay the winners.</p>
      </div>

      <div role="tablist" aria-label="Match stage" className="thin-scroll flex gap-1 overflow-x-auto shadow-[inset_0_-1px_0_var(--border)]">
        {TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={t.value === tab.value}
            onClick={() => go(t.value)}
            className={`shrink-0 border-b-2 px-3 py-2 font-display text-base font-bold tracking-wide uppercase transition-colors ${
              t.value === tab.value ? 'border-brand text-brand' : 'border-transparent text-muted hover:text-fg'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <p className="text-sm text-muted">{tab.hint}</p>

      <section className="hud border border-line bg-surface" aria-busy={isFetching}>
        {isLoading ? (
          <LoadingState label="Loading matches" />
        ) : error ? (
          <ErrorState error={error} onRetry={refetch} />
        ) : items.length === 0 ? (
          <EmptyState icon={ListOrdered} title="Nothing here" text="No matches are at this stage right now." />
        ) : (
          <ul className="divide-y divide-line">
            {items.map((m) => (
              <li key={m._id}>
                <Link
                  to={`/admin/leaderboard/${m._id}`}
                  className="group flex items-center gap-4 px-4 py-4 transition-colors hover:bg-surface-2 sm:px-5"
                >
                  <span className="grid h-11 w-11 shrink-0 -skew-x-6 place-items-center bg-brand/10 text-brand transition-colors group-hover:bg-brand group-hover:text-white">
                    <ListOrdered size={20} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-xl leading-tight font-bold tracking-wide break-words uppercase">{m.title}</span>
                      <StatusBadge status={m.status} />
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-muted">
                      {matchSummary(m)} · {m.filledSlots} teams · started {formatShort(m.matchStart)}
                    </span>
                  </span>
                  <span className="hidden shrink-0 text-right sm:block">
                    <span className="block text-[0.6875rem] tracking-wide text-muted uppercase">Prize pool</span>
                    <span className="font-semibold text-gold tabular-nums">{formatINR(m.prizePool)}</span>
                  </span>
                  <ChevronRight size={18} className="shrink-0 text-muted group-hover:text-brand" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Pagination pagination={data?.pagination} onPage={(p) => go(tab.value, p)} disabled={isFetching} noun="matches" />
    </div>
  );
}
