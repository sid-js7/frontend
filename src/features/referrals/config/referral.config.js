/** Mirrored from the backend (constants.config.js → REFERRAL_CONFIG, REFERRAL_SETTLE_OUTCOME). */

export const REJECT_REASON_MIN = 3;
export const REJECT_REASON_MAX = 300;

export const STATUS_FILTERS = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'paid', label: 'Paid' },
  { value: 'expired', label: 'Expired' },
  { value: 'rejected', label: 'Rejected' }
];

/** Flash tone for each "Settle now" outcome (the server words the message). */
export const SETTLE_TONE = {
  credited: 'ok',
  already_credited: 'ok',
  awaiting_deposit: 'ok',
  expired: 'warn',
  rejected: 'warn'
};
