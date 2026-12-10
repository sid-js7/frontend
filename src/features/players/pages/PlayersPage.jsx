import { BadgeCheck, Loader2, RefreshCw, Search, Users, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import MobileBack from '@/features/admin/components/MobileBack';
import { useScrollTopOnPick } from '@/features/admin/hooks/useScrollTopOnPick';
import ButtonGroup from '@/features/admin/components/ButtonGroup';
import Flash from '@/features/admin/components/Flash';
import Pagination from '@/features/admin/components/Pagination';
import Panel from '@/features/admin/components/Panel';
import { EmptyState, ErrorState, LoadingState } from '@/features/admin/components/States';
import { formatShort } from '@/features/matches/utils/format';
import { dayEndIso, dayStartIso } from '@/features/wallets/utils/wallet.util';
import { SITE } from '@/shared/config/site.config';

import { isObjectId, useListPlayersQuery } from '../api/playersApi';
import PlayerDetail from '../components/PlayerDetail';
import { playerHandle, playerInitials, playerName } from '../utils/player.util';

const PAGE_SIZE = 25;
const control = 'h-8 border border-line bg-bg px-2 text-xs focus:border-brand focus:outline-none';
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const BAN_FILTERS = [
  { value: '', label: 'All' },
  { value: 'false', label: 'Active' },
  { value: 'true', label: 'Banned' }
];
const VERIFIED_FILTERS = [
  { value: '', label: 'Any email' },
  { value: 'true', label: 'Email verified' },
  { value: 'false', label: 'Not verified' }
];

/**
 * Players (GET /app/user): search by name, @username, Telegram id or email,
 * filter by ban / email / join date, and open one beside the list. Filters
 * and the open player live in the URL (?id=…), so other pages can link here.
 */
export default function PlayersPage() {
  const [params, setParams] = useSearchParams();
  const get = (k) => params.get(k) ?? '';

  const search = get('q').trim().slice(0, 100);
  const banned = ['true', 'false'].includes(get('banned')) ? get('banned') : '';
  const verified = ['true', 'false'].includes(get('verified')) ? get('verified') : '';
  const from = DATE.test(get('from')) ? get('from') : '';
  const to = DATE.test(get('to')) ? get('to') : '';
  const page = Math.max(1, Number.parseInt(get('page'), 10) || 1);
  const selected = isObjectId(get('id')) ? get('id') : null;

  const [input, setInput] = useState(search);
  const [flash, setFlash] = useState(null);

  const badRange = from && to && from > to;
  const { data, error, isLoading, isFetching, refetch } = useListPlayersQuery(
    { page, limit: PAGE_SIZE, search, banned, verified, from: dayStartIso(from), to: dayEndIso(to) },
    { skip: Boolean(badRange) }
  );
  const items = data?.items ?? [];
  const total = data?.pagination?.totalDocs ?? 0;
  const filtered = Boolean(search || banned || verified || from || to);
  useScrollTopOnPick(selected);

  useEffect(() => {
    document.title = `Players — ${SITE.name} Admin`;
  }, []);

  /** Updates URL params; any filter change goes back to page 1. */
  const update = (patch, { keepPage = false } = {}) => {
    const p = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? p.set(k, String(v)) : p.delete(k)));
    if (!keepPage && !('page' in patch)) p.delete('page');
    setParams(p, { replace: true });
  };

  const onSearch = (e) => {
    e.preventDefault();
    update({ q: input.trim().slice(0, 100) });
  };

  return (
    <div className="flex flex-col gap-3 lg:h-[calc(100dvh-7rem)] lg:min-h-[28rem]">
      {/* Header */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-2xl leading-none font-bold tracking-wide uppercase">Players</p>
          <p className="mt-1 text-xs text-muted">Telegram accounts that use the bot. Look one up, check their money and history, ban or unban.</p>
        </div>
        <form onSubmit={onSearch} role="search" className="flex w-full items-center border border-line bg-surface sm:w-[24rem]">
          <Search size={14} className="ml-3 shrink-0 text-muted" />
          <label htmlFor="player-search" className="sr-only">
            Search players
          </label>
          <input
            id="player-search"
            value={input}
            maxLength={100}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Name, @username, Telegram id or email"
            className="h-9 min-w-0 flex-1 bg-transparent px-2 text-sm focus:outline-none"
          />
          {search && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setInput('');
                update({ q: '' });
              }}
              className="grid h-9 w-9 place-items-center text-muted hover:text-brand"
            >
              <X size={14} />
            </button>
          )}
        </form>
      </div>

      {flash && (
        <div className="shrink-0">
          <Flash flash={flash} onDismiss={() => setFlash(null)} />
        </div>
      )}

      <div className="grid gap-3 lg:min-h-0 lg:flex-1 lg:grid-cols-12 lg:grid-rows-1">
        {/* List */}
        <Panel
          title="Players"
          icon={Users}
          className={`min-h-0 lg:col-span-5 ${selected ? 'max-lg:hidden' : ''}`}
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
            <ButtonGroup label="Account status" size="sm" options={BAN_FILTERS} value={banned} onChange={(v) => update({ banned: v })} />
            <label htmlFor="player-verified" className="sr-only">
              Email
            </label>
            <select id="player-verified" value={verified} onChange={(e) => update({ verified: e.target.value })} className={control}>
              {VERIFIED_FILTERS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <span className="flex flex-wrap items-center gap-1 text-xs text-muted">
              <label htmlFor="player-from">Joined</label>
              <input
                id="player-from"
                type="date"
                value={from}
                max={to || undefined}
                onChange={(e) => update({ from: e.target.value })}
                className={control}
                aria-label="Joined from"
              />
              <label htmlFor="player-to">to</label>
              <input id="player-to" type="date" value={to} min={from || undefined} onChange={(e) => update({ to: e.target.value })} className={control} />
            </span>
            {filtered && (
              <button
                type="button"
                onClick={() => {
                  setInput('');
                  setParams(selected ? new URLSearchParams({ id: selected }) : new URLSearchParams(), { replace: true });
                }}
                className="text-xs font-semibold text-muted hover:text-brand"
              >
                Clear all
              </button>
            )}
          </div>

          <div className="thin-scroll min-h-0 overscroll-contain flex-1 overflow-y-auto" aria-busy={isFetching}>
            {badRange ? (
              <p className="p-4 text-sm text-brand">The first join date must be on or before the second.</p>
            ) : isLoading ? (
              <LoadingState label="Loading players" className="py-10" />
            ) : error ? (
              <ErrorState error={error} onRetry={refetch} className="py-8" />
            ) : items.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No players"
                text={filtered ? 'Nobody matches. Names match from the start; ids and emails must be exact.' : 'Players appear once they start the bot.'}
                className="py-10"
              />
            ) : (
              <ul className="divide-y divide-line">
                {items.map((p) => (
                  <PlayerRow key={p._id} player={p} on={p._id === selected} onClick={() => update({ id: p._id }, { keepPage: true })} />
                ))}
              </ul>
            )}
          </div>

          {(data?.pagination?.totalPages ?? 1) > 1 && (
            <div className="shrink-0 border-t border-line px-4 py-2">
              <Pagination pagination={data.pagination} onPage={(n) => update({ page: n > 1 ? n : '' })} disabled={isFetching} noun="players" />
            </div>
          )}
        </Panel>

        {selected && <MobileBack onClick={() => update({ id: '' }, { keepPage: true })} label="All players" />}
        {/* Detail */}
        <PlayerDetail
          key={selected ?? 'none'}
          playerId={selected}
          onFlash={setFlash}
          className={`min-h-80 lg:col-span-7 lg:min-h-0 ${selected ? '' : 'max-lg:hidden'}`}
        />
      </div>
    </div>
  );
}

function PlayerRow({ player: p, on, onClick }) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        aria-pressed={on}
        className={`flex w-full items-center gap-3 border-l-2 px-4 py-2.5 text-left transition-colors ${
          on ? 'border-brand bg-brand/5' : 'border-transparent hover:bg-surface-2/60'
        }`}
      >
        <span
          className={`grid h-9 w-9 shrink-0 place-items-center font-display text-sm font-bold ${
            p.isBanned ? 'bg-brand/15 text-brand' : 'bg-surface-2 text-fg'
          }`}
        >
          {playerInitials(p)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className="truncate text-sm font-semibold">{playerName(p) ?? 'Player'}</span>
            {p.isVerified && <BadgeCheck size={13} className="shrink-0 text-up" aria-label="Email verified" />}
            {p.isBanned && (
              <span className="shrink-0 border border-brand/40 bg-brand/10 px-1 font-display text-[0.625rem] font-bold tracking-widest text-brand uppercase">
                Banned
              </span>
            )}
          </span>
          <span className="block truncate text-[0.6875rem] text-muted">
            {[playerHandle(p), `TG ${p.telegramId}`].filter(Boolean).join(' · ')}
          </span>
        </span>
        <span className="shrink-0 text-right text-[0.6875rem] text-muted">
          <span className="block">Joined</span>
          <span className="tabular-nums">{formatShort(p.createdAt)}</span>
        </span>
      </button>
    </li>
  );
}
