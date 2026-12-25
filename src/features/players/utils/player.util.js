/**
 * Player vocabulary mirrored from the backend (constants.config.js →
 * AUDIT_ACTION, USER_CONFIG, REFERRAL_STATUS).
 */

export const BAN_REASON_MIN = 3;
export const BAN_REASON_MAX = 255;

/** Profile may be populated (object) or not; null when nothing usable. */
const profileOf = (user) => (user?.profile && typeof user.profile === 'object' ? user.profile : null);

/** "First Last", else the username, else null. */
export function playerName(user) {
  const p = profileOf(user);
  if (!p) return null;
  return [p.firstName, p.lastName].filter(Boolean).join(' ').trim() || p.username || null;
}

/** "@username", or null. */
export const playerHandle = (user) => (profileOf(user)?.username ? `@${profileOf(user).username}` : null);

/** Initials for an avatar tile. */
export function playerInitials(user) {
  const name = playerName(user) ?? '';
  const parts = name.replace(/^@/, '').split(/\s+/).filter(Boolean);
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : name.slice(0, 2) || 'P').toUpperCase();
}

/** Audit actions that can appear on a player's activity log. */
export const ACTION_LABEL = {
  'user.registered': 'Joined',
  'user.deleted': 'Account deleted',
  'user.email_verified': 'Email verified',
  'user.email_changed': 'Email changed',
  'user.referral_code_generated': 'Referral code made',
  'user.game_profile_added': 'Game profile added',
  'user.game_profile_removed': 'Game profile removed',
  'user.profile_updated': 'Names updated',
  'user.upi_updated': 'UPI changed',
  'user.banned': 'Banned',
  'user.unbanned': 'Unbanned',
  'user.messaged': 'Message sent',
  'match.registered': 'Joined a match',
  'match.registration_cancelled': 'Match entry cancelled',
  'match.team_settled': 'Match result settled',
  'match.result_updated': 'Match result changed',
  'match.room_details_resent': 'Room details resent',
  'payment.synced': 'Deposit checked',
  'payment.flagged_for_review': 'Deposit flagged',
  'payment.review_credited': 'Deposit credited after review',
  'payment.review_rejected': 'Deposit rejected after review',
  'payment.cancelled': 'Deposit cancelled',
  'referral.settled': 'Referral settled',
  'referral.rejected': 'Referral rejected',
  'withdrawal.requested': 'Withdrawal requested',
  'withdrawal.cancelled': 'Withdrawal cancelled',
  'withdrawal.claimed': 'Withdrawal claimed',
  'withdrawal.released': 'Withdrawal released',
  'withdrawal.paid': 'Withdrawal paid',
  'withdrawal.rejected': 'Withdrawal rejected'
};

export const ACTION_OPTIONS = [
  { value: '', label: 'All activity' },
  ...Object.entries(ACTION_LABEL)
    .filter(([v]) => v !== 'user.deleted')
    .map(([value, label]) => ({ value, label }))
];

/** Red for actions against the player, amber for money / review, green for good news. */
export const ACTION_TONE = {
  'user.banned': 'text-brand',
  'referral.rejected': 'text-brand',
  'payment.flagged_for_review': 'text-warn',
  'payment.review_credited': 'text-up',
  'payment.review_rejected': 'text-brand',
  'match.registration_cancelled': 'text-warn',
  'user.unbanned': 'text-up',
  'user.email_verified': 'text-up',
  'referral.settled': 'text-up',
  'withdrawal.paid': 'text-up',
  'withdrawal.rejected': 'text-brand'
};

export const ACTOR_LABEL = { user: 'Player', admin: 'Staff', system: 'System' };

export const REFERRAL_STATUS = {
  pending: { label: 'Pending', cls: 'border-warn/50 bg-warn/10 text-warn' },
  paid: { label: 'Paid', cls: 'border-up/40 bg-up/10 text-up' },
  expired: { label: 'Expired', cls: 'border-line bg-surface-2 text-muted' },
  rejected: { label: 'Rejected', cls: 'border-brand/40 bg-brand/10 text-brand' }
};

/** Human value for an audit `changes` entry. */
export function changeValue(v) {
  if (v === null || v === undefined || v === '') return '—';
  if (typeof v === 'boolean') return v ? 'yes' : 'no';
  if (typeof v === 'object') return Array.isArray(v) ? `${v.length} item${v.length === 1 ? '' : 's'}` : '…';
  return String(v);
}
