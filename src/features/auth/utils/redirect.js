export const ADMIN_HOME = '/admin';
export const ADMIN_LOGIN = '/admin/login';
export const ADMIN_CHANGE_PASSWORD = '/admin/change-password';

/**
 * Only internal admin paths are allowed as a post-login destination
 * (prevents open redirects such as `//evil.com` or `https://…`).
 */
export function safeAdminRedirect(from) {
  if (typeof from !== 'string') return ADMIN_HOME;
  if (!from.startsWith('/admin') || from.startsWith('//')) return ADMIN_HOME;
  if (from.startsWith(ADMIN_LOGIN) || from.startsWith(ADMIN_CHANGE_PASSWORD)) return ADMIN_HOME;
  return from;
}
