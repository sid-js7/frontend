import { Banknote, Globe, Loader2, RefreshCw, Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import MobileBack from '@/features/admin/components/MobileBack';
import { useScrollTopOnPick } from '@/features/admin/hooks/useScrollTopOnPick';
import ButtonGroup from '@/features/admin/components/ButtonGroup';
import Flash from '@/features/admin/components/Flash';
import Pagination from '@/features/admin/components/Pagination';
import Panel from '@/features/admin/components/Panel';
import { EmptyState, ErrorState, LoadingState } from '@/features/admin/components/States';
import { formatINR, formatShort } from '@/features/matches/utils/format';
import TransactionDialog from '@/features/wallets/components/TransactionDialog';
import { dayEndIso, dayStartIso } from '@/features/wallets/utils/wallet.util';
import { SITE } from '@/shared/config/site.config';

import { isObjectId, useListPaymentsQuery, useSyncGatewayLinkMutation } from '../api/paymentsApi';
import PaymentDetail from '../components/PaymentDetail';
import { GatewayView, PaymentStatusBadge } from '../components/PaymentParts';
import { DEPOSIT_LIMITS, extractLinkId, LINK_ID_REGEX, LINK_TTL_MINUTES, playerName, STATUS_FILTERS } from '../config/payment.config';
import { syncFlash } from '../utils/syncFlash';

const PAGE_SIZE = 25;
const control = 'h-8 border border-line bg-bg px-2 text-xs focus:border-brand focus:outline-none';
const rupees = (paise) => `₹${(paise / 100).toLocaleString('en-IN')}`;

/** A pasted URL / log line → the id the backend searches by (deposit id, plink_…, pay_…). */
function toSearch(text) {
  const t = String(text ?? '').trim();
  if (!t) return '';
  if (/plink_/.test(t)) return extractLinkId(t);
  const pay = t.match(/pay_[A-Za-z0-9]{6,32}/);
  return pay ? pay[0] : t;
}

/**
 * Deposits (GET /app/payment). Players pay through Razorpay links the bot
 * creates; the webhook credits them and a reconcile job catches misses. Here
 * an admin finds any deposit, sees its money and history, and asks Razorpay
 * again ("sync"), which credits it if it was paid.
 *
 * On desktop the page fits the screen: the list and the deposit scroll in
 * their own boxes.
 */
export default function PaymentsPage() {
  const [params, setParams] = useSearchParams();
  const selected = isObjectId(params.get('id')) ? params.get('id') : null;

  const [status, setStatus] = useState(() => (STATUS_FILTERS.some((f) => f.value === params.get('status')) ? params.get('status') : ''));
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [flash, setFlash] = useState(null);
  const [txId, setTxId] = useState(null);

  const badRange = from && to && from > to;
  const { data, error, isLoading, isFetching, refetch } = useListPaymentsQuery(
    { page, limit: PAGE_SIZE, status, search, from: dayStartIso(from), to: dayEndIso(to) },
    { skip: Boolean(badRange), pollingInterval: 30_000, skipPollingIfUnfocused: true }
  );
  const items = data?.items ?? [];
  const total = data?.pagination?.totalDocs ?? 0;
  useScrollTopOnPick(selected);

  useEffect(() => {
    document.title = `Payments — ${SITE.name} Admin`;
  }, []);

  const select = (id) => {
    const p = new URLSearchParams(params);
    if (id) p.set('id', id);
    else p.delete('id');
    setParams(p, { replace: true });
  };
  const filter = (fn) => {
    setPage(1);
    fn();
  };
  const onSearch = (e) => {
    e.preventDefault();
    const s = toSearch(input);
    setInput(s);
    filter(() => setSearch(s));
  };

  // A searched Razorpay link we have no deposit for: look it up at Razorpay instead.
  const orphanLink = search && LINK_ID_REGEX.test(search) && !isLoading && !error && items.length === 0 ? search : null;
  // A single hit opens straight away.
  useEffect(() => {
    if (search && items.length === 1 && items[0]._id !== selected) select(items[0]._id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, items]);

  return (
    <div className="flex flex-col gap-3 lg:h-[calc(100dvh-7rem)] lg:min-h-[28rem]">
      {/* Header */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-2xl leading-none font-bold tracking-wide uppercase">Deposits</p>
          <p className="mt-1 text-xs text-muted">
            Razorpay links from the bot: {rupees(DEPOSIT_LIMITS.minSingle)}–{rupees(DEPOSIT_LIMITS.maxSingle)} each, up to{' '}
            {rupees(DEPOSIT_LIMITS.maxDaily)} a day, links valid {LINK_TTL_MINUTES} min.
          </p>
        </div>
        <form onSubmit={onSearch} role="search" className="flex w-full items-center border border-line bg-surface sm:w-80">
          <Search size={15} className="ml-3 shrink-0 text-muted" />
          <label htmlFor="pay-search" className="sr-only">
            Find a deposit
          </label>
          <input
            id="pay-search"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Deposit id, plink_… or pay_…"
            className="h-9 min-w-0 flex-1 bg-transparent px-2 font-mono text-sm focus:outline-none"
          />
          {search && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setInput('');
                filter(() => setSearch(''));
              }}
              className="grid h-9 w-9 place-items-center text-muted hover:text-brand"
            >
              <X size={15} />
            </button>
          )}
        </form>
      </div>

      <Flash flash={flash} onDismiss={() => setFlash(null)} />

      <div className="grid gap-3 lg:min-h-0 lg:flex-1 lg:grid-cols-12 lg:grid-rows-1">
        {/* List */}
        <Panel
          title="All deposits"
          icon={Banknote}
          className={`min-h-0 lg:col-span-7 ${selected && !orphanLink ? 'max-lg:hidden' : ''}`}
          bodyClassName="flex min-h-0 flex-col"
          right={
            <span className="inline-flex items-center gap-2 text-xs text-muted tabular-nums">
              {isFetching && <Loader2 size={13} className="animate-spin" />}
              {total} found
              <button type="button" onClick={refetch} aria-label="Reload" className="text-muted hover:text-brand">
                <RefreshCw size={13} />
              </button>
            </span>
          }
        >
          <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-line bg-surface-2/40 px-4 py-2.5">
            <div className="thin-scroll max-w-full overflow-x-auto">
              <ButtonGroup size="sm" label="Deposit status" options={STATUS_FILTERS} value={status} onChange={(v) => filter(() => setStatus(v))} />
            </div>
            <label className="flex items-center gap-1 text-xs text-muted">
              From
              <input type="date" value={from} max={to || undefined} onChange={(e) => filter(() => setFrom(e.target.value))} className={control} />
            </label>
            <label className="flex items-center gap-1 text-xs text-muted">
              To
              <input type="date" value={to} min={from || undefined} onChange={(e) => filter(() => setTo(e.target.value))} className={control} />
            </label>
            {(from || to) && (
              <button
                type="button"
                onClick={() =>
                  filter(() => {
                    setFrom('');
                    setTo('');
                  })
                }
                className="text-xs font-semibold text-muted hover:text-brand"
              >
                Clear dates
              </button>
            )}
          </div>

          {/* Column heads */}
          <div className="hidden shrink-0 grid-cols-[minmax(0,1fr)_6.5rem_7.5rem_6rem] gap-3 border-b border-line px-4 py-1.5 font-display text-[0.6875rem] font-bold tracking-widest text-muted uppercase sm:grid">
            <span>Player</span>
            <span className="text-right">Amount</span>
            <span>Status</span>
            <span className="text-right">Created</span>
          </div>

          <div className="thin-scroll min-h-0 overscroll-contain flex-1 overflow-y-auto" aria-busy={isFetching}>
            {badRange ? (
              <p className="p-4 text-sm text-brand">“From” must be on or before “To”.</p>
            ) : isLoading ? (
              <LoadingState label="Loading deposits" className="py-10" />
            ) : error ? (
              <ErrorState error={error} onRetry={refetch} className="py-8" />
            ) : items.length === 0 ? (
              <EmptyState
                icon={Banknote}
                title="No deposits"
                text={
                  orphanLink
                    ? 'No deposit uses this link. Its Razorpay status is shown on the right.'
                    : search
                      ? 'Nothing matches that id exactly.'
                      : 'No deposits for these filters.'
                }
                className="py-10"
              />
            ) : (
              <ul className="divide-y divide-line">
                {items.map((p) => {
                  const on = p._id === selected;
                  const user = p.userId && typeof p.userId === 'object' ? p.userId : null;
                  return (
                    <li key={p._id}>
                      <button
                        type="button"
                        onClick={() => select(p._id)}
                        aria-pressed={on}
                        className={`grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 border-l-2 px-4 py-2.5 text-left transition-colors sm:grid-cols-[minmax(0,1fr)_6.5rem_7.5rem_6rem] ${
                          on ? 'border-brand bg-brand/5' : 'border-transparent hover:bg-surface-2/60'
                        }`}
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold">{playerName(user) ?? 'Player'}</span>
                          <span className="block truncate text-[0.6875rem] text-muted">
                            {user?.telegramId ? `TG ${user.telegramId}` : ''}
                            {p.method ? ` · ${p.method.toUpperCase()}` : ''}
                            {p.paymentEventId ? ` · ${p.paymentEventId}` : ''}
                          </span>
                        </span>
                        <span className="text-right font-semibold tabular-nums">{formatINR(p.amount)}</span>
                        <span className="col-span-2 sm:col-span-1">
                          <PaymentStatusBadge status={p.status} />
                        </span>
                        <span className="hidden text-right text-xs text-muted sm:block">{formatShort(p.createdAt)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {(data?.pagination?.totalPages ?? 1) > 1 && (
            <div className="shrink-0 border-t border-line px-4 py-2">
              <Pagination pagination={data.pagination} onPage={setPage} disabled={isFetching} noun="deposits" />
            </div>
          )}
        </Panel>

        {selected && !orphanLink && <MobileBack onClick={() => select(null)} label="All deposits" />}
        {/* Detail (or a Razorpay link we have no deposit for) */}
        {orphanLink ? (
          <OrphanLink
            key={orphanLink}
            linkId={orphanLink}
            onFlash={setFlash}
            onFound={(id) => {
              refetch();
              select(id);
            }}
            className="min-h-0 lg:col-span-5"
          />
        ) : (
          <PaymentDetail
            key={selected ?? 'none'}
            paymentId={selected}
            onFlash={setFlash}
            onOpenTransaction={setTxId}
            className={`min-h-80 lg:col-span-5 lg:min-h-0 ${selected ? '' : 'max-lg:hidden'}`}
          />
        )}
      </div>

      {txId && <TransactionDialog id={txId} onClose={() => setTxId(null)} />}
    </div>
  );
}

/** A Razorpay link id with no deposit here: show Razorpay's view and offer a sync by link id. */
function OrphanLink({ linkId, onFlash, onFound, className }) {
  const [sync, { isLoading }] = useSyncGatewayLinkMutation();
  const onSync = async () => {
    try {
      const res = await sync(linkId).unwrap();
      onFlash(syncFlash(res));
      if (res?.payment?._id) onFound(res.payment._id);
    } catch (e) {
      onFlash({ tone: 'warn', text: e?.message ?? 'Couldn’t reach Razorpay. Try again.' });
    }
  };
  return (
    <Panel title="Razorpay link" icon={Globe} className={className} bodyClassName="thin-scroll min-h-0 overscroll-contain space-y-3 overflow-y-auto p-4">
      <p className="text-[0.8125rem] text-muted">
        No deposit here has <span className="font-mono text-fg">{linkId}</span> saved. Its reference may still point at one of our
        deposits: syncing matches it and credits it if Razorpay says paid.
      </p>
      <GatewayView linkId={linkId} />
      <button
        type="button"
        onClick={onSync}
        disabled={isLoading}
        className="brand-gradient inline-flex h-10 w-full items-center justify-center gap-2 font-display text-sm font-bold tracking-wide text-white uppercase disabled:opacity-50"
      >
        {isLoading ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />} Sync this link
      </button>
    </Panel>
  );
}
