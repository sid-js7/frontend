/**
 * Mirrors the backend policy (backend/src/utils/password.util.js) so users get
 * instant feedback. The server still enforces it.
 */
export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_BYTES = 72;

const byteLength = (s) => new TextEncoder().encode(s).length;

export function passwordChecks(password, email = '') {
  const emailName = email.split('@')[0]?.toLowerCase() ?? '';
  return [
    { id: 'length', label: `At least ${PASSWORD_MIN_LENGTH} characters`, ok: password.length >= PASSWORD_MIN_LENGTH },
    { id: 'mix', label: 'Contains a letter and a number', ok: /[A-Za-z]/.test(password) && /\d/.test(password) },
    { id: 'bytes', label: `No more than ${PASSWORD_MAX_BYTES} bytes`, ok: byteLength(password) <= PASSWORD_MAX_BYTES },
    {
      id: 'email',
      label: 'Does not contain your email name',
      ok: emailName.length < 4 || !password.toLowerCase().includes(emailName)
    }
  ];
}

/** 0–4 strength score for the meter (policy pass is required separately). */
export function passwordScore(password) {
  if (!password) return 0;
  let score = 0;
  if (password.length >= PASSWORD_MIN_LENGTH) score++;
  if (password.length >= 16) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score++;
  return score;
}

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
