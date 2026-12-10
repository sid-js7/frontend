import { AlertOctagon, AlertTriangle, ArrowUpRight, CheckCircle2, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';

import { ALERT_LINK, count, money, MONEY_ALERTS } from '../utils/dashboard.util';

const STATUS = {
  healthy: { label: 'Healthy', icon: CheckCircle2, cls: 'border-up/40 bg-up/10 text-up' },
  warning: { label: 'Needs attention', icon: AlertTriangle, cls: 'border-warn/50 bg-warn/10 text-warn' },
  critical: { label: 'Critical', icon: AlertOctagon, cls: 'border-brand bg-brand text-white' }
};

/** Overall health from the summary (status colour always paired with icon + label). */
export function HealthBadge({ status }) {
  const s = STATUS[status] ?? STATUS.warning;
  const Icon = s.icon;
  return (
    <span
      title={s.label}
      className={`inline-flex h-9 shrink-0 items-center gap-1.5 border px-2.5 font-display text-sm font-bold tracking-widest whitespace-nowrap uppercase sm:px-3 ${s.cls}`}
    >
      <Icon size={15} /> <span className="max-sm:sr-only">{s.label}</span>
    </span>
  );
}

/** Small uppercase heading inside a panel. */
export function SubHead({ children, right, className = '' }) {
  return (
    <div className={`mb-1.5 flex items-center justify-between gap-3 ${className}`}>
      <p className="font-display text-xs font-bold tracking-[0.2em] text-muted uppercase">{children}</p>
      {right}
    </div>
  );
}

/** Single-choice button row (range, chart view). */
export { default as Segmented } from '@/features/admin/components/ButtonGroup';

const ACCENT = { 'text-up': 'bg-up', 'text-warn': 'bg-warn', 'text-brand': 'bg-brand' };

/** Headline number card for the top strip. */
export function KpiTile({ label, value, sub, tone = 'text-fg', icon: Icon }) {
  return (
    <div className="relative min-w-0 overflow-hidden border border-line bg-surface px-3.5 py-3 shadow-ink">
      <span className={`absolute inset-x-0 top-0 h-0.5 ${ACCENT[tone] ?? 'bg-fg/15'}`} />
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-[0.6875rem] font-semibold tracking-wider text-muted uppercase">{label}</p>
        {Icon && (
          <span className="grid h-7 w-7 shrink-0 -skew-x-6 place-items-center bg-brand/10 text-brand">
            <Icon size={15} />
          </span>
        )}
      </div>
      <p className={`mt-1 truncate font-display text-[1.7rem] leading-none font-extrabold tabular-nums xl:text-3xl ${tone}`}>{value}</p>
      {sub && <p className="mt-1 truncate text-[0.6875rem] text-muted">{sub}</p>}
    </div>
  );
}

/** Placeholder card while the strip loads. */
export function KpiSkeleton() {
  return (
    <div className="border border-line bg-surface px-3.5 py-3">
      <div className="h-2.5 w-16 animate-pulse bg-line" />
      <div className="mt-2.5 h-6 w-24 animate-pulse bg-line" />
      <div className="mt-2 h-2 w-20 animate-pulse bg-line/70" />
    </div>
  );
}

/** Compact number for inside panels. */
export function Stat({ label, value, sub, tone = '' }) {
  return (
    <div className="min-w-0">
      <p className="truncate text-[0.6875rem] font-semibold tracking-wider text-muted uppercase">{label}</p>
      <p className={`truncate font-display text-2xl leading-tight font-bold tabular-nums ${tone}`}>{value}</p>
      {sub && <p className="truncate text-[0.6875rem] text-muted">{sub}</p>}
    </div>
  );
}

/** Label / value row for dense panels. */
export function Row({ label, value, strong = false, tone = '' }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1">
      <dt className="min-w-0 truncate text-muted">{label}</dt>
      <dd className={`shrink-0 text-right tabular-nums ${strong ? 'font-display text-base leading-none font-bold' : 'font-semibold'} ${tone}`}>
        {value}
      </dd>
    </div>
  );
}

/** "Balanced" / "Off by ₹x" with icon + label (never colour alone). */
export function Check({ ok, okText = 'Balanced', badText }) {
  return ok ? (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-up">
      <CheckCircle2 size={13} /> {okText}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand">
      <AlertOctagon size={13} /> {badText}
    </span>
  );
}

const clamp01 = (v) => (v === null || v === undefined || Number.isNaN(Number(v)) ? 0 : Math.max(0, Math.min(1, Number(v))));

/** Thin progress bar with an optional label row. */
export function Meter({ value, label, right, tone = 'bg-[var(--series-1)]' }) {
  return (
    <div>
      {(label || right) && (
        <div className="flex items-baseline justify-between gap-3 text-xs">
          <span className="truncate text-muted">{label}</span>
          <span className="shrink-0 font-semibold tabular-nums">{right}</span>
        </div>
      )}
      <div className="mt-1 h-1.5 bg-line/70">
        <div className={`h-full transition-[width] duration-500 ${tone}`} style={{ width: `${clamp01(value) * 100}%` }} />
      </div>
    </div>
  );
}

/** Ring gauge for a 0–1 ratio, with the formatted value in the middle. */
export function Ring({ value, text, size = 76, stroke = 7 }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--border)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--series-1)"
          strokeWidth={stroke}
          strokeDasharray={c}
          strokeDashoffset={c * (1 - clamp01(value))}
          className="transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <span className="absolute font-display text-xl leading-none font-extrabold tabular-nums">{text}</span>
    </div>
  );
}

/** Horizontal magnitude bars (one hue), value labelled on every row. */
export function BarList({ rows, format, empty = 'Nothing yet.' }) {
  const max = Math.max(0, ...rows.map((r) => r.value));
  if (!rows.length || max === 0) return <p className="text-sm text-muted">{empty}</p>;
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.key}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate text-fg">
              {r.label}
              {r.sub && <span className="ml-1.5 text-[0.6875rem] text-muted">{r.sub}</span>}
            </span>
            <span className="shrink-0 font-semibold tabular-nums">{format(r.value)}</span>
          </div>
          <div className="mt-1 h-1.5 bg-line/70">
            <div className="h-full bg-[var(--series-1)]" style={{ width: `${(r.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Health alerts, critical first, compact for a scrolling box. */
export function AlertsList({ alerts }) {
  if (!alerts?.length) {
    return (
      <p className="flex items-start gap-2 border-l-2 border-up bg-up/10 px-3 py-2 text-[0.8125rem] text-fg">
        <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-up" /> Every check passed: the books balance, escrow matches the matches, and
        cash covers withdrawals.
      </p>
    );
  }
  const sorted = [...alerts].sort((a, b) => Number(b.level === 'critical') - Number(a.level === 'critical'));
  return (
    <ul className="space-y-1.5">
      {sorted.map((a) => {
        const critical = a.level === 'critical';
        const Icon = critical ? AlertOctagon : AlertTriangle;
        const link = ALERT_LINK[a.code];
        return (
          <li
            key={a.code}
            role={critical ? 'alert' : undefined}
            className={`flex items-start gap-2.5 border-l-2 px-3 py-2 text-[0.8125rem] ${
              critical ? 'border-brand bg-brand/10' : 'border-warn bg-warn/10'
            }`}
          >
            <Icon size={16} className={`mt-0.5 shrink-0 ${critical ? 'text-brand' : 'text-warn'}`} />
            <div className="min-w-0 flex-1">
              <p className="leading-snug text-fg">{a.message}</p>
              {link && (
                <Link to={link.to} className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-brand">
                  {link.label} <ArrowUpRight size={12} />
                </Link>
              )}
            </div>
            {a.value !== null && a.value !== undefined && (
              <span className="shrink-0 font-display text-base leading-none font-bold tabular-nums">
                {MONEY_ALERTS.has(a.code) ? money(a.value) : count(a.value)}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Loading line sized for a panel body. */
export function PanelLoading({ label }) {
  return (
    <div role="status" className="flex h-full min-h-32 items-center justify-center gap-2.5 text-muted">
      <Loader2 size={18} className="animate-spin text-brand" />
      <span className="font-display text-base tracking-wide uppercase">{label}</span>
    </div>
  );
}
