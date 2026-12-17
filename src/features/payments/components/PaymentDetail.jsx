import { AlertTriangle, BadgeCheck, Ban, Banknote, Globe, Loader2, ReceiptText, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { useSelector } from 'react-redux';

import Panel from '@/features/admin/components/Panel';
import { selectAdmin } from '@/features/auth/authSlice';
import { EmptyState, ErrorState, LoadingState } from '@/features/admin/components/States';
import { formatDateTime, formatINR } from '@/features/matches/utils/format';

import { useGetPaymentQuery, useSyncPaymentMutation } from '../api/paymentsApi';
import { CREDIT_SOURCE, PAYMENT_STATUS, playerName, safeGatewayUrl, SYNCABLE } from '../config/payment.config';
import { syncFlash } from '../utils/syncFlash';
import { CopyText, GatewayView, PaymentStatusBadge } from './PaymentParts';
import ReviewDialog from './ReviewDialog';

/**
 * One deposit (GET /app/payment/:id): money, the player, Razorpay ids, what
 * happened when, and "Check with Razorpay" (POST /:id/sync), which credits
 * it if Razorpay says paid. Safe to repeat: a credited deposit stays as is.
 * A deposit held for manual review is resolved here with Credit or Reject
 * (POST /:id/review), each re-checked with Razorpay by the backend.
 */
export default function PaymentDetail({ paymentId, onFlash, onOpenTransaction, className = '' }) {
  const { data: p, error, isLoading, isFetching, refetch } = useGetPaymentQuery(paymentId, { skip: !paymentId });
  const [sync, syncState] = useSyncPaymentMutation();
  const [showGateway, setShowGateway] = useState(false);
  // 'credit' | 'reject' while the review dialog is open.
  const [review, setReview] = useState(null);
  const me = useSelector(selectAdmin);

  if (!paymentId) {
    return (
      <section className={`hud flex items-center justify-center border border-line bg-surface ${className}`}>
        <EmptyState icon={Banknote} title="Pick a deposit" text="Select a deposit from the list to see its details and check it with Razorpay." />
      </section>
    );
  }

  const onSync = async () => {
    try {
      const res = await sync(paymentId).unwrap();
      onFlash(syncFlash(res));
    } catch (e) {
      onFlash({ tone: 'warn', text: e?.message ?? 'Couldn’t reach Razorpay. Try again.' });
    }
  };

  const user = p?.userId && typeof p.userId === 'object' ? p.userId : null;
  const name = playerName(user);
  const url = safeGatewayUrl(p?.paymentLinkUrl);
  const syncable = p && SYNCABLE.includes(p.status);
  const inReview = p?.status === 'manual_review';
  const reviewerId = p?.reviewedBy ? String(p.reviewedBy?._id ?? p.reviewedBy) : null;
  const reviewer = reviewerId && reviewerId === String(me?.id ?? me?._id ?? '') ? 'you' : null;

  const timeline = p
    ? [
        ['Created', p.createdAt],
        ['Link expires', p.expiresBy],
        ['Paid at Razorpay', p.capturedAt],
        // An admin credit with a review note was a review decision, not a sync.
        ['Credited', p.creditedAt, p.reviewNote && p.creditSource === 'admin' ? 'Admin review' : p.creditSource ? (CREDIT_SOURCE[p.creditSource] ?? p.creditSource) : null],
        ['Expired', p.expiredAt],
        ['Cancelled', p.cancelledAt],
        ['Failed', p.failedAt],
        ['Rejected after review', p.rejectedAt],
        ['Last checked with Razorpay', p.gatewayCheckedAt]
      ].filter(([, at]) => at)
    : [];

  return (
    <Panel
      title="Deposit"
      icon={Banknote}
      className={className}
      bodyClassName="thin-scroll min-h-0 overscroll-contain overflow-y-auto p-4"
      right={
        <button
          type="button"
          onClick={refetch}
          disabled={isFetching}
          aria-label="Reload deposit"
          className="grid h-8 w-8 place-items-center border border-line text-muted hover:border-brand hover:text-brand disabled:opacity-40"
        >
          <RefreshCw size={14} className={isFetching ? 'animate-spin' : ''} />
        </button>
      }
    >
      {isLoading ? (
        <LoadingState label="Loading deposit" className="py-10" />
      ) : error ? (
        <ErrorState error={error} onRetry={refetch} className="py-8" />
      ) : p ? (
        <div className="space-y-4 text-[0.8125rem]">
          {/* Amount + status */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-display text-4xl leading-none font-extrabold tabular-nums">{formatINR(p.amount)}</p>
              <p className="mt-1 truncate text-xs text-muted">
                {name ?? 'Player'}
                {user?.telegramId && <> · TG <span className="font-mono">{user.telegramId}</span></>}
                {p.method && <> · {p.method.toUpperCase()}</>}
              </p>
            </div>
            <PaymentStatusBadge status={p.status} />
          </div>
          <p className="text-xs text-muted">{PAYMENT_STATUS[p.status]?.text}</p>

          {(p.reviewReason || p.failureReason) && (
            <p className="flex items-start gap-2 border-l-2 border-warn bg-warn/10 px-3 py-2">
              <AlertTriangle size={15} className="mt-0.5 shrink-0 text-warn" />
              <span className="break-words">
                {p.reviewReason && p.status !== 'manual_review' && <span className="text-muted">Held for review: </span>}
                {p.reviewReason || p.failureReason}
              </span>
            </p>
          )}

          {p.reviewNote && (
            <div className={`border-l-2 px-3 py-2 ${p.status === 'rejected' ? 'border-brand bg-brand/5' : 'border-up bg-up/10'}`}>
              <p className="text-xs text-muted">
                {p.status === 'rejected' ? 'Rejected' : 'Credited'} after review
                {p.reviewedAt && <> · {formatDateTime(p.reviewedAt)}</>}
                {reviewerId && (
                  <>
                    {' '}
                    · by {reviewer ?? <span className="font-mono">admin {reviewerId.slice(-6)}</span>}
                  </>
                )}
              </p>
              <p className="mt-0.5 break-words">{p.reviewNote}</p>
            </div>
          )}

          {inReview && (
            <div className="space-y-2 border border-brand/60 bg-brand/5 p-3">
              <p className="font-display text-xs font-bold tracking-[0.2em] text-brand uppercase">Resolve the review</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setReview('credit')}
                  className="brand-gradient inline-flex h-10 items-center justify-center gap-2 font-display text-sm font-bold tracking-wide text-white uppercase"
                >
                  <BadgeCheck size={16} /> Credit
                </button>
                <button
                  type="button"
                  onClick={() => setReview('reject')}
                  className="inline-flex h-10 items-center justify-center gap-2 border border-line font-display text-sm font-bold tracking-wide uppercase hover:border-brand hover:text-brand"
                >
                  <Ban size={16} /> Reject
                </button>
              </div>
              <p className="text-xs text-muted">
                Both ask Razorpay again first. Credit works only if Razorpay now confirms the full payment; Reject only if it
                doesn’t. Refund any money Razorpay took before rejecting.
              </p>
            </div>
          )}

          {/* Action */}
          <div className="border border-line bg-surface-2/40 p-3">
            <button
              type="button"
              onClick={onSync}
              disabled={syncState.isLoading}
              className={`inline-flex h-10 w-full items-center justify-center gap-2 font-display text-sm font-bold tracking-wide uppercase transition-colors disabled:opacity-50 ${
                syncable ? 'brand-gradient text-white' : 'border border-line hover:border-brand hover:text-brand'
              }`}
            >
              {syncState.isLoading ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />} Check with Razorpay
            </button>
            <p className="mt-2 text-xs text-muted">
              {p.status === 'paid'
                ? 'Already credited. Checking again changes nothing.'
                : p.status === 'rejected'
                  ? 'Rejected after review: it stays unpaid whatever Razorpay says. Checking only refreshes what Razorpay reports.'
                  : inReview
                    ? 'Held for review: checking never credits it. Use Credit or Reject above.'
                    : 'Asks Razorpay now. If it was paid, the player’s cash wallet is credited and they are told on Telegram. Safe to repeat.'}
            </p>
          </div>

          {/* Money */}
          <dl className="divide-y divide-line border-y border-line">
            <Line label="Paid by player" value={formatINR(p.amount)} />
            <Line label={`Gateway fee${p.tax ? ` (incl. ${formatINR(p.tax)} GST)` : ''}`} value={p.status === 'paid' ? `− ${formatINR(p.fee)}` : '—'} />
            <Line label="Reached the platform" value={p.net != null ? formatINR(p.net) : '—'} strong />
          </dl>

          {/* Ids */}
          <dl className="space-y-1">
            <IdLine label="Deposit id" value={p._id} />
            <IdLine label="Razorpay link" value={p.paymentEventId} />
            <IdLine label="Razorpay payment" value={p.gatewayPaymentId} />
            <div className="flex items-center justify-between gap-3">
              <dt className="shrink-0 text-muted">Ledger entry</dt>
              <dd className="min-w-0">
                {p.transactionId ? (
                  <button
                    type="button"
                    onClick={() => onOpenTransaction(String(p.transactionId?._id ?? p.transactionId))}
                    className="inline-flex items-center gap-1 text-xs font-semibold hover:text-brand"
                  >
                    <ReceiptText size={13} /> View transaction
                  </button>
                ) : (
                  <span className="text-muted">—</span>
                )}
              </dd>
            </div>
            {url && (
              <div className="flex items-center justify-between gap-3">
                <dt className="shrink-0 text-muted">Payment link</dt>
                <dd className="min-w-0">
                  <a href={url} target="_blank" rel="noopener noreferrer" className="block truncate text-xs font-semibold hover:text-brand">
                    {url}
                  </a>
                </dd>
              </div>
            )}
          </dl>

          {/* Timeline */}
          <ol className="relative space-y-2 border-l border-line pl-4">
            {timeline.map(([label, at, sub]) => (
              <li key={label} className="relative">
                <span className="absolute top-1.5 -left-[1.3rem] h-2 w-2 rotate-45 bg-brand" />
                <p className="flex justify-between gap-3">
                  <span className="font-semibold">{label}</span>
                  <span className="text-right text-muted tabular-nums">{formatDateTime(at)}</span>
                </p>
                {sub && <p className="text-xs text-muted">via {sub}</p>}
              </li>
            ))}
          </ol>

          {p.paymentEventId &&
            (showGateway ? (
              <GatewayView linkId={p.paymentEventId} />
            ) : (
              <button
                type="button"
                onClick={() => setShowGateway(true)}
                className="inline-flex h-9 w-full items-center justify-center gap-1.5 border border-dashed border-line text-xs font-semibold text-muted hover:border-brand hover:text-brand"
              >
                <Globe size={14} /> Show the link as Razorpay sees it
              </button>
            ))}
          {review && (
            <ReviewDialog
              key={review}
              payment={p}
              decision={review}
              open
              onClose={() => setReview(null)}
              onDone={(flash) => {
                setReview(null);
                onFlash(flash);
              }}
            />
          )}
        </div>
      ) : null}
    </Panel>
  );
}

function Line({ label, value, strong = false }) {
  return (
    <div className="flex justify-between gap-3 py-1.5">
      <dt className="text-muted">{label}</dt>
      <dd className={`tabular-nums ${strong ? 'font-display text-base font-bold' : 'font-semibold'}`}>{value}</dd>
    </div>
  );
}

function IdLine({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd className="min-w-0 text-xs">
        <CopyText value={value} label={label.toLowerCase()} />
      </dd>
    </div>
  );
}
