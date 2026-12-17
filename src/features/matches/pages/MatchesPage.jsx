import { ChevronRight, Image as ImageIcon, Loader2, Plus, RefreshCw, Swords } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';

import ButtonGroup from '@/features/admin/components/ButtonGroup';
import Flash from '@/features/admin/components/Flash';
import Pagination from '@/features/admin/components/Pagination';
import Panel from '@/features/admin/components/Panel';
import { EmptyState, ErrorState, LoadingState } from '@/features/admin/components/States';
import { toFlash } from '@/features/admin/utils/flash';
import { dayEndIso, dayStartIso } from '@/features/wallets/utils/wallet.util';
import Button from '@/shared/components/ui/Button';
import { SITE } from '@/shared/config/site.config';

import { useListMatchesQuery } from '../api/matchesApi';
import StatusBadge, { SlotsBar } from '../components/StatusBadge';
import StoredImage from '../components/StoredImage';
import { GAMES, MODE_FILTERS, nextStep, safeImageUrl, STATUS, STATUS_FILTERS } from '../config/match.config';
import { formatINR, formatShort, matchSummary } from '../utils/format';

const PAGE_SIZE = 20;
const GAME_VALUES = GAMES.map((g) => g.value);
const MODE_VALUES = MODE_FILTERS.map((m) => m.value).filter(Boolean);
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const control = 'h-8 border border-line bg-bg px-2 text-xs focus:border-brand focus:outline-none';

const STEP_TONE = {
  brand: 'border-brand/50 bg-brand/10 text-brand',
  warn: 'border-warn/50 bg-warn/10 text-warn',
  muted: 'border-line bg-surface-2 text-muted'
};

/**
 * Matches (GET /app/match): every lobby, newest first, with what to do next
 * on each. Filters live in the URL. On desktop the page fits the screen and
 * the list scrolls inside its box.
 */
export default function MatchesPage() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const get = (k) => params.get(k) ?? '';

  const status = STATUS[get('status')] ? get('status') : '';
  const game = GAME_VALUES.includes(get('game')) ? get('game') : '';
  const mode = MODE_VALUES.includes(get('mode')) ? get('mode') : '';
  const from = DATE.test(get('from')) ? get('from') : '';
  const to = DATE.test(get('to')) ? get('to') : '';
  const page = Math.max(1, Number.parseInt(get('page'), 10) || 1);
  const [flash, setFlash] = useState(() => toFlash(location.state?.flash));
  // "Short of teams" depends on the clock; a minute is precise enough.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);

  const badRange = from && to && from > to;
  // Light polling keeps slot counts fresh while the tab is in view.
  const { data, error, isLoading, isFetching, refetch } = useListMatchesQuery(
    { page, limit: PAGE_SIZE, status, game, mode, fromDate: dayStartIso(from), toDate: dayEndIso(to) },
    { skip: Boolean(badRange), pollingInterval: 30_000, skipPollingIfUnfocused: true }
  );
  const items = data?.items ?? [];
  const total = data?.pagination?.totalDocs ?? 0;
  const filtered = Boolean(status || game || mode || from || to);

  useEffect(() => {
    document.title = `Matches — ${SITE.name} Admin`;
  }, []);

  // Consume the one-time flash (e.g. after a delete) so a refresh doesn't repeat it.
  useEffect(() => {
    if (location.state?.flash) navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
  }, [location, navigate]);

  const update = (patch) => {
    const p = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? p.set(k, String(v)) : p.delete(k)));
    if (!('page' in patch)) p.delete('page');
    setParams(p, { replace: true });
  };

  return (
    <div className="flex flex-col gap-3 lg:h-[calc(100dvh-7rem)] lg:min-h-[28rem]">
      {/* Header */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-2xl leading-none font-bold tracking-wide uppercase">Matches</p>
          <p className="mt-1 text-xs text-muted">
            Create a lobby with its banner, start it with room details, enter results with the standings screenshot, then settle it.
          </p>
        </div>
        <Button to="/admin/matches/new" size="sm">
          <Plus size={16} /> New match
        </Button>
      </div>

      {flash && (
        <div className="shrink-0">
          <Flash flash={flash} onDismiss={() => setFlash(null)} />
        </div>
      )}

      <Panel
        title="Lobbies"
        icon={Swords}
        className="min-h-0 lg:flex-1"
        bodyClassName="flex min-h-0 flex-col"
        right={
          <span className="inline-flex items-center gap-2 text-xs text-muted tabular-nums">
            {isFetching && <Loader2 size={13} className="animate-spin" />}
            {total} found
            <button type="button" onClick={refetch} aria-label="Reload" className="hover:text-brand">
              <RefreshCw size={13} />
            </button>
          </span>
        }
      >
        {/* Filters */}
        <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-line bg-surface-2/40 px-4 py-2.5">
          <ButtonGroup label="Match status" size="sm" options={STATUS_FILTERS} value={status} onChange={(v) => update({ status: v })} />
          <label htmlFor="match-game" className="sr-only">
            Game
          </label>
          <select id="match-game" value={game} onChange={(e) => update({ game: e.target.value })} className={control}>
            <option value="">All games</option>
            {GAMES.map((g) => (
              <option key={g.value} value={g.value}>
                {g.label}
              </option>
            ))}
          </select>
          <label htmlFor="match-mode" className="sr-only">
            Mode
          </label>
          <select id="match-mode" value={mode} onChange={(e) => update({ mode: e.target.value })} className={control}>
            {MODE_FILTERS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
          <span className="flex flex-wrap items-center gap-1 text-xs text-muted">
            <label htmlFor="match-from">Created</label>
            <input id="match-from" type="date" value={from} max={to || undefined} onChange={(e) => update({ from: e.target.value })} className={control} />
            <label htmlFor="match-to">to</label>
            <input id="match-to" type="date" value={to} min={from || undefined} onChange={(e) => update({ to: e.target.value })} className={control} />
          </span>
          {filtered && (
            <button type="button" onClick={() => setParams(new URLSearchParams(), { replace: true })} className="text-xs font-semibold text-muted hover:text-brand">
              Clear all
            </button>
          )}
        </div>

        {/* Column heads (desktop) */}
        <div className="hidden shrink-0 grid-cols-[minmax(0,1fr)_9rem_6rem_7rem_8rem_9.5rem_1.25rem] items-center gap-4 border-b border-line bg-surface-2 px-4 py-2 font-display text-[0.6875rem] font-bold tracking-widest text-muted uppercase xl:grid">
          <span>Match</span>
          <span>Slots</span>
          <span className="text-right">Entry</span>
          <span className="text-right">Prize pool</span>
          <span>Starts</span>
          <span>Status</span>
          <span />
        </div>

        <div className="thin-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain" aria-busy={isFetching}>
          {badRange ? (
            <p className="p-4 text-sm text-brand">The first date must be on or before the second.</p>
          ) : isLoading ? (
            <LoadingState label="Loading matches" className="py-10" />
          ) : error ? (
            <ErrorState error={error} onRetry={refetch} className="py-8" />
          ) : items.length === 0 ? (
            <EmptyState
              icon={Swords}
              title={filtered ? 'No matches found' : 'No matches yet'}
              text={filtered ? 'Nothing matches these filters.' : 'Create the first lobby. Players will see it in the bot.'}
              action={
                !filtered && (
                  <Button to="/admin/matches/new" size="sm">
                    <Plus size={16} /> New match
                  </Button>
                )
              }
              className="py-10"
            />
          ) : (
            <ul className="divide-y divide-line">
              {items.map((m) => (
                <MatchRow key={m._id} m={m} now={now} />
              ))}
            </ul>
          )}
        </div>

        {(data?.pagination?.totalPages ?? 1) > 1 && (
          <div className="shrink-0 border-t border-line px-4 py-2">
            <Pagination pagination={data.pagination} onPage={(n) => update({ page: n > 1 ? n : '' })} disabled={isFetching} noun="matches" />
          </div>
        )}
      </Panel>
    </div>
  );
}

function MatchRow({ m, now }) {
  const step = nextStep(m, now);
  const img = safeImageUrl(m.image?.url);
  return (
    <li>
      <Link
        to={`/admin/matches/${m._id}`}
        className="group grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-2 px-4 py-2.5 transition-colors hover:bg-surface-2/60 xl:grid-cols-[minmax(0,1fr)_9rem_6rem_7rem_8rem_9.5rem_1.25rem] xl:gap-4"
      >
        {/* Match */}
        <span className="col-span-2 flex min-w-0 items-center gap-3 xl:col-span-1">
          <span className="relative aspect-[16/9] w-[4.5rem] shrink-0 overflow-hidden border border-line bg-bg">
            {img ? (
              <StoredImage src={img} className="h-full w-full object-cover" compact />
            ) : (
              <ImageIcon size={16} className="absolute inset-0 m-auto text-muted" />
            )}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-display text-lg leading-tight font-bold tracking-wide uppercase group-hover:text-brand">
              {m.title}
            </span>
            <span className="block truncate text-[0.6875rem] text-muted">
              {matchSummary(m)} · <span className="font-mono">{m.matchId}</span>
            </span>
            <span className="mt-1 flex min-w-0 flex-wrap items-center gap-1 xl:hidden">
              <StatusBadge status={m.status} match={m} />
              {step && step.tone !== 'muted' && <StepChip step={step} />}
            </span>
          </span>
        </span>

        {/* Slots */}
        <span className="col-span-2 xl:col-span-1">
          <SlotsBar filled={m.filledSlots} total={m.totalSlots} />
        </span>

        {/* Money + time (stacked on small screens) */}
        <span className="col-span-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted xl:contents">
          <span className="xl:text-right xl:text-sm">
            <span className="xl:hidden">Entry </span>
            <b className="font-semibold text-fg tabular-nums">{m.entryFee ? formatINR(m.entryFee) : 'Free'}</b>
          </span>
          <span className="xl:text-right xl:text-sm">
            <span className="xl:hidden">Prize </span>
            <b className="font-semibold text-gold tabular-nums">{formatINR(m.prizePool)}</b>
          </span>
          <span className="whitespace-nowrap xl:text-sm">
            <span className="xl:hidden">Starts </span>
            <span className="tabular-nums">{formatShort(m.matchStart)}</span>
          </span>
        </span>

        {/* Status + next step (desktop) */}
        <span className="hidden min-w-0 flex-col items-start gap-1 xl:flex">
          <StatusBadge status={m.status} match={m} />
          {step && step.tone !== 'muted' && <StepChip step={step} />}
        </span>
        <ChevronRight size={18} className="hidden text-muted group-hover:text-brand xl:block" />
      </Link>
    </li>
  );
}

function StepChip({ step }) {
  return (
    <span className={`inline-block max-w-full truncate border px-1.5 py-px text-[0.625rem] font-bold tracking-wide uppercase ${STEP_TONE[step.tone]}`}>
      {step.label}
    </span>
  );
}
