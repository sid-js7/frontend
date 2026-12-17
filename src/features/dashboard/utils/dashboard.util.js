/**
 * Dashboard helpers. The backend reports integer paise and India calendar
 * days (Asia/Kolkata, YYYY-MM-DD); these mirror DASHBOARD_CONFIG.
 */

export const TIMEZONE = 'Asia/Kolkata';

/** Range presets: each stays inside the backend's MAX_RANGE_DAYS for its grouping. */
export const RANGES = [
  { value: '7d', label: '7D', days: 7, groupBy: 'day' },
  { value: '30d', label: '30D', days: 30, groupBy: 'day' },
  { value: '90d', label: '90D', days: 90, groupBy: 'week' },
  { value: '12m', label: '12M', days: 365, groupBy: 'month' }
];

/** Today's India calendar day, YYYY-MM-DD. */
export function todayIST(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

export function addDays(day, days) {
  const d = new Date(`${day}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** `{ from, to, groupBy }` for a preset, ending today (India time). */
export function rangeFor(value, now = new Date()) {
  const preset = RANGES.find((r) => r.value === value) ?? RANGES[1];
  const to = todayIST(now);
  return { from: addDays(to, -(preset.days - 1)), to, groupBy: preset.groupBy };
}

// ----- numbers

const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const inrCompact = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 });
const int = new Intl.NumberFormat('en-IN');

/** Paise → "₹1,234.5" (negative as "−₹…"). */
export const money = (paise) => {
  const v = (Number(paise) || 0) / 100;
  return `${v < 0 ? '−' : ''}₹${inr.format(Math.abs(v))}`;
};

/** Paise → "₹1.2L" / "₹3.4Cr" for axes and tight tiles. */
export const moneyShort = (paise) => {
  const v = (Number(paise) || 0) / 100;
  return `${v < 0 ? '−' : ''}₹${inrCompact.format(Math.abs(v))}`;
};

export const count = (n) => int.format(Number(n) || 0);

/** Ratio (0–1, or null when undefined) → "87.5%" / "—". */
export const percent = (ratio, digits = 1) =>
  ratio === null || ratio === undefined || Number.isNaN(Number(ratio)) ? '—' : `${(Number(ratio) * 100).toFixed(digits)}%`;

// ----- dates

const dayFmt = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const monthFmt = new Intl.DateTimeFormat('en-IN', { month: 'short', year: '2-digit', timeZone: 'UTC' });
const fullFmt = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const stampFmt = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: TIMEZONE });

/** A period label (YYYY-MM-DD, India day) for an axis or tooltip. */
export function periodLabel(day, groupBy, { long = false } = {}) {
  if (!day) return '';
  const d = new Date(`${day}T00:00:00.000Z`);
  if (groupBy === 'month') return monthFmt.format(d);
  if (groupBy === 'week') return `${long ? 'Week of ' : ''}${dayFmt.format(d)}`;
  return long ? fullFmt.format(d) : dayFmt.format(d);
}

export const rangeLabel = (from, to) =>
  from && to ? `${fullFmt.format(new Date(`${from}T00:00:00Z`))} – ${fullFmt.format(new Date(`${to}T00:00:00Z`))}` : '';

/** An instant → "5 Dec, 3:20 pm" in India time. */
export const stamp = (date) => (date && !Number.isNaN(new Date(date).getTime()) ? stampFmt.format(new Date(date)) : '—');

// ----- vocabulary

export const EVENT_LABEL = {
  deposit: 'Deposits',
  withdrawal: 'Withdrawals held',
  withdrawal_payout: 'Withdrawals paid',
  withdrawal_refund: 'Withdrawals returned',
  withdrawal_reserve: 'Withdrawal cash set aside',
  withdrawal_reserve_release: 'Withdrawal cash released',
  bonus: 'Bonuses',
  tournament_entry: 'Entry fees',
  tournament_winnings: 'Winnings paid',
  tournament_prize_funding: 'Prize funding',
  tournament_refund: 'Entry refunds',
  tournament_prize_return: 'Prize funding returned',
  tournament_forfeit: 'Entry fees forfeited',
  tournament_revenue: 'Match revenue',
  capital_injection: 'Owner capital in',
  operating_expense: 'Bills paid',
  owner_withdrawal: 'Owner withdrawals',
  settlement: 'Razorpay settlements',
  reversal: 'Reversals'
};

export const PAYMENT_STATUS_LABEL = {
  created: 'Created',
  pending: 'Awaiting payment',
  paid: 'Paid',
  cancelled: 'Cancelled',
  expired: 'Expired',
  failed: 'Failed',
  manual_review: 'Manual review',
  rejected: 'Rejected'
};

export const MATCH_STATUS_LABEL = {
  open: 'Open',
  live: 'Live',
  processing: 'Processing',
  completed: 'Completed',
  cancelled: 'Cancelled'
};

/** Alert codes whose `value` is money (the rest are counts). */
export const MONEY_ALERTS = new Set([
  'TRIAL_BALANCE_OFF',
  'ESCROW_MISMATCH',
  'PAYOUT_HOLD_MISMATCH',
  'CASH_SHORTFALL',
  'BONUS_NOT_COVERED',
  'ESCROW_AWAITING_TRANSFER'
]);

/** Where an admin can act on an alert (only screens that exist). */
export const ALERT_LINK = {
  PAYMENTS_IN_REVIEW: { to: '/admin/payments?status=manual_review', label: 'Payments in review' },
  STALE_PAYMENTS: { to: '/admin/payments?status=pending', label: 'Open payments' },
  UNPAID_WINNINGS_OVERDUE: { to: '/admin/leaderboard', label: 'Leaderboard' },
  ESCROW_AWAITING_TRANSFER: { to: '/admin/matches?status=completed', label: 'Completed matches' },
  WITHDRAWALS_WAITING: { to: '/admin/withdrawals?status=requested', label: 'Withdrawal queue' },
  WITHDRAWALS_STUCK: { to: '/admin/withdrawals?status=processing', label: 'Claimed withdrawals' },
  PAYOUT_HOLD_MISMATCH: { to: '/admin/withdrawals', label: 'Withdrawals' },
  LEDGER_CHECK_FAILED: { to: '/admin/wallets', label: 'Wallets' },
  LEDGER_CHECK_STALE: { to: '/admin/wallets', label: 'Wallets' }
};
