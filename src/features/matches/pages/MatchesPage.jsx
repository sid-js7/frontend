import { ChevronRight, Plus, Swords } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';

import Flash from '@/features/admin/components/Flash';
import { toFlash } from '@/features/admin/utils/flash';
import Pagination from '@/features/admin/components/Pagination';
import { EmptyState, ErrorState, LoadingState } from '@/features/admin/components/States';
import Button from '@/shared/components/ui/Button';
import { SITE } from '@/shared/config/site.config';

import { useListMatchesQuery } from '../api/matchesApi';
import StatusBadge, { SlotsBar } from '../components/StatusBadge';
import { GAMES, STATUS, STATUS_FILTERS } from '../config/match.config';
import { formatINR, formatShort, matchSummary } from '../utils/format';

const PAGE_SIZE = 15;
const GAME_VALUES = GAMES.map((g) => g.value);

export default function MatchesPage() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const status = STATUS[params.get('status')] ? params.get('status') : '';
  const game = GAME_VALUES.includes(params.get('game')) ? params.get('game') : '';
  const page = Math.max(1, Number.parseInt(params.get('page'), 10) || 1);
  const [flash, setFlash] = useState(() => toFlash(location.state?.flash));

  // Light polling keeps slot counts fresh while the tab is in view.
  const { data, error, isLoading, isFetching, refetch } = useListMatchesQuery(
    { page, limit: PAGE_SIZE, status, game },
    { pollingInterval: 30_000, skipPollingIfUnfocused: true }
  );
  const items = data?.items ?? [];

  useEffect(() => {
    document.title = `Matches — ${SITE.name} Admin`;
  }, []);

  // Consume the one-time flash (e.g. after a delete) so a refresh doesn't repeat it.
  useEffect(() => {
    if (location.state?.flash) navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
  }, [location, navigate]);

  const go = (next) => {
    const p = new URLSearchParams();
    const s = next.status ?? status;
    const g = next.game ?? game;
    const pg = next.page ?? 1;
    if (s) p.set('status', s);
    if (g) p.set('game', g);
    if (pg > 1) p.set('page', String(pg));
    setParams(p);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="font-display text-sm font-bold tracking-[0.25em] text-brand uppercase">Tournaments</p>
          <h1 className="text-5xl leading-[0.9] sm:text-6xl">Matches</h1>
          <p className="mt-2 text-sm text-muted">Create lobbies, start them with room details and move them to results.</p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <label htmlFor="game-filter" className="sr-only">
            Game
          </label>
          <select
            id="game-filter"
            value={game}
            onChange={(e) => go({ game: e.target.value, page: 1 })}
            className="h-11 min-w-0 flex-1 border border-line bg-bg px-3 font-display text-sm font-bold tracking-wide uppercase focus:border-brand focus:outline-none sm:flex-none"
          >
            <option value="">All games</option>
            {GAMES.map((g) => (
              <option key={g.value} value={g.value}>
                {g.label}
              </option>
            ))}
          </select>
          <Button to="/admin/matches/new">
            <Plus size={18} /> New match
          </Button>
        </div>
      </div>

      <Flash flash={flash} onDismiss={() => setFlash(null)} />

      {/* Status filter: scrolls sideways on narrow screens instead of wrapping. */}
      {/* Baseline drawn as an inset shadow so the active underline sits on it without overflowing. */}
      <div
        role="tablist"
        aria-label="Filter by status"
        className="thin-scroll flex gap-1 overflow-x-auto shadow-[inset_0_-1px_0_var(--border)]"
      >
        {STATUS_FILTERS.map((f) => {
          const active = f.value === status;
          return (
            <button
              key={f.value || 'all'}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => go({ status: f.value, page: 1 })}
              className={`shrink-0 border-b-2 px-3 py-2 font-display text-base font-bold tracking-wide uppercase transition-colors ${
                active ? 'border-brand text-brand' : 'border-transparent text-muted hover:text-fg'
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      <section className="hud border border-line bg-surface" aria-busy={isFetching}>
        {isLoading ? (
          <LoadingState label="Loading matches" />
        ) : error ? (
          <ErrorState error={error} onRetry={refetch} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={Swords}
            title={status ? `No ${STATUS[status].label.toLowerCase()} matches` : 'No matches yet'}
            text={status ? 'Try another status filter.' : 'Create the first lobby — players will see it in the bot.'}
            action={
              !status && (
                <Button to="/admin/matches/new" size="sm">
                  <Plus size={16} /> New match
                </Button>
              )
            }
          />
        ) : (
          <>
            {/* Cards below lg */}
            <ul className="divide-y divide-line lg:hidden">
              {items.map((m) => (
                <li key={m._id}>
                  <Link to={`/admin/matches/${m._id}`} className="block px-4 py-4 transition-colors hover:bg-surface-2 sm:px-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-display text-xl leading-tight font-bold tracking-wide uppercase">{m.title}</p>
                        <p className="mt-0.5 truncate text-xs text-muted">{matchSummary(m)}</p>
                      </div>
                      <StatusBadge status={m.status} className="shrink-0" />
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-sm min-[420px]:grid-cols-3">
                      <Stat label="Entry" value={m.entryFee ? formatINR(m.entryFee) : 'Free'} />
                      <Stat label="Prize pool" value={formatINR(m.prizePool)} gold />
                      <Stat label="Starts" value={formatShort(m.matchStart)} />
                    </div>
                    <SlotsBar filled={m.filledSlots} total={m.totalSlots} className="mt-3" />
                  </Link>
                </li>
              ))}
            </ul>

            {/* Table from lg */}
            <table className="hidden w-full table-fixed text-left text-sm lg:table">
              <thead className="border-b border-line bg-surface-2 font-display text-xs tracking-widest text-muted uppercase">
                <tr>
                  <th scope="col" className="px-5 py-3 font-bold">Match</th>
                  <th scope="col" className="w-36 px-3 py-3 font-bold xl:w-44">Slots</th>
                  <th scope="col" className="w-20 px-3 py-3 text-right font-bold">Entry</th>
                  <th scope="col" className="w-28 px-3 py-3 text-right font-bold">Prize pool</th>
                  <th scope="col" className="w-36 px-3 py-3 font-bold">Starts</th>
                  <th scope="col" className="w-32 px-3 py-3 font-bold">Status</th>
                  <th scope="col" className="w-10 px-3 py-3"><span className="sr-only">Open</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((m) => (
                  <tr key={m._id} className="group relative transition-colors hover:bg-surface-2">
                    <td className="px-5 py-3.5">
                      {/* Stretched link: the whole row is clickable, one tab stop. */}
                      <Link
                        to={`/admin/matches/${m._id}`}
                        className="block truncate font-display text-lg leading-tight font-bold tracking-wide uppercase after:absolute after:inset-0 group-hover:text-brand"
                      >
                        {m.title}
                      </Link>
                      <p className="truncate text-xs text-muted">
                        {matchSummary(m)} · <span className="font-mono">{m.matchId}</span>
                      </p>
                    </td>
                    <td className="px-3 py-3.5">
                      <SlotsBar filled={m.filledSlots} total={m.totalSlots} />
                    </td>
                    <td className="px-3 py-3.5 text-right font-semibold tabular-nums">{m.entryFee ? formatINR(m.entryFee) : 'Free'}</td>
                    <td className="px-3 py-3.5 text-right font-semibold text-gold tabular-nums">{formatINR(m.prizePool)}</td>
                    <td className="px-3 py-3.5 whitespace-nowrap text-muted">{formatShort(m.matchStart)}</td>
                    <td className="px-3 py-3.5">
                      <StatusBadge status={m.status} />
                    </td>
                    <td className="px-3 py-3.5 text-muted group-hover:text-brand">
                      <ChevronRight size={18} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </section>

      <Pagination pagination={data?.pagination} onPage={(p) => go({ page: p })} disabled={isFetching} noun="matches" />
    </div>
  );
}

function Stat({ label, value, gold = false }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-medium tracking-wide text-muted uppercase">{label}</p>
      <p className={`truncate font-semibold tabular-nums ${gold ? 'text-gold' : 'text-fg'}`}>{value}</p>
    </div>
  );
}
