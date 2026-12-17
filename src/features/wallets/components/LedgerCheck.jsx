import { AlertOctagon, CheckCircle2, Loader2, Play, ScanLine } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { formatShort } from '@/features/matches/utils/format';

import { useGetLedgerCheckQuery, useRequestLedgerCheckMutation } from '../api/walletsApi';
import { money, walletName } from '../utils/wallet.util';

const POLL_MS = 3000;
const POLL_FOR_MS = 90_000;

/**
 * The last ledger integrity check (every wallet vs its entries, and total
 * debits vs total credits) and a button to queue one now. The check runs by
 * itself every night; after queuing one, polls until a newer report appears.
 */
export default function LedgerCheck({ onOpenWallet }) {
  // When a check was queued; polling runs until a newer report lands or POLL_FOR_MS passes.
  const [waitingSince, setWaitingSince] = useState(null);
  const [reportAt, setReportAt] = useState(0);
  const running = Boolean(waitingSince) && reportAt < waitingSince;
  const { data: report, isLoading, refetch } = useGetLedgerCheckQuery(undefined, {
    pollingInterval: running ? POLL_MS : 0
  });
  const [request, { isLoading: queuing, error }] = useRequestLedgerCheckMutation();
  const [open, setOpen] = useState(false);
  const box = useRef(null);

  const finished = report?.finishedAt ? new Date(report.finishedAt).getTime() : 0;
  if (finished !== reportAt) setReportAt(finished);

  useEffect(() => {
    if (!running) return undefined;
    const t = setTimeout(() => setWaitingSince(null), POLL_FOR_MS);
    return () => clearTimeout(t);
  }, [running]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => !box.current?.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const run = async () => {
    try {
      await request().unwrap();
      setWaitingSince(Date.now() - 1000);
      refetch();
    } catch {
      /* shown below */
    }
  };

  const healthy = report?.healthy;
  const Icon = running ? Loader2 : !report ? ScanLine : healthy ? CheckCircle2 : AlertOctagon;
  const tone = running || !report ? 'border-line text-muted' : healthy ? 'border-up/40 bg-up/10 text-up' : 'border-brand bg-brand/10 text-brand';
  const mismatches = report?.mismatches ?? [];
  // Missing on a report stored before the trial balance was added.
  const trial = report?.trialBalance;
  const trialOff = Boolean(trial) && !trial.balanced;

  return (
    <div ref={box} className="relative flex items-center gap-2">
      <button
        type="button"
        onClick={() => report && setOpen((o) => !o)}
        aria-expanded={open}
        className={`inline-flex h-9 items-center gap-2 border px-3 text-xs font-semibold ${tone}`}
        title="Ledger integrity check (runs every night at 3 AM)"
      >
        <Icon size={15} className={running ? 'animate-spin' : ''} />
        {isLoading
          ? 'Ledger check…'
          : running
            ? 'Checking every wallet…'
            : !report
              ? 'No ledger check yet'
              : healthy
                ? `Ledger healthy · ${formatShort(report.finishedAt)}`
                : `${report.mismatchCount} wallet${report.mismatchCount === 1 ? '' : 's'} off${trialOff ? ' · trial balance off' : ''}`}
      </button>
      <button
        type="button"
        onClick={run}
        disabled={queuing || running}
        className="inline-flex h-9 items-center gap-1.5 border border-line bg-surface px-3 font-display text-xs font-bold tracking-wide uppercase transition-colors hover:border-brand hover:text-brand disabled:opacity-40"
      >
        {queuing ? <Loader2 size={14} className="animate-spin" /> : <Play size={13} />} Run check
      </button>
      {error && <span className="text-xs text-brand">{error.message ?? 'Could not queue the check.'}</span>}

      {open && report && (
        <div className="hud absolute top-11 right-0 z-30 w-80 border border-line bg-surface p-4 text-[0.8125rem] shadow-ink">
          <dl className="space-y-1">
            <Line label="Finished" value={formatShort(report.finishedAt)} />
            <Line label="Wallets checked" value={report.walletsChecked} />
            <Line label="Took" value={`${((report.durationMs ?? 0) / 1000).toFixed(1)} s`} />
            <Line label="Wallets off" value={report.mismatchCount} bad={report.mismatchCount > 0} />
            <Line label="Trial balance" value={!trial ? '—' : trial.balanced ? 'Balanced' : `Off by ${money(trial.difference)}`} bad={trialOff} />
          </dl>
          {mismatches.length > 0 && (
            <ul className="thin-scroll mt-3 max-h-48 space-y-1 overflow-y-auto border-t border-line pt-2">
              {mismatches.map((m) => (
                <li key={m.walletId}>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      onOpenWallet?.(m.walletId);
                    }}
                    className="flex w-full justify-between gap-2 text-left hover:text-brand"
                  >
                    <span className="truncate">{walletName(m)}</span>
                    <span className="shrink-0 font-semibold text-brand tabular-nums">off {money(m.difference?.balance)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {healthy && <p className="mt-3 text-xs text-muted">Every wallet matches its ledger entries and total debits equal total credits.</p>}
        </div>
      )}
    </div>
  );
}

function Line({ label, value, bad = false }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className={`font-semibold tabular-nums ${bad ? 'text-brand' : ''}`}>{value}</dd>
    </div>
  );
}
