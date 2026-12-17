import { AtSign, Search, Send, Users, UserX, X } from 'lucide-react';
import { useState } from 'react';

import ButtonGroup from '@/features/admin/components/ButtonGroup';
import Pagination from '@/features/admin/components/Pagination';
import Panel from '@/features/admin/components/Panel';
import { EmptyState, ErrorState, LoadingState } from '@/features/admin/components/States';

import { useListRegistrationsQuery } from '../api/matchesApi';
import { REGISTRATION_FILTERS, TELEGRAM_ID_MAX } from '../config/match.config';
import { formatINR, formatShort } from '../utils/format';

const PAGE_SIZE = 25;
// MATCH_REGISTRATION_STATUS: active teams are `paid` (even free entries); cancelled ones `refund`;
// teams disqualified on the leaderboard `forfeited` once the match is completed or voided (no refund).
const isActive = (r) => r.status === 'paid';
const isForfeited = (r) => r.status === 'forfeited';
const paidOf = (r) => r.totalAmount || (r.cashAmount ?? 0) + (r.bonusAmount ?? 0);

const badge = 'border px-1.5 py-px font-display text-[0.6875rem] font-bold tracking-widest uppercase';
const toolBtn =
  'inline-flex h-8 shrink-0 items-center gap-1.5 border border-line px-2.5 font-display text-xs font-bold tracking-wide uppercase transition-colors hover:border-brand hover:text-brand disabled:pointer-events-none disabled:opacity-40';

/**
 * Teams registered for a match (GET /app/register?match=…), in a box that
 * scrolls on its own. Filter by status or look up one Telegram ID.
 *
 * - `canResend`: rows can be picked to resend room details
 *   (`onResend(ids, clear)`), or `onResendByTelegram()` to type ids.
 * - `canCancelTeam`: open match → cancel + refund a team; cancelled match →
 *   refund a team left active (`onCancelTeam(registration)`).
 */
export default function RegistrationsPanel({
  matchId,
  matchStatus,
  canResend,
  onResend,
  onResendByTelegram,
  canCancelTeam = false,
  onCancelTeam,
  className = ''
}) {
  const leftoverMode = matchStatus === 'cancelled';
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [telegramId, setTelegramId] = useState('');
  const [selected, setSelected] = useState(() => new Set());

  const { data, error, isLoading, isFetching, refetch } = useListRegistrationsQuery({
    matchId,
    page,
    limit: PAGE_SIZE,
    status,
    telegramId
  });
  const items = data?.items ?? [];
  const total = data?.pagination?.totalDocs ?? 0;
  const selectable = canResend ? items.filter(isActive) : [];
  const allOnPage = selectable.length > 0 && selectable.every((r) => selected.has(r._id));
  const filtered = Boolean(status || telegramId);

  // Selection is per view, so a resend never reaches rows you can't see.
  const resetView = (fn) => {
    setSelected(new Set());
    setPage(1);
    fn();
  };
  const toggle = (id) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const toggleAll = () =>
    setSelected((s) => {
      const n = new Set(s);
      selectable.forEach((r) => (allOnPage ? n.delete(r._id) : n.add(r._id)));
      return n;
    });

  const onSearch = (e) => {
    e.preventDefault();
    resetView(() => setTelegramId(search.trim()));
  };

  return (
    <Panel
      title="Teams"
      icon={Users}
      className={className}
      bodyClassName="flex min-h-0 flex-col"
      right={
        <span className="font-display text-sm font-bold tracking-wide text-muted tabular-nums">
          {isLoading ? '' : `${total}${filtered ? ' found' : ''}`}
        </span>
      }
    >
      {/* Toolbar */}
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-line bg-surface-2/40 px-4 py-2.5">
        <ButtonGroup
          size="sm"
          label="Registration status"
          options={REGISTRATION_FILTERS}
          value={status}
          onChange={(v) => resetView(() => setStatus(v))}
        />
        <form onSubmit={onSearch} role="search" className="flex min-w-0 flex-1 items-center border border-line bg-bg sm:max-w-56">
          <Search size={14} className="ml-2.5 shrink-0 text-muted" />
          <label htmlFor="reg-telegram" className="sr-only">
            Find by Telegram ID
          </label>
          <input
            id="reg-telegram"
            value={search}
            maxLength={TELEGRAM_ID_MAX}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Telegram ID"
            className="h-8 min-w-0 flex-1 bg-transparent px-2 font-mono text-sm focus:outline-none"
          />
          {telegramId && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setSearch('');
                resetView(() => setTelegramId(''));
              }}
              className="grid h-8 w-8 place-items-center text-muted hover:text-brand"
            >
              <X size={14} />
            </button>
          )}
        </form>
        {canResend && (
          <div className="ml-auto flex gap-2">
            <button type="button" onClick={onResendByTelegram} className={toolBtn} title="Resend room details to Telegram IDs">
              <AtSign size={13} /> By ID
            </button>
            <button
              type="button"
              disabled={selected.size === 0}
              onClick={() => onResend([...selected], () => setSelected(new Set()))}
              className={toolBtn}
            >
              <Send size={13} /> Resend{selected.size ? ` (${selected.size})` : ''}
            </button>
          </div>
        )}
      </div>

      {/* List: scrolls inside the box */}
      <div className="thin-scroll min-h-0 flex-1 overflow-y-auto" aria-busy={isFetching}>
        {isLoading ? (
          <LoadingState label="Loading teams" className="py-10" />
        ) : error ? (
          <ErrorState error={error} onRetry={refetch} className="py-8" />
        ) : items.length === 0 ? (
          <EmptyState
            icon={Users}
            title={filtered ? 'No teams found' : 'No teams yet'}
            text={filtered ? 'Try another filter or Telegram ID.' : 'Registrations from the Telegram bot appear here.'}
            className="py-10"
          />
        ) : (
          <>
            {canResend && selectable.length > 0 && (
              <label className="sticky top-0 z-10 flex items-center gap-3 border-b border-line bg-surface px-4 py-2 text-xs">
                <input type="checkbox" checked={allOnPage} onChange={toggleAll} className="h-4 w-4 accent-[var(--brand)]" />
                <span className="text-muted">Select every active team on this page</span>
              </label>
            )}
            <ul className="divide-y divide-line">
              {items.map((r) => (
                <TeamItem
                  key={r._id}
                  r={r}
                  leftoverMode={leftoverMode}
                  selectable={canResend}
                  selected={selected.has(r._id)}
                  onToggle={() => toggle(r._id)}
                  canCancel={canCancelTeam && isActive(r)}
                  onCancel={() => onCancelTeam?.(r)}
                />
              ))}
            </ul>
          </>
        )}
      </div>

      {total > PAGE_SIZE && (
        <div className="shrink-0 border-t border-line px-4 py-2">
          <Pagination
            pagination={data?.pagination}
            onPage={(p) => {
              setSelected(new Set());
              setPage(p);
            }}
            disabled={isFetching}
            noun="teams"
          />
        </div>
      )}
    </Panel>
  );
}

function TeamItem({ r, leftoverMode, selectable, selected, onToggle, canCancel, onCancel }) {
  const active = isActive(r);
  const forfeited = isForfeited(r);
  const paid = paidOf(r);
  const players = r.gameProfile?.players ?? [];

  return (
    <li className={`flex gap-3 px-4 py-3 transition-colors ${selected ? 'bg-brand/5' : 'hover:bg-surface-2/50'}`}>
      {selectable && (
        <input
          type="checkbox"
          aria-label={`Select slot ${r.slot}`}
          checked={selected}
          onChange={onToggle}
          disabled={!active}
          className="mt-2.5 h-4 w-4 shrink-0 accent-[var(--brand)] disabled:opacity-30"
        />
      )}
      <span
        className={`grid h-9 w-9 shrink-0 -skew-x-6 place-items-center font-display text-lg font-bold ${
          active ? 'bg-surface-2 text-fg' : 'bg-surface-2/50 text-muted line-through'
        }`}
      >
        {r.slot}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <p className="truncate font-display text-lg leading-none font-bold tracking-wide uppercase">
            {r.gameProfile?.teamName || `Slot ${r.slot}`}
          </p>
          {active && leftoverMode ? (
            <span className={`${badge} border-warn/50 bg-warn/10 text-warn`}>{paid > 0 ? 'Not refunded' : 'Still active'}</span>
          ) : active ? (
            <span className={`${badge} border-up/40 bg-up/10 text-up`}>{paid > 0 ? 'Paid' : 'Joined'}</span>
          ) : forfeited ? (
            <span className={`${badge} border-brand/60 bg-brand/10 text-brand`} title="Disqualified on the leaderboard: the entry fee was not refunded">
              Forfeited
            </span>
          ) : (
            <span className={`${badge} border-line bg-surface-2 text-muted`}>{paid > 0 ? 'Refunded' : 'Cancelled'}</span>
          )}
        </div>

        <ul className="mt-1.5 flex flex-wrap gap-1.5">
          {players.map((p) => (
            <li key={p.id} className="max-w-full truncate border border-line bg-bg px-2 py-0.5 text-xs">
              <span className="font-semibold text-fg">{p.name}</span> <span className="font-mono text-muted">{p.id}</span>
            </li>
          ))}
        </ul>

        <p className="mt-1.5 text-[0.6875rem] break-all text-muted">
          TG <span className="font-mono">{r.telegramId}</span> · <span className="font-mono">{r.id}</span> · joined {formatShort(r.createdAt)}
          {r.refundAt && ` · ${paid > 0 ? 'refunded' : 'cancelled'} ${formatShort(r.refundAt)}`}
          {r.forfeitedAt && ` · disqualified, ${paid > 0 ? 'fee forfeited' : 'forfeited'} ${formatShort(r.forfeitedAt)}`}
        </p>
        {!active && r.cancelReason && (
          <p className="mt-1 text-xs break-words text-fg/80">
            <span className="text-muted">Reason:</span> {r.cancelReason}
          </p>
        )}
      </div>

      <div className="flex shrink-0 flex-col items-end gap-1.5 text-right">
        <p className={`font-semibold tabular-nums ${forfeited && paid ? 'text-brand line-through decoration-1' : ''}`}>{paid ? formatINR(paid) : 'Free'}</p>
        {r.bonusAmount > 0 && <p className="-mt-1 text-[0.6875rem] text-muted">{formatINR(r.bonusAmount)} bonus</p>}
        {canCancel && (
          <button type="button" onClick={onCancel} className={toolBtn}>
            <UserX size={13} />
            {leftoverMode && paid > 0 ? 'Refund' : 'Cancel'}
          </button>
        )}
      </div>
    </li>
  );
}
