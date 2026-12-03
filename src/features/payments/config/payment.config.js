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
