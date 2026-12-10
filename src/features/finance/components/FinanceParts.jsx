import { CheckCircle2, CircleSlash } from 'lucide-react';

import { money } from '@/features/wallets/utils/wallet.util';

/** Posted / Voided, with an icon (never colour alone). */
export function EntryStatus({ status }) {
  return status === 'voided' ? (
    <span className="inline-flex items-center gap-1 border border-line bg-surface-2 px-1.5 py-px font-display text-[0.6875rem] font-bold tracking-widest text-muted uppercase">
      <CircleSlash size={11} /> Voided
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 border border-up/40 bg-up/10 px-1.5 py-px font-display text-[0.6875rem] font-bold tracking-widest text-up uppercase">
      <CheckCircle2 size={11} /> Posted
    </span>
  );
}

/**
 * Where the cash goes: owed to players | reserve | free. One bar, 2px gaps
 * between segments, every segment named with its amount in the legend.
 * When cash doesn't cover owed + reserve, the bar shows the shortfall.
 */
export function CashSplit({ cashTotal, owed, reserve, free }) {
  const total = Math.max(cashTotal, owed + reserve, 1);
  const segs = [
    { key: 'owed', label: 'Owed to players', value: Math.min(owed, total), color: 'var(--series-1)' },
    { key: 'reserve', label: 'Reserve', value: Math.max(0, Math.min(reserve, cashTotal - owed)), color: 'var(--series-2)' },
    { key: 'free', label: 'Free cash', value: Math.max(0, free), color: 'var(--series-3)' }
  ];
  const short = Math.max(0, owed + reserve - cashTotal);
  return (
    <div>
      <div className="flex h-3 gap-[2px]" role="img" aria-label={segs.map((s) => `${s.label} ${money(s.value)}`).join(', ')}>
        {segs
          .filter((s) => s.value > 0)
          .map((s) => (
            <span key={s.key} className="first:rounded-l-[4px] last:rounded-r-[4px]" style={{ width: `${(s.value / total) * 100}%`, background: s.color }} />
          ))}
        {short > 0 && (
          <span
            className="rounded-r-[4px] border border-dashed border-brand"
            style={{ width: `${(short / total) * 100}%` }}
            title="Shortfall"
          />
        )}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
        {segs.map((s) => (
          <li key={s.key} className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 shrink-0" style={{ background: s.color }} />
            <span className="text-muted">{s.label}</span>
            <span className="font-semibold tabular-nums">{money(s.value)}</span>
          </li>
        ))}
        {short > 0 && (
          <li className="inline-flex items-center gap-1.5 text-brand">
            <span className="h-2.5 w-2.5 shrink-0 border border-dashed border-brand" />
            Short <span className="font-semibold tabular-nums">{money(short)}</span>
          </li>
        )}
      </ul>
    </div>
  );
}
