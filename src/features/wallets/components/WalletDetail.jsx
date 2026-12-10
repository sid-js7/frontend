import { AlertOctagon, CheckCircle2, Copy, History, Loader2, ScanSearch, Undo2, Wallet } from 'lucide-react';
import { useState } from 'react';

import Pagination from '@/features/admin/components/Pagination';
import Panel from '@/features/admin/components/Panel';
import { EmptyState, ErrorState, LoadingState } from '@/features/admin/components/States';
import { formatShort } from '@/features/matches/utils/format';

import { useGetWalletQuery, useGetWalletTransactionsQuery, useLazyVerifyWalletQuery } from '../api/walletsApi';
import {
  ACCOUNT_LABEL,
  dayEndIso,
  dayStartIso,
  entryChange,
  EVENT_LABEL,
  EVENT_OPTIONS,
  money,
  ownerLabel,
  signedMoney,
  WALLET_TYPE_HINT,
  walletName
} from '../utils/wallet.util';

const PAGE_SIZE = 25;
const control = 'h-8 border border-line bg-bg px-2 text-xs focus:border-brand focus:outline-none';

/** What a transaction did to this wallet (sum of its entries on it). */
function changeFor(tx, walletId, accountType) {
  return (tx.entries ?? [])
    .filter((e) => String(typeof e.walletId === 'object' ? e.walletId?._id : e.walletId) === String(walletId))
    .reduce((sum, e) => sum + entryChange(e, accountType), 0);
}

/**
 * One wallet: balance and totals, a check against its ledger entries, and
 * its transaction history in a box that scrolls on its own.
 */
export default function WalletDetail({ walletId, onOpenTransaction, className = '' }) {
  const { data: w, error, isLoading, refetch } = useGetWalletQuery(walletId, { skip: !walletId });
  const [event, setEvent] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [verify, verifyQ] = useLazyVerifyWalletQuery();

  const txQ = useGetWalletTransactionsQuery(
    { id: walletId, page, limit: PAGE_SIZE, event, from: dayStartIso(from), to: dayEndIso(to) },
    { skip: !walletId }
  );
  const items = txQ.data?.items ?? [];
  const badRange = from && to && from > to;

  if (!walletId) {
    return (
      <section className={`hud flex items-center justify-center border border-line bg-surface ${className}`}>
        <EmptyState icon={Wallet} title="Pick a wallet" text="Choose a platform wallet above or a player wallet from the list to see its history." />
      </section>
    );
  }

  const filter = (fn) => {
    setPage(1);
    fn();
  };
  const v = verifyQ.data && verifyQ.originalArgs === walletId ? verifyQ.data : null;

  return (
    <Panel
      title={w ? walletName(w) : 'Wallet'}
      icon={Wallet}
      className={className}
      bodyClassName="flex min-h-0 flex-col"
      right={
        w && (
          <button
            type="button"
            onClick={() => verify(walletId)}
            disabled={verifyQ.isFetching}
            className="inline-flex h-8 items-center gap-1.5 border border-line px-2.5 font-display text-xs font-bold tracking-wide uppercase transition-colors hover:border-brand hover:text-brand disabled:opacity-40"
            title="Compare the stored balance with the sum of its ledger entries"
          >
            {verifyQ.isFetching ? <Loader2 size={13} className="animate-spin" /> : <ScanSearch size={13} />} Verify
          </button>
        )
      }
    >
      {isLoading ? (
        <LoadingState label="Loading wallet" className="py-10" />
      ) : error ? (
        <ErrorState error={error} onRetry={refetch} className="py-8" />
      ) : w ? (
        <>
          {/* Summary */}
          <div className="shrink-0 space-y-3 border-b border-line p-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[0.6875rem] font-semibold tracking-wider text-muted uppercase">Balance</p>
                <p className={`font-display text-4xl leading-none font-extrabold tabular-nums ${w.balance < 0 ? 'text-brand' : ''}`}>
                  {money(w.balance)}
                </p>
                <p className="mt-1 truncate text-xs text-muted">
                  {ownerLabel(w)} · {ACCOUNT_LABEL[w.accountType] ?? w.accountType} · {WALLET_TYPE_HINT[w.walletType] ?? ''}
                </p>
              </div>
              <dl className="flex gap-5 text-right text-xs">
                <Fig label="Debits" value={money(w.totalDebit)} />
                <Fig label="Credits" value={money(w.totalCredit)} />
                <div>
                  <dt className="text-muted">Status</dt>
                  <dd className={`font-semibold uppercase ${w.status === 'blocked' ? 'text-brand' : 'text-up'}`}>{w.status}</dd>
                </div>
              </dl>
            </div>
            <p className="flex items-center gap-1.5 text-[0.6875rem] text-muted">
              <span className="font-mono">{w._id}</span>
              <CopyButton value={w._id} />
            </p>

            {verifyQ.error && verifyQ.originalArgs === walletId && (
              <p className="text-xs text-brand">{verifyQ.error.message ?? 'Could not verify this wallet.'}</p>
            )}
            {v && (
              <div className={`border-l-2 px-3 py-2 text-[0.8125rem] ${v.consistent ? 'border-up bg-up/10' : 'border-brand bg-brand/10'}`}>
                <p className="flex items-center gap-1.5 font-semibold">
                  {v.consistent ? <CheckCircle2 size={15} className="text-up" /> : <AlertOctagon size={15} className="text-brand" />}
                  {v.consistent
                    ? `Matches its ${v.ledger.entries} ledger entries.`
                    : `Off by ${money(v.difference.balance)} against its ${v.ledger.entries} ledger entries.`}
                </p>
                {!v.consistent && (
                  <dl className="mt-1 grid grid-cols-3 gap-2 text-xs tabular-nums">
                    <Fig label="Stored" value={money(v.stored.balance)} />
                    <Fig label="From ledger" value={money(v.ledger.balance)} />
                    <Fig label="Difference" value={money(v.difference.balance)} />
                  </dl>
                )}
              </div>
            )}
          </div>

          {/* History filters */}
          <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-line bg-surface-2/40 px-4 py-2">
            <History size={14} className="text-brand" />
            <label htmlFor="tx-event" className="sr-only">
              Event
            </label>
            <select id="tx-event" value={event} onChange={(e) => filter(() => setEvent(e.target.value))} className={control}>
              {EVENT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <label className="flex items-center gap-1 text-xs text-muted">
              From
              <input type="date" value={from} max={to || undefined} onChange={(e) => filter(() => setFrom(e.target.value))} className={control} />
            </label>
            <label className="flex items-center gap-1 text-xs text-muted">
              To
              <input type="date" value={to} min={from || undefined} onChange={(e) => filter(() => setTo(e.target.value))} className={control} />
            </label>
            {(event || from || to) && (
              <button
                type="button"
                onClick={() =>
                  filter(() => {
                    setEvent('');
                    setFrom('');
                    setTo('');
                  })
                }
                className="text-xs font-semibold text-muted hover:text-brand"
              >
                Clear
              </button>
            )}
            <span className="ml-auto text-xs text-muted tabular-nums">{txQ.data?.pagination?.totalDocs ?? 0} transactions</span>
          </div>

          {/* History list */}
          <div className="thin-scroll min-h-0 overscroll-contain flex-1 overflow-y-auto" aria-busy={txQ.isFetching}>
            {badRange ? (
              <p className="p-4 text-sm text-brand">“From” must be on or before “To”.</p>
            ) : txQ.isLoading ? (
              <LoadingState label="Loading history" className="py-10" />
            ) : txQ.error ? (
              <ErrorState error={txQ.error} onRetry={txQ.refetch} className="py-8" />
            ) : items.length === 0 ? (
              <EmptyState icon={History} title="No transactions" text="Nothing has moved through this wallet for these filters." className="py-10" />
            ) : (
              <ul className="divide-y divide-line">
                {items.map((tx) => {
                  const change = changeFor(tx, w._id, w.accountType);
                  return (
                    <li key={tx._id}>
                      <button
                        type="button"
                        onClick={() => onOpenTransaction(tx._id)}
                        className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-surface-2/60"
                      >
                        <span
                          className={`grid h-8 w-8 shrink-0 -skew-x-6 place-items-center text-xs font-bold ${
                            change >= 0 ? 'bg-up/10 text-up' : 'bg-brand/10 text-brand'
                          }`}
                        >
                          {tx.reversalOf ? <Undo2 size={14} /> : change >= 0 ? '+' : '−'}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">{EVENT_LABEL[tx.transactionEvent] ?? tx.transactionEvent}</span>
                          <span className="block truncate text-xs text-muted">{tx.description}</span>
                        </span>
                        <span className="shrink-0 text-right">
                          <span className={`block font-semibold tabular-nums ${change > 0 ? 'text-up' : change < 0 ? 'text-brand' : ''}`}>
                            {signedMoney(change)}
                          </span>
                          <span className="block text-[0.6875rem] text-muted">{formatShort(tx.createdAt)}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {(txQ.data?.pagination?.totalPages ?? 1) > 1 && (
            <div className="shrink-0 border-t border-line px-4 py-2">
              <Pagination pagination={txQ.data.pagination} onPage={setPage} disabled={txQ.isFetching} noun="transactions" />
            </div>
          )}
        </>
      ) : null}
    </Panel>
  );
}

function Fig({ label, value }) {
  return (
    <div>
      <dt className="text-muted">{label}</dt>
      <dd className="font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

function CopyButton({ value }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      aria-label="Copy wallet id"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setDone(true);
          setTimeout(() => setDone(false), 1200);
        } catch {
          /* clipboard blocked */
        }
      }}
      className="text-muted hover:text-brand"
    >
      {done ? <CheckCircle2 size={12} className="text-up" /> : <Copy size={12} />}
    </button>
  );
}
