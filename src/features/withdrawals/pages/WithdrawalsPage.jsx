import { AlertTriangle, ArrowUpFromLine, CheckCircle2, Hand, Loader2, RefreshCw, Search, ShieldAlert, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, useSearchParams } from 'react-router-dom';

import MobileBack from '@/features/admin/components/MobileBack';
import { useScrollTopOnPick } from '@/features/admin/hooks/useScrollTopOnPick';
import ButtonGroup from '@/features/admin/components/ButtonGroup';
import Flash from '@/features/admin/components/Flash';
import Pagination from '@/features/admin/components/Pagination';
import Panel from '@/features/admin/components/Panel';
import { EmptyState, ErrorState, LoadingState } from '@/features/admin/components/States';
import { selectAdmin } from '@/features/auth/authSlice';
import { useGetDashboardSummaryQuery } from '@/features/dashboard/api/dashboardApi';
import { formatShort } from '@/features/matches/utils/format';
import { dayEndIso, dayStartIso, money } from '@/features/wallets/utils/wallet.util';
import { SITE } from '@/shared/config/site.config';

import { isObjectId, useListWithdrawalsQuery } from '../api/withdrawalsApi';
import WithdrawalDetail from '../components/WithdrawalDetail';
import WithdrawalStatus from '../components/WithdrawalStatus';
import { age, isLate, RISK_FLAG, STATUS_TABS, staffName } from '../config/withdrawal.config';

const PAGE_SIZE = 25;
const control = 'h-8 border border-line bg-bg px-2 text-xs focus:border-brand focus:outline-none';
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const ORDER = [
  { value: 'oldest', label: 'Oldest first' },
  { value: 'newest', label: 'Newest first' }
];
/** Queue tabs read oldest first (who has waited longest); history newest first. */
const defaultOrder = (status) => (status === 'requested' || status === 'processing' ? 'oldest' : 'newest');

/**
 * Withdrawals (GET /app/withdrawal): the payout queue. Players request
 * from the bot and their cash is held at once; an admin claims one, sends
 * the money by UPI, then marks it paid with the bank reference. Filters and
 * the open withdrawal live in the URL (?status=, ?user=, ?mine=1, ?id=).
 */
export default function WithdrawalsPage() {
  const [params, setParams] = useSearchParams();
  const admin = useSelector(selectAdmin);
  const myId = String(admin?._id ?? admin?.id ?? '');
  const get = (k) => params.get(k) ?? '';

  const status = STATUS_TABS.some((t) => t.value === get('status')) ? get('status') : 'requested';
  const order = ORDER.some((o) => o.value === get('order')) ? get('order') : defaultOrder(status);
  const userId = isObjectId(get('user')) ? get('user') : '';
  const mine = get('mine') === '1' && isObjectId(myId);
  const search = get('q').trim().slice(0, 64);
  const from = DATE.test(get('from')) ? get('from') : '';
  const to = DATE.test(get('to')) ? get('to') : '';
  const page = Math.max(1, Number.parseInt(get('page'), 10) || 1);
  const selected = isObjectId(get('id')) ? get('id') : null;
  useScrollTopOnPick(selected);

  const [input, setInput] = useState(search);
  const [flash, setFlash] = useState(null);
  // Ages ("waiting 3h") tick once a minute.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);

  const badRange = from && to && from > to;
  const { data, error, isLoading, isFetching, refetch } = useListWithdrawalsQuery(
    {
      page,
      limit: PAGE_SIZE,
      status: status === 'all' ? undefined : status,
      userId,
      claimedBy: mine ? myId : undefined,
      search,
      order,
      from: dayStartIso(from),
      to: dayEndIso(to)
    },
    { skip: Boolean(badRange), pollingInterval: status === 'requested' || status === 'processing' ? 60_000 : 0 }
  );
  const items = data?.items ?? [];
  const total = data?.pagination?.totalDocs ?? 0;
  const filtered = Boolean(userId || mine || search || from || to);

  useEffect(() => {
    document.title = `Withdrawals — ${SITE.name} Admin`;
  }, []);

  /** Updates URL params; any filter change goes back to page 1. */
  const update = (patch, { keepPage = false } = {}) => {
    const p = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? p.set(k, String(v)) : p.delete(k)));
    if (!keepPage && !('page' in patch)) p.delete('page');
    setParams(p, { replace: true });
  };

  return (
    <div className="flex flex-col gap-3 lg:h-[calc(100dvh-7rem)] lg:min-h-[28rem]">
      {/* Header */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-2xl leading-none font-bold tracking-wide uppercase">Withdrawals</p>
          <p className="mt-1 text-xs text-muted">Claim one, send the money by UPI from the business account, then mark it paid with the bank reference.</p>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            update({ q: input.trim().slice(0, 64) });
          }}
          role="search"
          className="flex w-full items-center border border-line bg-surface sm:w-[22rem]"
        >
          <Search size={14} className="ml-3 shrink-0 text-muted" />
          <label htmlFor="wd-search" className="sr-only">
            Find by UTR or withdrawal id
          </label>
          <input
            id="wd-search"
            value={input}
            maxLength={64}
            onChange={(e) => setInput(e.target.value)}
            placeholder="UTR or withdrawal id"
            className="h-9 min-w-0 flex-1 bg-transparent px-2 font-mono text-sm focus:outline-none"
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

      {/* On phones the queue figures give way to the open withdrawal. */}
      <div className={`shrink-0 ${selected ? 'max-lg:hidden' : ''}`}>
        <QueueStrip onPick={(s) => update({ status: s, order: '' })} />
      </div>

      {flash && (
        <div className="shrink-0">
          <Flash flash={flash} onDismiss={() => setFlash(null)} />
        </div>
      )}

      <div className="grid gap-3 lg:min-h-0 lg:flex-1 lg:grid-cols-12 lg:grid-rows-1">
        {/* List */}
        <Panel
          title="Requests"
          icon={ArrowUpFromLine}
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
          <div className="shrink-0 space-y-2 border-b border-line bg-surface-2/40 px-4 py-2.5">
            <ButtonGroup
              label="Withdrawal status"
              size="sm"
              options={STATUS_TABS}
              value={status}
              onChange={(v) => update({ status: v === 'requested' ? '' : v, order: '' })}
            />
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="wd-order" className="sr-only">
                Order
              </label>
              <select id="wd-order" value={order} onChange={(e) => update({ order: e.target.value })} className={control}>
                {ORDER.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              {isObjectId(myId) && (
                <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 border border-line bg-bg px-2 text-xs">
                  <input type="checkbox" checked={mine} onChange={(e) => update({ mine: e.target.checked ? '1' : '' })} className="accent-brand" />
                  Claimed by me
                </label>
              )}
              <span className="flex flex-wrap items-center gap-1 text-xs text-muted">
                <label htmlFor="wd-from">Requested</label>
                <input id="wd-from" type="date" value={from} max={to || undefined} onChange={(e) => update({ from: e.target.value })} className={control} />
                <label htmlFor="wd-to">to</label>
                <input id="wd-to" type="date" value={to} min={from || undefined} onChange={(e) => update({ to: e.target.value })} className={control} />
              </span>
              {userId && (
                <span className="inline-flex h-8 items-center gap-1 border border-brand/40 bg-brand/5 pl-2 text-xs">
                  <Link to={`/admin/players?id=${userId}`} className="font-semibold hover:text-brand">
                    One player
                  </Link>
                  <button
                    type="button"
                    aria-label="Remove player filter"
                    onClick={() => update({ user: '' })}
                    className="grid h-8 w-7 place-items-center text-muted hover:text-brand"
                  >
                    <X size={13} />
                  </button>
                </span>
              )}
              {filtered && (
                <button
                  type="button"
                  onClick={() => {
                    setInput('');
                    update({ user: '', mine: '', q: '', from: '', to: '' });
                  }}
                  className="text-xs font-semibold text-muted hover:text-brand"
                >
                  Clear filters
                </button>
              )}
            </div>
          </div>

          <div className="thin-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain" aria-busy={isFetching}>
            {badRange ? (
              <p className="p-4 text-sm text-brand">The first date must be on or before the second.</p>
            ) : isLoading ? (
              <LoadingState label="Loading withdrawals" className="py-10" />
            ) : error ? (
              <ErrorState error={error} onRetry={refetch} className="py-8" />
            ) : items.length === 0 ? (
              <EmptyState
                icon={status === 'requested' && !filtered ? CheckCircle2 : ArrowUpFromLine}
                title={status === 'requested' && !filtered ? 'Queue is empty' : 'No withdrawals'}
                text={
                  status === 'requested' && !filtered
                    ? 'Nobody is waiting to be paid. New requests appear here.'
                    : 'Nothing matches these filters.'
                }
                className="py-10"
              />
            ) : (
              <ul className="divide-y divide-line">
                {items.map((w) => (
                  <WithdrawalRow
                    key={w._id}
                    w={w}
                    now={now}
                    myId={myId}
                    showStatus={status === 'all'}
                    on={w._id === selected}
                    onClick={() => update({ id: w._id }, { keepPage: true })}
                  />
                ))}
              </ul>
            )}
          </div>

          {(data?.pagination?.totalPages ?? 1) > 1 && (
            <div className="shrink-0 border-t border-line px-4 py-2">
              <Pagination pagination={data.pagination} onPage={(n) => update({ page: n > 1 ? n : '' })} disabled={isFetching} noun="withdrawals" />
            </div>
          )}
        </Panel>

        {selected && <MobileBack onClick={() => update({ id: '' }, { keepPage: true })} label="All withdrawals" />}
        {/* Detail */}
        <WithdrawalDetail
          key={selected ?? 'none'}
          withdrawalId={selected}
          now={now}
          onFlash={setFlash}
          className={`min-h-80 lg:col-span-5 lg:min-h-0 ${selected ? '' : 'max-lg:hidden'}`}
        />
      </div>
    </div>
  );
}

/**
 * Open-withdrawal totals from the dashboard summary (cached about a
 * minute): waiting, being paid, the platform cash a claim sets aside from,
 * and whether payout hold matches what open withdrawals set aside.
 */
function QueueStrip({ onPick }) {
  const { data: s } = useGetDashboardSummaryQuery({ nonce: 0 });
  const wd = s?.withdrawals;
  if (!wd) return null;

  // A claim sets its amount aside (platform cash → payout cash), so claimed
  // withdrawals are already out of platform cash; only ones claimed before
  // set-asides existed still wait on it.
  const assets = s.balances?.assets ?? {};
  const notSetAside = Math.max(0, (wd.processing?.amount ?? 0) - (assets.payoutCash ?? 0));
  const available = (assets.platformCash ?? 0) - notSetAside;
  const waitingTotal = (wd.requested?.amount ?? 0) + (wd.processing?.amount ?? 0);
  const short = available < (wd.requested?.amount ?? 0);
  const hold = wd.payoutHold;

  return (
    <div className="grid shrink-0 grid-cols-2 gap-2 lg:grid-cols-4">
      <Tile
        onClick={() => onPick('')}
        label="Waiting"
        value={wd.requested.count}
        sub={money(wd.requested.amount)}
        alert={wd.requested.late > 0 ? `${wd.requested.late} waiting over 24h` : null}
      />
      <Tile
        onClick={() => onPick('processing')}
        label="Being paid"
        value={wd.processing.count}
        sub={money(wd.processing.amount)}
        alert={wd.processing.late > 0 ? `${wd.processing.late} claimed over 2h` : null}
        icon={Hand}
      />
      <Tile
        label="Platform cash free"
        value={money(Math.max(available, 0))}
        sub={short ? 'Not enough for the queue' : 'Covers the queue'}
        alert={short ? 'Wait for a settlement or add owner capital' : null}
        to="/admin/wallets"
      />
      <Tile
        label="Payout hold"
        value={money(hold?.wallet ?? 0)}
        sub={hold?.balanced ? `Matches ${money(waitingTotal)} open` : `Off by ${money(hold?.difference ?? 0)}`}
        alert={hold && !hold.balanced ? 'Run a ledger check' : null}
        icon={hold?.balanced ? CheckCircle2 : ShieldAlert}
        to="/admin/wallets"
      />
    </div>
  );
}

function Tile({ label, value, sub, alert, icon: Icon, onClick, to }) {
  const body = (
    <>
      <span className="flex items-center justify-between text-[0.6875rem] tracking-wide text-muted uppercase">
        {label}
        {Icon && <Icon size={13} className={alert ? 'text-warn' : ''} />}
      </span>
      <span className="block font-display text-2xl leading-tight font-bold tabular-nums">{value}</span>
      <span className={`block truncate text-[0.6875rem] ${alert ? 'font-semibold text-warn' : 'text-muted'}`}>{alert ?? sub}</span>
    </>
  );
  const cls = `hud block min-w-0 border bg-surface px-3 py-2 text-left transition-colors hover:border-brand ${alert ? 'border-warn/50' : 'border-line'}`;
  if (to) {
    return (
      <Link to={to} className={cls}>
        {body}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cls}>
        {body}
      </button>
    );
  }
  return <div className={cls}>{body}</div>;
}

function WithdrawalRow({ w, now, myId, showStatus, on, onClick }) {
  const user = w.userId && typeof w.userId === 'object' ? w.userId : null;
  const late = isLate(w, now);
  const open = w.status === 'requested' || w.status === 'processing';
  const claimer = staffName(w.claimedBy);
  const mine = myId && String(w.claimedBy?._id ?? w.claimedBy) === myId;
  const flags = w.riskFlags ?? [];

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
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="truncate font-mono text-sm" title={w.upiName ? `${w.upi} · ${w.upiName}` : w.upi}>
              {w.upi}
            </span>
            {flags.length > 0 && (
              <span
                className="inline-flex shrink-0 items-center gap-0.5 text-[0.6875rem] font-semibold text-warn"
                title={flags.map((f) => RISK_FLAG[f]?.label ?? f).join(', ')}
              >
                <ShieldAlert size={12} /> {flags.length}
              </span>
            )}
            {user?.isBanned && <span className="shrink-0 text-[0.625rem] font-bold text-brand uppercase">banned</span>}
          </span>
          <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[0.6875rem] text-muted">
            <span>{user?.telegramId ? `TG ${user.telegramId}` : 'Player'}</span>
            {w.status === 'processing' && claimer && <span>· {mine ? 'claimed by you' : `claimed by ${claimer}`}</span>}
            {w.status === 'paid' && w.utr && <span className="font-mono">· UTR {w.utr}</span>}
            {open ? (
              <span className={`inline-flex items-center gap-0.5 ${late ? 'font-semibold text-warn' : ''}`}>
                · {late && <AlertTriangle size={11} />} waiting {age(w.createdAt, now)}
              </span>
            ) : (
              <span className="tabular-nums">· {formatShort(w.paidAt ?? w.rejectedAt ?? w.cancelledAt ?? w.createdAt)}</span>
            )}
          </span>
        </span>
        <span className="flex shrink-0 flex-col items-end gap-1">
          <span className="font-display text-lg leading-none font-bold tabular-nums">{money(w.amount)}</span>
          {showStatus && <WithdrawalStatus status={w.status} />}
        </span>
      </button>
    </li>
  );
}
