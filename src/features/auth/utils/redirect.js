export const ADMIN_HOME = '/admin';
export const ADMIN_LOGIN = '/admin/login';
export const ADMIN_CHANGE_PASSWORD = '/admin/change-password';
// Must match the backend's reset link (ADMIN_RESET_PASSWORD_URL default: …/admin/reset-password?token=…).
export const ADMIN_FORGOT_PASSWORD = '/admin/forgot-password';
export const ADMIN_RESET_PASSWORD = '/admin/reset-password';

const AUTH_PAGES = [ADMIN_LOGIN, ADMIN_CHANGE_PASSWORD, ADMIN_FORGOT_PASSWORD, ADMIN_RESET_PASSWORD];

/**
 * Only internal admin paths are allowed as a post-login destination
 * (prevents open redirects such as `//evil.com` or `https://…`), and never
 * an auth page itself.
 */
export function safeAdminRedirect(from) {
  if (typeof from !== 'string') return ADMIN_HOME;
  if (!/^\/admin(\/|\?|$)/.test(from)) return ADMIN_HOME;
  if (AUTH_PAGES.some((p) => from.startsWith(p))) return ADMIN_HOME;
  return from;
}
