import { AlertTriangle, ArrowRightLeft, Building2, Check, Copy, Loader2, ReceiptText, RefreshCw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import ButtonGroup from '@/features/admin/components/ButtonGroup';
import Flash from '@/features/admin/components/Flash';
import Modal from '@/features/admin/components/Modal';
import Panel from '@/features/admin/components/Panel';
import { EmptyState, ErrorState, LoadingState } from '@/features/admin/components/States';
import FormAlert from '@/features/auth/components/FormAlert';
import { formatShort } from '@/features/matches/utils/format';
import { money } from '@/features/wallets/utils/wallet.util';
import Button from '@/shared/components/ui/Button';
import { SITE } from '@/shared/config/site.config';

import { useCompareSettlementsQuery, useProcessSettlementMutation } from '../api/settlementsApi';
import { MAX_RANGE_DAYS, STATE, STATE_FILTERS, STATE_ORDER } from '../config/settlement.config';

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 60 * 60 * 1000;
const control =
  'h-8 border border-line bg-bg px-2 text-xs text-fg focus:border-brand focus:outline-none [color-scheme:light] dark:[color-scheme:dark]';
const dayFmt = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });

/**
 * Razorpay settlements (super admins): what Razorpay paid out to the bank
 * next to what moved from gateway cash to platform cash here. A settlement
 * whose webhook was missed can be processed by hand. Dates are India-time
 * days; the range and the state filter live in the URL.
 */
export default function SettlementsPage() {
  const [params, setParams] = useSearchParams();
  const get = (k) => params.get(k) ?? '';
  const from = DATE_ONLY.test(get('from')) ? get('from') : '';
  const to = DATE_ONLY.test(get('to')) ? get('to') : '';
  const state = STATE_ORDER.includes(get('state')) ? get('state') : '';
  // "Up to today" for an open-ended range; read once so render stays pure.
  const [today] = useState(() => new Date());

  const rangeError =
    from && to && from > to
      ? 'The start date must be on or before the end date.'
      : from && (to ? new Date(to) : today) - new Date(from) > MAX_RANGE_DAYS * DAY_MS
        ? `One check covers at most ${MAX_RANGE_DAYS} days.`
        : null;

  const { data, error, isLoading, isFetching, refetch } = useCompareSettlementsQuery({ from, to }, { skip: Boolean(rangeError) });
  const [flash, setFlash] = useState(null);
  const [picked, setPicked] = useState(null);

  useEffect(() => {
    document.title = `Settlements — ${SITE.name} Admin`;
  }, []);

  const update = (patch) => {
    const p = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    setParams(p, { replace: true });
  };

  const items = useMemo(() => {
    const all = data?.items ?? [];
    // Ones to act on first, then newest.
    const rank = (s) => (s.state === 'not_processed' ? 0 : 1);
    return [...all].filter((s) => !state || s.state === state).sort((a, b) => rank(a) - rank(b) || new Date(b.createdAt) - new Date(a.createdAt));
  }, [data, state]);

  const sums = useMemo(() => {
    const out = Object.fromEntries(STATE_ORDER.map((s) => [s, 0]));
    (data?.items ?? []).forEach((s) => {
      out[s.state] = (out[s.state] ?? 0) + (s.amount ?? 0);
    });
    return out;
  }, [data]);

  return (
    <div className="flex flex-col gap-3 lg:h-[calc(100dvh-7rem)] lg:min-h-[28rem]">
      {/* Header */}
      <div className="flex shrink-0 flex-wrap items-end justify-between gap-3">
        <div className="min-w-0 max-w-2xl">
          <p className="font-display text-2xl leading-none font-bold tracking-wide uppercase">Razorpay settlements</p>
          <p className="mt-1 text-xs text-muted">
            Deposits wait in Razorpay (gateway cash) until it pays them out to the bank account. Each payout should move that money to
            platform cash here. Process any the webhook missed.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
          <label htmlFor="setl-from">From</label>
          <input
            id="setl-from"
            type="date"
            value={from}
            max={to || undefined}
            onChange={(e) => update({ from: e.target.value })}
            className={control}
          />
          <label htmlFor="setl-to">to</label>
          <input id="setl-to" type="date" value={to} min={from || undefined} onChange={(e) => update({ to: e.target.value })} className={control} />
          {(from || to) && (
            <button type="button" onClick={() => update({ from: '', to: '' })} className="font-semibold hover:text-brand">
              Last 7 days
            </button>
          )}
          <button
            type="button"
            onClick={refetch}
            disabled={isFetching || Boolean(rangeError)}
            aria-label="Ask Razorpay again"
            title="Ask Razorpay again"
            className="grid h-8 w-8 place-items-center border border-line bg-surface hover:border-brand hover:text-brand disabled:opacity-50"
          >
            {isFetching ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
          </button>
        </div>
      </div>

      {flash && (
        <div className="shrink-0">
          <Flash flash={flash} onDismiss={() => setFlash(null)} />
        </div>
      )}

      {/* Counts */}
      {data && (
        <div className="grid shrink-0 grid-cols-2 gap-2 lg:grid-cols-4">
          {STATE_ORDER.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => update({ state: state === s ? '' : s })}
              aria-pressed={state === s}
              className={`hud relative border bg-surface px-3 py-2 text-left transition-colors ${
                state === s ? 'border-brand' : s === 'not_processed' && data.counts?.[s] > 0 ? 'border-warn' : 'border-line hover:border-fg/30'
              }`}
            >
              <span className="block text-[0.625rem] tracking-wide text-muted uppercase">{STATE[s].label}</span>
              <span
                className={`block font-display text-2xl leading-none font-bold tabular-nums ${
                  s === 'not_processed' && data.counts?.[s] > 0 ? 'text-warn' : ''
                }`}
              >
                {data.counts?.[s] ?? 0}
              </span>
              <span className="block text-[0.6875rem] text-muted tabular-nums">{money(sums[s])}</span>
            </button>
          ))}
        </div>
      )}

      <Panel
        title="Payouts to the bank"
        icon={Building2}
        className="min-h-0 lg:flex-1"
        bodyClassName="flex min-h-0 flex-col"
        right={
          data?.range && (
            <span className="text-xs text-muted">
              {dayFmt.format(new Date(data.range.from))} – {dayFmt.format(new Date(data.range.to))}
            </span>
          )
        }
      >
        <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-line bg-surface-2/40 px-4 py-2.5">
          <ButtonGroup label="State" size="sm" options={STATE_FILTERS} value={state} onChange={(v) => update({ state: v })} />
          {data?.truncated && (
            <span className="inline-flex items-center gap-1.5 text-xs text-warn">
              <AlertTriangle size={13} /> Razorpay returned more than this page limit. Narrow the dates to see them all.
            </span>
          )}
        </div>

        <div className="thin-scroll min-h-0 flex-1 overscroll-contain lg:overflow-y-auto" aria-busy={isFetching}>
          {rangeError ? (
            <p className="p-4 text-sm text-brand">{rangeError}</p>
          ) : isLoading ? (
            <LoadingState label="Asking Razorpay" className="py-10" />
          ) : error ? (
            <ErrorState error={error} onRetry={refetch} className="py-8" />
          ) : items.length === 0 ? (
            <EmptyState
              icon={Building2}
              title="No settlements"
              text={state ? 'None in this state for these dates.' : 'Razorpay paid nothing out to the bank in these dates.'}
              className="py-10"
            />
          ) : (
            <ul className="divide-y divide-line">
              {items.map((s) => (
                <SettlementRow key={s.gatewayId} s={s} onProcess={() => setPicked(s)} />
              ))}
            </ul>
          )}
        </div>
      </Panel>

      {picked && (
        <ProcessDialog
          settlement={picked}
          onClose={() => setPicked(null)}
          onDone={(text) => {
            setPicked(null);
            setFlash({ text, tone: 'ok' });
          }}
        />
      )}
    </div>
  );
}

function SettlementRow({ s, onProcess }) {
  const st = STATE[s.state] ?? { label: s.state, cls: 'border-line text-muted' };
  const charges = (s.fees ?? 0) + (s.tax ?? 0);
  const tx = s.settlement?.transactionId?._id ?? s.settlement?.transactionId;

  return (
    <li className={`flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 ${s.canProcess ? 'bg-warn/5' : ''}`}>
      <div className="min-w-0 flex-1 basis-56">
        <p className="flex items-center gap-1.5">
          <span className="truncate font-mono text-sm">{s.gatewayId}</span>
          <CopyButton value={s.gatewayId} label="settlement id" />
        </p>
        <p className="truncate text-[0.6875rem] text-muted">
          {formatShort(s.createdAt)}
          {s.utr ? (
            <>
              {' · UTR '}
              <span className="font-mono">{s.utr}</span>
            </>
          ) : (
            ' · no UTR yet'
          )}
        </p>
      </div>

      <div className="shrink-0 text-right">
        <p className="font-display text-lg leading-none font-bold tabular-nums">{money(s.amount)}</p>
        <p className="text-[0.6875rem] text-muted tabular-nums">{charges ? `${money(charges)} fees` : 'no fees'}</p>
      </div>

      <div className="flex w-full shrink-0 items-center justify-between gap-3 sm:w-auto sm:justify-end">
        <span
          title={st.text}
          className={`inline-block border px-1.5 py-px font-display text-[0.625rem] font-bold tracking-widest uppercase ${st.cls}`}
        >
          {st.label}
        </span>
        {s.canProcess ? (
          <Button size="sm" onClick={onProcess}>
            <ArrowRightLeft size={14} /> Process
          </Button>
        ) : s.state === 'processed' ? (
          <span className="inline-flex items-center gap-2 text-xs text-muted">
            {s.settlement?.source === 'manual' ? 'By hand' : 'By webhook'}
            {tx && (
              <Link to={`/admin/transactions?tx=${tx}`} className="inline-flex items-center gap-1 font-semibold hover:text-brand">
                <ReceiptText size={12} /> Ledger
              </Link>
            )}
          </span>
        ) : null}
      </div>
    </li>
  );
}

function CopyButton({ value, label }) {
  const [done, setDone] = useState(false);
  return (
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
      {done ? <Check size={12} className="text-up" /> : <Copy size={12} />}
    </button>
  );
}

/** Confirms moving one settlement to platform cash. Cannot be undone. */
function ProcessDialog({ settlement: s, onClose, onDone }) {
  const [process, { isLoading, error }] = useProcessSettlementMutation();

  const submit = async () => {
    try {
      const res = await process(s.gatewayId).unwrap();
      onDone(res.alreadyProcessed ? 'This settlement was already in platform cash. Nothing changed.' : `${money(s.amount)} moved from gateway cash to platform cash.`);
    } catch {
      /* shown below */
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      busy={isLoading}
      title="Move to platform cash"
      icon={ArrowRightLeft}
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button size="sm" onClick={submit} disabled={isLoading}>
            {isLoading ? <Loader2 size={14} className="animate-spin" /> : <ArrowRightLeft size={14} />} Move {money(s.amount)}
          </Button>
        </>
      }
    >
      <div className="space-y-3 text-sm">
        <p>
          Razorpay says it paid <b>{money(s.amount)}</b> to the bank
          {s.utr ? (
            <>
              {' '}
              with UTR <span className="font-mono">{s.utr}</span>
            </>
          ) : null}
          , but it never moved here. Processing moves it from gateway cash to platform cash
          {(s.fees ?? 0) + (s.tax ?? 0) > 0 ? `, and books ${money((s.fees ?? 0) + (s.tax ?? 0))} of fees as an expense` : ''}.
        </p>
        <p className="text-muted">Razorpay is checked again first. A settlement moves only once, and this can&apos;t be undone.</p>
        <p className="font-mono text-xs text-muted">{s.gatewayId}</p>
        {error && <FormAlert title="Not moved">{error.message}</FormAlert>}
      </div>
    </Modal>
  );
}
