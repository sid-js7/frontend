import { ArrowRight, Clock, Gift, Loader2, RefreshCw, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import MobileBack from '@/features/admin/components/MobileBack';
import { useScrollTopOnPick } from '@/features/admin/hooks/useScrollTopOnPick';
import ButtonGroup from '@/features/admin/components/ButtonGroup';
import Flash from '@/features/admin/components/Flash';
import Pagination from '@/features/admin/components/Pagination';
import Panel from '@/features/admin/components/Panel';
import { EmptyState, ErrorState, LoadingState } from '@/features/admin/components/States';
import { formatShort } from '@/features/matches/utils/format';
import { playerName } from '@/features/players/utils/player.util';
import { dayEndIso, dayStartIso, money } from '@/features/wallets/utils/wallet.util';
import { SITE } from '@/shared/config/site.config';

import { isObjectId, useListReferralsQuery } from '../api/referralsApi';
import ReferralDetail from '../components/ReferralDetail';
import ReferralStatus from '../components/ReferralStatus';
import { STATUS_FILTERS } from '../config/referral.config';

const PAGE_SIZE = 25;
const control = 'h-8 border border-line bg-bg px-2 text-xs focus:border-brand focus:outline-none';
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const DAY = 86_400_000;

/** "3d left" / "5h left" / "overdue" for a pending deadline. */
function dueText(at, now) {
  const ms = new Date(at).getTime() - now;
  if (!Number.isFinite(ms)) return null;
  if (ms <= 0) return { text: 'Overdue', warn: true };
  return ms >= DAY ? { text: `${Math.floor(ms / DAY)}d left`, warn: ms < 2 * DAY } : { text: `${Math.ceil(ms / 3_600_000)}h left`, warn: true };
}

/**
 * Referrals (GET /app/referral): who invited whom, the bonus reward and
 * whether it was paid. Pending ones can be settled or rejected from the
 * detail panel. Filters and the open referral live in the URL
 * (?referrer=, ?referee=, ?status=, ?id=) so the players page links here.
 */
export default function ReferralsPage() {
  const [params, setParams] = useSearchParams();
  const get = (k) => params.get(k) ?? '';

  const status = STATUS_FILTERS.some((f) => f.value === get('status')) ? get('status') : '';
  const referrerId = isObjectId(get('referrer')) ? get('referrer') : '';
  const refereeId = isObjectId(get('referee')) ? get('referee') : '';
  const from = DATE.test(get('from')) ? get('from') : '';
  const to = DATE.test(get('to')) ? get('to') : '';
  const page = Math.max(1, Number.parseInt(get('page'), 10) || 1);
  const selected = isObjectId(get('id')) ? get('id') : null;
  useScrollTopOnPick(selected);

  const [flash, setFlash] = useState(null);
  // One clock per visit is enough for "3d left" labels.
  const [now] = useState(() => Date.now());

  const badRange = from && to && from > to;
  const { data, error, isLoading, isFetching, refetch } = useListReferralsQuery(
    { page, limit: PAGE_SIZE, status, referrerId, refereeId, from: dayStartIso(from), to: dayEndIso(to) },
    { skip: Boolean(badRange) }
  );
  const items = data?.items ?? [];
  const total = data?.pagination?.totalDocs ?? 0;
  const filtered = Boolean(status || referrerId || refereeId || from || to);

  // Name for the "Invited by …" chip, taken from a loaded row.
  const playerFilter = referrerId || refereeId;
  const filterUser = items.map((r) => (referrerId ? r.referrer : r.referee)).find((u) => u && u._id === playerFilter);

  useEffect(() => {
    document.title = `Referrals — ${SITE.name} Admin`;
  }, []);

  const update = (patch, { keepPage = false } = {}) => {
    const p = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? p.set(k, String(v)) : p.delete(k)));
    if (!keepPage && !('page' in patch)) p.delete('page');
    setParams(p, { replace: true });
  };

  return (
    <div className="flex flex-col gap-3 lg:h-[calc(100dvh-7rem)] lg:min-h-[28rem]">
      {/* Header */}
      <div className="flex shrink-0 flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-2xl leading-none font-bold tracking-wide uppercase">Referrals</p>
          <p className="mt-1 text-xs text-muted">
            A player who joins with someone’s code earns that person a bonus once they deposit ₹50 or more before the deadline. Smaller deposits don’t count.
          </p>
        </div>
        <ButtonGroup label="Referral status" options={STATUS_FILTERS} value={status} onChange={(v) => update({ status: v })} />
      </div>

      {flash && (
        <div className="shrink-0">
          <Flash flash={flash} onDismiss={() => setFlash(null)} />
        </div>
      )}

      <div className="grid gap-3 lg:min-h-0 lg:flex-1 lg:grid-cols-12 lg:grid-rows-1">
        {/* List */}
        <Panel
          title="Referrals"
          icon={Gift}
          className={`min-h-0 lg:col-span-7 ${selected ? 'max-lg:hidden' : ''}`}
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
            <span className="flex flex-wrap items-center gap-1 text-xs text-muted">
              <label htmlFor="ref-from">Joined</label>
              <input
                id="ref-from"
                type="date"
                value={from}
                max={to || undefined}
                onChange={(e) => update({ from: e.target.value })}
                className={control}
              />
              <label htmlFor="ref-to">to</label>
              <input id="ref-to" type="date" value={to} min={from || undefined} onChange={(e) => update({ to: e.target.value })} className={control} />
            </span>
            {playerFilter && (
              <span className="inline-flex h-8 items-center gap-1.5 border border-brand/40 bg-brand/5 pl-2 text-xs">
                <span className="text-muted">{referrerId ? 'Invited by' : 'Invited'}</span>
                <Link to={`/admin/players?id=${playerFilter}`} className="max-w-40 truncate font-semibold hover:text-brand">
                  {playerName(filterUser) ?? `…${playerFilter.slice(-6)}`}
                </Link>
                <button
                  type="button"
                  aria-label="Remove player filter"
                  onClick={() => update({ referrer: '', referee: '' })}
                  className="grid h-8 w-7 place-items-center text-muted hover:text-brand"
                >
                  <X size={13} />
                </button>
              </span>
            )}
            {filtered && (
              <button
                type="button"
                onClick={() => setParams(selected ? new URLSearchParams({ id: selected }) : new URLSearchParams(), { replace: true })}
                className="text-xs font-semibold text-muted hover:text-brand"
              >
                Clear all
              </button>
            )}
          </div>

          <div className="thin-scroll min-h-0 overscroll-contain flex-1 overflow-y-auto" aria-busy={isFetching}>
            {badRange ? (
              <p className="p-4 text-sm text-brand">The first date must be on or before the second.</p>
            ) : isLoading ? (
              <LoadingState label="Loading referrals" className="py-10" />
            ) : error ? (
              <ErrorState error={error} onRetry={refetch} className="py-8" />
            ) : items.length === 0 ? (
              <EmptyState
                icon={Gift}
                title="No referrals"
                text={filtered ? 'Nothing matches these filters.' : 'They appear when someone joins with a referral code.'}
                className="py-10"
              />
            ) : (
              <ul className="divide-y divide-line">
                {items.map((r) => (
                  <ReferralRow key={r._id} r={r} now={now} on={r._id === selected} onClick={() => update({ id: r._id }, { keepPage: true })} />
                ))}
              </ul>
            )}
          </div>

          {(data?.pagination?.totalPages ?? 1) > 1 && (
            <div className="shrink-0 border-t border-line px-4 py-2">
              <Pagination pagination={data.pagination} onPage={(n) => update({ page: n > 1 ? n : '' })} disabled={isFetching} noun="referrals" />
            </div>
          )}
        </Panel>

        {selected && <MobileBack onClick={() => update({ id: '' }, { keepPage: true })} label="All referrals" />}
        {/* Detail */}
        <ReferralDetail
          key={selected ?? 'none'}
          referralId={selected}
          onFlash={setFlash}
          className={`min-h-80 lg:col-span-5 lg:min-h-0 ${selected ? '' : 'max-lg:hidden'}`}
        />
      </div>
    </div>
  );
}

function ReferralRow({ r, now, on, onClick }) {
  const due = r.status === 'pending' ? dueText(r.expiresAt, now) : null;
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
        <span className="min-w-0 flex-1">
          <span className="flex min-w-0 items-center gap-1.5 text-sm">
            <span className="truncate font-semibold">{playerName(r.referrer) ?? 'Player'}</span>
            <ArrowRight size={13} className="shrink-0 text-muted" />
            <span className="truncate">{playerName(r.referee) ?? 'Player'}</span>
          </span>
          <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[0.6875rem] text-muted">
            <span className="font-mono">{r.referralCode}</span>
            <span className="tabular-nums">joined {formatShort(r.createdAt)}</span>
            {due && (
              <span className={`inline-flex items-center gap-0.5 ${due.warn ? 'text-warn' : ''}`}>
                <Clock size={11} /> {due.text}
              </span>
            )}
          </span>
        </span>
        <span className="flex shrink-0 flex-col items-end gap-1">
          <span className="font-display text-base leading-none font-bold tabular-nums">{money(r.rewardAmount)}</span>
          <ReferralStatus status={r.status} />
        </span>
      </button>
    </li>
  );
}
