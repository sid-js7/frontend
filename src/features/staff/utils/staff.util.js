/** Staff roles (backend STAFF_ROLES). New accounts are always admins; roles can't be changed in the panel. */
export const ROLE_LABEL = { admin: 'Admin', super_admin: 'Super admin' };

export const staffName = (s) => s?.name?.trim() || s?.email || 'This account';

export function initials(s) {
  const base = s?.name?.trim() || s?.email || '?';
  const parts = base.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  return ((parts[0]?.[0] ?? '?') + (parts[1]?.[0] ?? '')).toUpperCase();
}

/** 'disabled' | 'pending' (hasn't replaced the temporary password) | 'active' */
export const staffStatus = (s) => (s.isBanned ? 'disabled' : s.mustChangePassword ? 'pending' : 'active');
