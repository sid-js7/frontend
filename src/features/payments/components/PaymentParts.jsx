import { CheckCircle2, Copy, ExternalLink, Loader2, RefreshCw } from 'lucide-react';
import { useState } from 'react';

import { formatDateTime, formatINR } from '@/features/matches/utils/format';

import { useGetGatewayLinkQuery } from '../api/paymentsApi';
import { ATTEMPT_STATUS, fromUnix, LINK_STATUS, PAYMENT_STATUS, safeGatewayUrl } from '../config/payment.config';

const TONE = {
  up: 'border-up/40 bg-up/10 text-up',
  warn: 'border-warn/40 bg-warn/10 text-warn',
  brand: 'border-brand/60 bg-brand/10 text-brand',
  muted: 'border-line bg-surface-2 text-muted'
};

const badgeCls = 'inline-flex items-center border px-2 py-0.5 font-display text-[0.6875rem] font-bold tracking-widest whitespace-nowrap uppercase';

/** Our deposit status. */
export function PaymentStatusBadge({ status }) {
  const s = PAYMENT_STATUS[status] ?? { label: status ?? 'Unknown', tone: 'muted' };
  return <span className={`${badgeCls} ${TONE[s.tone]}`}>{s.label}</span>;
}

/** Razorpay's link status. */
export function LinkStatusBadge({ status }) {
  const s = LINK_STATUS[status] ?? { label: status ?? 'Unknown', tone: 'muted' };
  return <span className={`${badgeCls} ${TONE[s.tone]}`}>{s.label}</span>;
}

export function CopyText({ value, label, mono = true, wrap = false }) {
  const [done, setDone] = useState(false);
  if (!value) return <span className="text-muted">—</span>;
  return (
    <span className="inline-flex max-w-full min-w-0 items-center gap-1.5">
      <span className={`min-w-0 ${wrap ? 'break-all' : 'truncate'} ${mono ? 'font-mono' : ''}`} title={value}>
        {value}
      </span>
      <button
        type="button"
        aria-label={`Copy ${label}`}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setDone(true);
            setTimeout(() => setDone(false), 1200);
          } catch {
            /* clipboard blocked */
          }
        }}
        className="shrink-0 text-muted hover:text-brand"
      >
        {done ? <CheckCircle2 size={12} className="text-up" /> : <Copy size={12} />}
      </button>
    </span>
  );
}

/**
 * The payment link as Razorpay reports it right now
 * (GET /app/payment/gateway/:linkId): status, amounts, and each payment
 * attempt. Read-only; syncing is done from the deposit.
 */
export function GatewayView({ linkId }) {
  const { data: link, error, isFetching, refetch } = useGetGatewayLinkQuery(linkId, { refetchOnMountOrArgChange: true });

  return (
    <div className="border border-line">
      <div className="flex items-center justify-between gap-3 border-b border-line bg-surface-2/60 px-3 py-2">
        <p className="font-display text-xs font-bold tracking-[0.2em] text-muted uppercase">At Razorpay now</p>
        <button
          type="button"
          onClick={refetch}
          disabled={isFetching}
          aria-label="Ask Razorpay again"
          className="grid h-7 w-7 place-items-center text-muted hover:text-brand disabled:opacity-40"
        >
          {isFetching ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
        </button>
      </div>
      {error ? (
        <p className="px-3 py-3 text-[0.8125rem] text-brand">
          {error.status === 404 ? 'Razorpay has no link with this id.' : (error.message ?? 'Razorpay didn’t answer. Try again.')}
        </p>
      ) : !link ? (
        <p className="flex items-center gap-2 px-3 py-3 text-[0.8125rem] text-muted">
          <Loader2 size={14} className="animate-spin" /> Asking Razorpay…
        </p>
      ) : (
        <GatewayBody link={link} />
      )}
    </div>
  );
}

function GatewayBody({ link }) {
  const url = safeGatewayUrl(link.short_url);
  const attempts = Array.isArray(link.payments) ? link.payments.filter((p) => p && typeof p === 'object') : [];
  const rows = [
    ['Link amount', formatINR(link.amount)],
    ['Amount paid', formatINR(link.amount_paid)],
    ['Created', formatDateTime(fromUnix(link.created_at))],
    ['Expires', formatDateTime(fromUnix(link.expire_by))],
    fromUnix(link.expired_at) && ['Expired', formatDateTime(fromUnix(link.expired_at))],
    fromUnix(link.cancelled_at) && ['Cancelled', formatDateTime(fromUnix(link.cancelled_at))],
    ['Reference', link.reference_id || '—']
  ].filter(Boolean);

  return (
    <div className="space-y-2 px-3 py-2.5 text-[0.8125rem]">
      <div className="flex items-center justify-between gap-2">
        <LinkStatusBadge status={link.status} />
        {url && (
          <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-brand">
            Open link <ExternalLink size={12} />
          </a>
        )}
      </div>
      <dl>
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3 py-0.5">
            <dt className="text-muted">{k}</dt>
            <dd className="truncate text-right font-semibold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      {attempts.length > 0 && (
        <ul className="space-y-1 border-t border-line pt-2">
          {attempts.map((a, i) => (
            <li key={a.payment_id ?? i} className="flex items-center justify-between gap-2 text-xs">
              <span className="truncate font-mono text-muted">{a.payment_id ?? 'attempt'}</span>
              <span className="shrink-0">
                {a.method && <span className="mr-1.5 text-muted uppercase">{a.method}</span>}
                <span className={`font-semibold ${a.status === 'captured' ? 'text-up' : a.status === 'failed' ? 'text-brand' : ''}`}>
                  {ATTEMPT_STATUS[a.status] ?? a.status}
                </span>
                {a.amount != null && <span className="ml-1.5 tabular-nums">{formatINR(a.amount)}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
