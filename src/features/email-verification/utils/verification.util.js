/** Same rule as the backend: 32 random bytes as hex. */
const TOKEN_REGEX = /^[a-f0-9]{64}$/i;

export const isValidToken = (token) => typeof token === 'string' && TOKEN_REGEX.test(token.trim());

/** a****z@gmail.com — never show the full address on a page that may be shared. */
export function maskEmail(email) {
  if (typeof email !== 'string' || !email.includes('@')) return '';
  const [user, domain] = email.split('@');
  if (user.length <= 2) return `${user[0] ?? ''}*@${domain}`;
  return `${user[0]}${'*'.repeat(Math.min(user.length - 2, 6))}${user.at(-1)}@${domain}`;
}

export const STATUS = Object.freeze({
  VERIFYING: 'verifying',
  SUCCESS: 'success',
  ALREADY_VERIFIED: 'already_verified',
  EXPIRED: 'expired',
  INVALID_LINK: 'invalid_link',
  RATE_LIMITED: 'rate_limited',
  NETWORK: 'network',
  ERROR: 'error'
});

/** Maps a normalised API error to a page state. */
export function statusFromError(error) {
  if (!error) return STATUS.ERROR;
  if (error.status === 0) return STATUS.NETWORK;
  if (error.status === 429) return STATUS.RATE_LIMITED;
  if (/already verified/i.test(error.message)) return STATUS.ALREADY_VERIFIED;
  if (error.status === 409) return STATUS.ALREADY_VERIFIED;
  if (error.status === 400 && /format/i.test(error.message)) return STATUS.INVALID_LINK;
  if (error.status === 400 || error.status === 404) return STATUS.EXPIRED;
  return STATUS.ERROR;
}
