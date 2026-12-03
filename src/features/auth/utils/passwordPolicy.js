/**
 * Mirrors the backend policy (backend/src/services/password.service.js →
 * assertPolicy, ADMIN_AUTH_CONFIG) so users get instant feedback. The server
 * still enforces it.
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

/** Reset links carry 32 random bytes as base64url (backend resetPasswordSchema). */
export const RESET_TOKEN_REGEX = /^[A-Za-z0-9_-]{43}$/;

/** Emailed temporary passwords stop working after this (ADMIN_AUTH_CONFIG.TEMP_PASSWORD_TTL_HOURS). */
export const TEMP_PASSWORD_TTL_HOURS = 48;

/** Client-side checks for a new password + confirmation (the server re-checks the policy). */
export function validateNewPassword({ newPassword, confirmPassword }, email) {
  const errors = {};
  if (!newPassword) errors.newPassword = 'Choose a new password.';
  else if (!passwordChecks(newPassword, email).every((c) => c.ok))
    errors.newPassword = 'The new password does not meet every requirement below.';
  if (confirmPassword !== newPassword) errors.confirmPassword = 'Passwords do not match.';
  return errors;
}

/** "Password <problem>." lines from the backend's policy error details. */
export const policyProblems = (error) =>
  (error?.details ?? [])
    .map((d) => d?.message)
    .filter((m) => typeof m === 'string')
    .map((m) => `Password ${m}.`);
