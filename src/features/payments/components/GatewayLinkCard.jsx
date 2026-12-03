import { CheckCircle2, Copy, ExternalLink, Loader2, RefreshCw, WalletCards } from 'lucide-react';
import { useState } from 'react';

import Panel from '@/features/admin/components/Panel';
import { formatDateTime, formatINR } from '@/features/matches/utils/format';
import Button from '@/shared/components/ui/Button';

import { ATTEMPT_STATUS, fromUnix, LINK_STATUS, safeGatewayUrl } from '../config/payment.config';

const TONE = {
  up: 'border-up/40 bg-up/10 text-up',
  warn: 'border-warn/40 bg-warn/10 text-warn',
  muted: 'border-line bg-surface-2 text-muted'
};

export function LinkStatusBadge({ status }) {
  const s = LINK_STATUS[status] ?? { label: status ?? 'Unknown', tone: 'muted' };
  return (
    <span
      className={`inline-flex items-center border px-2 py-0.5 font-display text-xs font-bold tracking-widest whitespace-nowrap uppercase ${TONE[s.tone]}`}
    >
      {s.label}
    </span>
  );
}

/** "98765 43210" → "••••••3210": enough to match a player, no more. */
const maskPhone = (v) => {
  const digits = String(v ?? '').replace(/\D/g, '');
  return digits.length >= 4 ? `••••••${digits.slice(-4)}` : '—';
};

/**
 * A Razorpay payment link as the gateway reports it, plus what an admin can
 * do about it. `onCredit` is offered only for paid links.
 */
export default function GatewayLinkCard({ link, onRefresh, refreshing, onCredit }) {
  const status = link.status;
  const created = fromUnix(link.created_at);
  const expireBy = fromUnix(link.expire_by);
  const expiredAt = fromUnix(link.expired_at);
  const cancelledAt = fromUnix(link.cancelled_at);
  const shortUrl = safeGatewayUrl(link.short_url);
  const attempts = Array.isArray(link.payments) ? link.payments.filter((p) => p && typeof p === 'object') : [];

  return (
    <Panel
      title="Gateway status"
      icon={WalletCards}
      right={
        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          aria-label="Check Razorpay again"
          className="grid h-9 w-9 shrink-0 place-items-center border border-line text-muted transition-colors hover:border-brand hover:text-brand disabled:opacity-40"
        >
          {refreshing ? <Loader2 size={15} className="animate-spin" /> : <RefreshCw size={15} />}
        </button>
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <LinkStatusBadge status={status} />
        <CopyText value={link.id} label="Copy link ID" />
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-4">
        <Tile label="Amount">{formatINR(link.amount)}</Tile>
        <Tile label="Paid" tone={link.amount_paid > 0 ? 'text-up' : 'text-fg'}>
          {formatINR(link.amount_paid)}
        </Tile>
        <Tile label="Created">{formatDateTime(created)}</Tile>
        {cancelledAt ? (
          <Tile label="Cancelled">{formatDateTime(cancelledAt)}</Tile>
        ) : expiredAt ? (
          <Tile label="Expired">{formatDateTime(expiredAt)}</Tile>
        ) : (
          <Tile label="Expires">{formatDateTime(expireBy)}</Tile>
        )}
      </dl>

      <dl className="mt-5 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
        <Row label="Our reference">
          <CopyText value={link.reference_id} label="Copy reference" />
        </Row>
        <Row label="Telegram ID">
          <CopyText value={link.notes?.telegramId} label="Copy Telegram ID" />
        </Row>
        <Row label="Player user ID">
          <CopyText value={link.notes?.userId} label="Copy user ID" />
        </Row>
        <Row label="Phone on link">
          <span className="font-mono">{maskPhone(link.customer?.contact)}</span>
        </Row>
      </dl>

      {attempts.length > 0 && (
        <div className="mt-5">
          <p className="font-display text-xs font-bold tracking-widest text-muted uppercase">Payment attempts</p>
          <ul className="mt-2 divide-y divide-line border border-line">
            {attempts.map((p, i) => (
              <li key={p.payment_id ?? i} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5 text-sm">
                <span className="min-w-0 flex-1 truncate font-mono text-xs text-muted">{p.payment_id ?? '—'}</span>
                <span className="text-muted uppercase">{p.method ?? ''}</span>
                <span className={p.status === 'captured' ? 'font-semibold text-up' : p.status === 'failed' ? 'text-brand' : 'text-fg'}>
                  {ATTEMPT_STATUS[p.status] ?? p.status ?? '—'}
                </span>
                <span className="font-semibold tabular-nums">{formatINR(p.amount)}</span>
                <span className="w-full text-xs text-muted sm:w-auto">{formatDateTime(fromUnix(p.created_at))}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-6 border-t border-line pt-5">
        {status === 'paid' ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted">
              Razorpay says this was paid. If the player&apos;s wallet wasn&apos;t credited (a missed webhook), credit it here.
            </p>
            <Button onClick={onCredit} className="shrink-0">
              <WalletCards size={18} /> Credit wallet
            </Button>
          </div>
        ) : status === 'created' || status === 'partially_paid' ? (
          <p className="text-sm text-muted">
            Not paid yet, so there is nothing to credit.
            {expireBy && ` The player can still pay until ${formatDateTime(expireBy)}.`} The wallet is credited automatically when they
            do.
          </p>
        ) : (
          <p className="text-sm text-muted">
            This link can no longer be paid, so there is nothing to credit. If the player says money left their account, look the
            payment up in the Razorpay dashboard — failed or late captures are refunded there.
          </p>
        )}
        {shortUrl && (
          <a
            href={shortUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-1.5 text-sm text-muted underline-offset-4 hover:text-brand hover:underline"
          >
            <ExternalLink size={14} /> Open the payment page
          </a>
        )}
      </div>
    </Panel>
  );
}

function Tile({ label, tone = 'text-fg', children }) {
  return (
    <div className="min-w-0 bg-surface px-4 py-3">
      <dt className="text-[11px] font-medium tracking-wide text-muted uppercase">{label}</dt>
      <dd className={`mt-0.5 font-semibold tabular-nums ${tone}`}>{children}</dd>
    </div>
  );
}

function Row({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-medium tracking-wide text-muted uppercase">{label}</dt>
      <dd className="mt-0.5 min-w-0">{children}</dd>
    </div>
  );
}

function CopyText({ value, label }) {
  const [copied, setCopied] = useState(false);
  if (!value) return <span className="text-muted">—</span>;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(String(value));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked */
    }
  };
  return (
    <span className="inline-flex max-w-full items-center gap-1.5">
      <span className="min-w-0 font-mono text-sm break-all">{value}</span>
      <button type="button" onClick={copy} aria-label={label} className="shrink-0 text-muted transition-colors hover:text-brand">
        {copied ? <CheckCircle2 size={14} className="text-up" /> : <Copy size={14} />}
      </button>
    </span>
  );
}
