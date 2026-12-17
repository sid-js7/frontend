import { isVoided, STATUS } from '../config/match.config';

const TONE = {
  up: 'border-up/40 bg-up/10 text-up',
  brand: 'border-brand bg-brand text-white',
  warn: 'border-warn/40 bg-warn/10 text-warn',
  muted: 'border-line bg-surface-2 text-muted'
};

/** Pass `match` to tell a match voided after play apart from a plain cancel. */
export default function StatusBadge({ status, match = null, className = '' }) {
  const base = STATUS[status] ?? { label: status ?? 'Unknown', tone: 'muted' };
  const s = match && isVoided(match) ? { ...base, label: 'Voided' } : base;
  return (
    <span
      className={`inline-flex items-center gap-1.5 border px-2 py-0.5 font-display text-xs font-bold tracking-widest whitespace-nowrap uppercase ${TONE[s.tone]} ${className}`}
    >
      {status === 'live' && <span className="h-1.5 w-1.5 animate-blink rounded-full bg-white" />}
      {s.label}
    </span>
  );
}

/** Thin filled-slots bar with a "12/25" label. */
export function SlotsBar({ filled = 0, total = 0, className = '' }) {
  const pct = total ? Math.min(100, Math.round((filled / total) * 100)) : 0;
  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="font-semibold text-fg tabular-nums">
          {filled}/{total}
        </span>
        <span className="text-muted">{pct}%</span>
      </div>
      <div
        className="mt-1 h-1.5 bg-surface-2"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Slots filled"
      >
        <div className={`h-full ${pct >= 100 ? 'bg-up' : 'bg-brand'}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
