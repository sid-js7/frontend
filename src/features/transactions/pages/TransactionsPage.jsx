import { Loader2, ReceiptText, RefreshCw, Search, Undo2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import MobileBack from '@/features/admin/components/MobileBack';
import { useScrollTopOnPick } from '@/features/admin/hooks/useScrollTopOnPick';
import Pagination from '@/features/admin/components/Pagination';
import Panel from '@/features/admin/components/Panel';
import { EmptyState, ErrorState, LoadingState } from '@/features/admin/components/States';
import { formatShort } from '@/features/matches/utils/format';
import { isObjectId, useListTransactionsQuery } from '@/features/wallets/api/walletsApi';
import { TransactionView } from '@/features/wallets/components/TransactionDialog';
import {
  dayEndIso,
  dayStartIso,
  entryChange,
  EVENT_LABEL,
  EVENT_OPTIONS,
  money,
  ownerLabel,
  signedMoney,
  walletName
} from '@/features/wallets/utils/wallet.util';
import { SITE } from '@/shared/config/site.config';

const PAGE_SIZE = 25;
const control = 'h-8 border border-line bg-bg px-2 text-xs focus:border-brand focus:outline-none';

/** MODEL_REF values a transaction can belong to. */
const REF_OPTIONS = [
  { value: '', label: 'Linked to anything' },
  { value: 'Payment', label: 'Deposits' },
  { value: 'Withdrawal', label: 'Withdrawals' },
  { value: 'Match', label: 'Matches' },
  { value: 'Registration', label: 'Registrations' },
  { value: 'Leaderboard', label: 'Leaderboard teams' },
  { value: 'Referral', label: 'Referrals' },
  { value: 'User', label: 'Players' },
  { value: 'Settlement', label: 'Razorpay settlements' }
];

/** "Find by" → the backend filter it sets (each takes a 24-char id). */
const FIND_BY = [
  { value: 'user', label: 'Player id', param: 'userId' },
  { value: 'wallet', label: 'Wallet id', param: 'walletId' },
  { value: 'ref', label: 'Linked id', param: 'refId' }
];

const EVENT_TONE = {
  deposit: 'bg-up/10 text-up',
  withdrawal: 'bg-brand/10 text-brand',
  withdrawal_payout: 'bg-brand/10 text-brand',
  withdrawal_refund: 'bg-warn/10 text-warn',
  withdrawal_reserve: 'bg-surface-2 text-muted',
  withdrawal_reserve_release: 'bg-surface-2 text-muted',
  settlement: 'bg-up/10 text-up',
  bonus: 'bg-gold/15 text-gold',
  tournament_entry: 'bg-[var(--series-1)]/15 text-[var(--series-1)]',
  tournament_winnings: 'bg-up/10 text-up',
  tournament_refund: 'bg-warn/10 text-warn',
  tournament_forfeit: 'bg-brand/10 text-brand',
  reversal: 'bg-brand/10 text-brand'
};

/**
 * The ledger (GET /app/transaction): every money movement, newest first,
 * with what each one did to every wallet it touched. Filters live in the
 * URL so other pages can link here (?wallet=…, ?user=…, ?ref=…). The picked
 * transaction opens beside the list; on desktop the page fits the screen.
 */
export default function TransactionsPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();

  const get = (k) => params.get(k) ?? '';
  const idParam = (k) => (isObjectId(get(k)) ? get(k) : '');
  const event = EVENT_LABEL[get('event')] ? get('event') : '';
  const refType = REF_OPTIONS.some((o) => o.value === get('refType')) ? get('refType') : '';
  const from = /^\d{4}-\d{2}-\d{2}$/.test(get('from')) ? get('from') : '';
  const to = /^\d{4}-\d{2}-\d{2}$/.test(get('to')) ? get('to') : '';
  const page = Math.max(1, Number.parseInt(get('page'), 10) || 1);
  const selected = idParam('tx') || null;
  useScrollTopOnPick(selected);
  const ids = { user: idParam('user'), wallet: idParam('wallet'), ref: idParam('ref') };
  const activeFind = FIND_BY.find((f) => ids[f.value]);

  const [findBy, setFindBy] = useState(activeFind?.value ?? 'user');
  const [input, setInput] = useState(activeFind ? ids[activeFind.value] : '');
  const [inputError, setInputError] = useState(null);

  const badRange = from && to && from > to;
  const { data, error, isLoading, isFetching, refetch } = useListTransactionsQuery(
    {
      page,
      limit: PAGE_SIZE,
      event,
      refType,
      userId: ids.user,
      walletId: ids.wallet,
      refId: ids.ref,
      from: dayStartIso(from),
      to: dayEndIso(to)
    },
    { skip: Boolean(badRange) }
  );
  const items = data?.items ?? [];
  const total = data?.pagination?.totalDocs ?? 0;
  const filtered = Boolean(event || refType || from || to || ids.user || ids.wallet || ids.ref);

  useEffect(() => {
    document.title = `Transactions — ${SITE.name} Admin`;
  }, []);

  /** Updates URL params; any filter change goes back to page 1. */
  const update = (patch, { keepPage = false } = {}) => {
    const p = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? p.set(k, String(v)) : p.delete(k)));
    if (!keepPage && !('page' in patch)) p.delete('page');
    setParams(p, { replace: true });
  };

  const onFind = (e) => {
    e.preventDefault();
    const v = input.trim();
    if (v && !isObjectId(v)) {
      setInputError('Paste a 24-character id.');
      return;
    }
    setInputError(null);
    update({ user: '', wallet: '', ref: '', [findBy]: v });
  };
  const clearAll = () => {
    setInput('');
    setInputError(null);
    setParams(selected ? new URLSearchParams({ tx: selected }) : new URLSearchParams(), { replace: true });
  };

  return (
    <div className="flex flex-col gap-3 lg:h-[calc(100dvh-7rem)] lg:min-h-[28rem]">
      {/* Header */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-2xl leading-none font-bold tracking-wide uppercase">Ledger</p>
          <p className="mt-1 text-xs text-muted">
            Every money movement as a balanced double-entry transaction. Append-only: mistakes are fixed by a reversal.
          </p>
        </div>
        <form onSubmit={onFind} role="search" className="flex w-full items-center border border-line bg-surface sm:w-[26rem]">
          <label htmlFor="tx-find-by" className="sr-only">
            Find by
          </label>
          <select
            id="tx-find-by"
            value={findBy}
            onChange={(e) => setFindBy(e.target.value)}
            className="h-9 border-r border-line bg-surface-2 px-2 font-display text-xs font-bold tracking-wide uppercase focus:outline-none"
          >
            {FIND_BY.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
          <Search size={14} className="ml-2.5 shrink-0 text-muted" />
          <label htmlFor="tx-find" className="sr-only">
            Id
          </label>
          <input
            id="tx-find"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="24-character id"
            className="h-9 min-w-0 flex-1 bg-transparent px-2 font-mono text-xs focus:outline-none"
          />
          {(ids.user || ids.wallet || ids.ref) && (
            <button
              type="button"
              aria-label="Clear id"
              onClick={() => {
                setInput('');
                update({ user: '', wallet: '', ref: '' });
              }}
              className="grid h-9 w-9 place-items-center text-muted hover:text-brand"
            >
              <X size={14} />
            </button>
          )}
        </form>
      </div>
      {inputError && <p className="-mt-2 shrink-0 text-right text-xs text-brand">{inputError}</p>}

      <div className="grid gap-3 lg:min-h-0 lg:flex-1 lg:grid-cols-12 lg:grid-rows-1">
        {/* List */}
        <Panel
          title="Transactions"
          icon={ReceiptText}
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
            <label htmlFor="tx-event-filter" className="sr-only">
              Event
            </label>
            <select id="tx-event-filter" value={event} onChange={(e) => update({ event: e.target.value })} className={control}>
              {EVENT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <label htmlFor="tx-ref-filter" className="sr-only">
              Linked to
            </label>
            <select id="tx-ref-filter" value={refType} onChange={(e) => update({ refType: e.target.value })} className={control}>
              {REF_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <label className="flex items-center gap-1 text-xs text-muted">
              From
              <input type="date" value={from} max={to || undefined} onChange={(e) => update({ from: e.target.value })} className={control} />
            </label>
            <label className="flex items-center gap-1 text-xs text-muted">
              To
              <input type="date" value={to} min={from || undefined} onChange={(e) => update({ to: e.target.value })} className={control} />
            </label>
            {filtered && (
              <button type="button" onClick={clearAll} className="text-xs font-semibold text-muted hover:text-brand">
                Clear all
              </button>
            )}
          </div>

          {/* Active id filter */}
          {activeFind && (
            <p className="shrink-0 border-b border-line bg-brand/5 px-4 py-1.5 text-xs">
              <span className="text-muted">{activeFind.label}:</span> <span className="font-mono">{ids[activeFind.value]}</span>
            </p>
          )}

          <div className="thin-scroll min-h-0 overscroll-contain flex-1 overflow-y-auto" aria-busy={isFetching}>
            {badRange ? (
              <p className="p-4 text-sm text-brand">“From” must be on or before “To”.</p>
            ) : isLoading ? (
              <LoadingState label="Loading ledger" className="py-10" />
            ) : error ? (
              <ErrorState error={error} onRetry={refetch} className="py-8" />
            ) : items.length === 0 ? (
              <EmptyState
                icon={ReceiptText}
                title="No transactions"
                text={filtered ? 'Nothing matches these filters.' : 'Money movements appear here as soon as they happen.'}
                className="py-10"
              />
            ) : (
              <ul className="divide-y divide-line">
                {items.map((tx) => (
                  <TxRow key={tx._id} tx={tx} on={tx._id === selected} onClick={() => update({ tx: tx._id }, { keepPage: true })} />
                ))}
              </ul>
            )}
          </div>

          {(data?.pagination?.totalPages ?? 1) > 1 && (
            <div className="shrink-0 border-t border-line px-4 py-2">
              <Pagination
                pagination={data.pagination}
                onPage={(p) => update({ page: p > 1 ? p : '' })}
                disabled={isFetching}
                noun="transactions"
              />
            </div>
          )}
        </Panel>

        {selected && <MobileBack onClick={() => update({ tx: '' }, { keepPage: true })} label="All transactions" />}
        {/* Detail */}
        {selected ? (
          <Panel
            title="Transaction"
            icon={ReceiptText}
            className="min-h-80 lg:col-span-5 lg:min-h-0"
            bodyClassName="thin-scroll min-h-0 overscroll-contain overflow-y-auto p-4"
            right={
              <button
                type="button"
                aria-label="Close"
                onClick={() => update({ tx: '' }, { keepPage: true })}
                className="grid h-8 w-8 place-items-center text-muted hover:text-brand"
              >
                <X size={15} />
              </button>
            }
          >
            <TransactionView key={selected} id={selected} onOpenWallet={(id) => navigate(`/admin/wallets?wallet=${id}`)} />
          </Panel>
        ) : (
          <section className="hud flex min-h-60 items-center justify-center border border-line bg-surface max-lg:hidden lg:col-span-5 lg:min-h-0">
            <EmptyState
              icon={ReceiptText}
              title="Pick a transaction"
              text="See every wallet it touched, debit or credit, and what it did to each balance."
            />
          </section>
        )}
      </div>
    </div>
  );
}

/** One ledger row: event, description, the balance effect on each wallet, amount. */
function TxRow({ tx, on, onClick }) {
  const legs = (tx.entries ?? []).map((e) => {
    const w = typeof e.walletId === 'object' && e.walletId ? e.walletId : null;
    return { key: `${w?._id ?? e.walletId}:${e.type}`, w, change: w ? entryChange(e, w.accountType) : null, type: e.type, amount: e.amount };
  });

  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        aria-pressed={on}
        className={`flex w-full gap-3 border-l-2 px-4 py-2.5 text-left transition-colors ${
          on ? 'border-brand bg-brand/5' : 'border-transparent hover:bg-surface-2/60'
        }`}
      >
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span
              className={`shrink-0 px-1.5 py-px font-display text-[0.6875rem] font-bold tracking-widest uppercase ${
                EVENT_TONE[tx.transactionEvent] ?? 'bg-surface-2 text-muted'
              }`}
            >
              {EVENT_LABEL[tx.transactionEvent] ?? tx.transactionEvent}
            </span>
            {tx.reversalOf && <Undo2 size={13} className="shrink-0 text-brand" aria-label="Reversal" />}
            <span className="truncate text-sm">{tx.description}</span>
          </span>
          <span className="mt-1 flex flex-wrap gap-1.5">
            {legs.slice(0, 4).map((l) => (
              <span key={l.key} className="inline-flex max-w-full items-center gap-1 border border-line bg-bg px-1.5 py-px text-[0.6875rem]">
                <span className="truncate text-muted">
                  {l.w ? walletName(l.w) : 'Wallet'}
                  {l.w?.ownerType === 'user' && ` · ${ownerLabel(l.w)}`}
                </span>
                <span
                  className={`shrink-0 font-semibold tabular-nums ${l.change > 0 ? 'text-up' : l.change < 0 ? 'text-brand' : ''}`}
                >
                  {l.change === null ? `${l.type} ${money(l.amount)}` : signedMoney(l.change)}
                </span>
              </span>
            ))}
            {legs.length > 4 && <span className="text-[0.6875rem] text-muted">+{legs.length - 4} more</span>}
          </span>
        </span>
        <span className="shrink-0 text-right">
          <span className="block font-display text-lg leading-tight font-bold tabular-nums">{money(tx.amount)}</span>
          <span className="block text-[0.6875rem] text-muted">{formatShort(tx.createdAt)}</span>
        </span>
      </button>
    </li>
  );
}
