/**
 * Deposit rules mirrored from the backend (constants.config.js → DEPOSIT_CONFIG,
 * RazorpayProvider). Amounts are paise (₹1 = 100).
 */
export const DEPOSIT_LIMITS = {
  minSingle: 100,
  maxSingle: 50_000,
  maxDaily: 250_000,
  maxDailyAttempts: 10
};

/** Payment links expire 30 minutes after the bot creates them. */
export const LINK_TTL_MINUTES = 30;

/** Razorpay payment link id, e.g. plink_Nx2kF3abc12345. */
export const LINK_ID_REGEX = /^plink_[A-Za-z0-9]{6,32}$/;

/** Finds a link id inside pasted text (a log line, a dashboard URL…). */
export function extractLinkId(text) {
  const match = String(text ?? '').match(/plink_[A-Za-z0-9]{6,32}/);
  return match ? match[0] : String(text ?? '').trim();
}

/** Our deposit statuses (PAYMENT_STATUS), as admins read them. */
export const PAYMENT_STATUS = {
  created: { label: 'Created', tone: 'muted', text: 'Link being created.' },
  pending: { label: 'Awaiting payment', tone: 'warn', text: 'Link sent; the player has not paid yet.' },
  paid: { label: 'Paid', tone: 'up', text: 'Credited to the player’s cash wallet.' },
  cancelled: { label: 'Cancelled', tone: 'muted', text: 'The player or Razorpay cancelled the link unpaid.' },
  expired: { label: 'Expired', tone: 'muted', text: 'The link expired unpaid.' },
  failed: { label: 'Failed', tone: 'brand', text: 'No payment link could be created.' },
  manual_review: {
    label: 'Manual review',
    tone: 'brand',
    text: 'Razorpay’s amounts don’t match: held until an admin credits or rejects it.'
  },
  rejected: { label: 'Rejected', tone: 'muted', text: 'Closed unpaid after review. It will never be credited; the player was told why.' }
};

export const STATUS_FILTERS = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Awaiting' },
  { value: 'paid', label: 'Paid' },
  { value: 'manual_review', label: 'Review' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'expired', label: 'Expired' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'failed', label: 'Failed' }
];

/** How a deposit got credited (PAYMENT_CREDIT_SOURCE). */
export const CREDIT_SOURCE = {
  webhook: 'Razorpay webhook',
  reconcile: 'Reconcile job',
  admin: 'Admin sync',
  user: 'Player check'
};

/** Sync outcomes (PAYMENT_SYNC_OUTCOME) → flash tone. */
export const OUTCOME_TONE = {
  credited: 'ok',
  already_credited: 'ok',
  awaiting_payment: 'warn',
  expired: 'warn',
  cancelled: 'warn',
  failed: 'warn',
  manual_review: 'warn',
  rejected: 'ok',
  unknown_link: 'warn'
};

/** Resolving a deposit held for review (POST /:id/review): the admin's note. */
export const REVIEW_NOTE_MIN = 3;
export const REVIEW_NOTE_MAX = 300;

/** Why the backend refused a review decision (error details[].reason). */
export const REVIEW_REFUSAL = {
  GATEWAY_NOT_CONFIRMED: 'Razorpay does not confirm this payment, so nothing was credited.',
  GATEWAY_CONFIRMED: 'Razorpay confirms this payment, so it can’t be rejected. Credit it instead.'
};

/**
 * Statuses where a sync can still credit the deposit. Not `manual_review`
 * (only Credit / Reject resolve it) nor `rejected` (final).
 */
export const SYNCABLE = ['created', 'pending', 'expired', 'cancelled', 'failed'];

/** Player's display name from the populated `userId`. */
export function playerName(user) {
  if (!user || typeof user !== 'object') return null;
  const p = user.profile && typeof user.profile === 'object' ? user.profile : {};
  return [p.firstName, p.lastName].filter(Boolean).join(' ').trim() || p.username || user.name || null;
}

/** Razorpay payment link statuses. */
export const LINK_STATUS = {
  created: { label: 'Awaiting payment', tone: 'warn' },
  partially_paid: { label: 'Partly paid', tone: 'warn' },
  paid: { label: 'Paid', tone: 'up' },
  expired: { label: 'Expired', tone: 'muted' },
  cancelled: { label: 'Cancelled', tone: 'muted' }
};

/** Razorpay payment (attempt) statuses inside a link. */
export const ATTEMPT_STATUS = {
  created: 'Started',
  authorized: 'Authorised',
  captured: 'Captured',
  refunded: 'Refunded',
  failed: 'Failed'
};

/** Only Razorpay-hosted short links are rendered as links. */
export function safeGatewayUrl(url) {
  try {
    const u = new URL(url);
    const host = u.hostname.toLowerCase();
    const ok = u.protocol === 'https:' && (host === 'rzp.io' || host.endsWith('.rzp.io') || host === 'razorpay.com' || host.endsWith('.razorpay.com'));
    return ok ? u.href : null;
  } catch {
    return null;
  }
}

/** Razorpay timestamps are Unix seconds; 0 / null means "not set". */
export const fromUnix = (s) => (Number(s) > 0 ? new Date(Number(s) * 1000) : null);
