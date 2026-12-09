/**
 * Withdrawal vocabulary mirrored from the backend (constants.config.js →
 * WITHDRAWAL_STATUS, WITHDRAWAL_RISK_FLAG, WITHDRAWAL_CONFIG, ALERTS).
 */

export const REASON_MIN = 3;
export const REASON_MAX = 300;
export const NOTE_MAX = 300;
/** Bank / UPI reference: UPI RRN, IMPS or NEFT UTR. */
export const UTR_REGEX = /^[A-Za-z0-9]{10,30}$/;

/** A requested one waiting longer, or a claimed one unpaid longer, is late (dashboard alerts). */
export const LATE_HOURS = { requested: 24, processing: 2 };

export const STATUS = {
  requested: { label: 'Waiting', cls: 'border-warn/50 bg-warn/10 text-warn', text: 'In the queue. Claim it to pay it.' },
  processing: { label: 'Being paid', cls: 'border-[var(--series-1)]/50 bg-[var(--series-1)]/10 text-[var(--series-1)]', text: 'Claimed by an admin who is sending the money.' },
  paid: { label: 'Paid', cls: 'border-up/40 bg-up/10 text-up', text: 'Sent to the player’s UPI and recorded in the ledger.' },
  rejected: { label: 'Rejected', cls: 'border-brand/40 bg-brand/10 text-brand', text: 'Refused by an admin; the amount went back to the player’s cash wallet.' },
  cancelled: { label: 'Cancelled', cls: 'border-line bg-surface-2 text-muted', text: 'The player cancelled it; the amount went back to their cash wallet.' }
};

export const STATUS_TABS = [
  { value: 'requested', label: 'Queue' },
  { value: 'processing', label: 'Being paid' },
  { value: 'paid', label: 'Paid' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'all', label: 'All' }
];

/** Hints for the admin who pays; they never block a withdrawal. */
export const RISK_FLAG = {
  first_withdrawal: { label: 'First withdrawal', text: 'The player has never been paid out before.' },
  new_account: { label: 'New account', text: 'The account is less than 7 days old.' },
  large_amount: { label: 'Large amount', text: '₹5,000 or more.' },
  no_play_since_deposit: { label: 'No play since deposit', text: 'Their last money in was a deposit, not a match: possible deposit-and-withdraw.' }
};

/** Hours since `at`. */
export const hoursSince = (at, now) => (now - new Date(at).getTime()) / 3_600_000;

/** "12m" / "3h 5m" / "2d 4h". */
export function age(at, now) {
  const mins = Math.max(0, Math.floor((now - new Date(at).getTime()) / 60_000));
  if (!Number.isFinite(mins)) return '';
  if (mins < 60) return `${mins}m`;
  if (mins < 1440) return `${Math.floor(mins / 60)}h ${mins % 60}m`;
  return `${Math.floor(mins / 1440)}d ${Math.floor((mins % 1440) / 60)}h`;
}

/** Is this open withdrawal past its alert time? */
export const isLate = (w, now) =>
  (w.status === 'requested' && hoursSince(w.createdAt, now) >= LATE_HOURS.requested) ||
  (w.status === 'processing' && w.claimedAt && hoursSince(w.claimedAt, now) >= LATE_HOURS.processing);

/** Staff display name. */
export const staffName = (s) => (s && typeof s === 'object' ? s.name || s.email || 'Admin' : null);

/** Value for <input type="datetime-local"> in local time. */
export function localInputValue(d = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
