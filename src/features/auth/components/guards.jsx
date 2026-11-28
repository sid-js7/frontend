import { useSelector } from 'react-redux';
import { Navigate, Outlet, useLocation } from 'react-router-dom';

import { selectAuth } from '../authSlice';
import { ADMIN_CHANGE_PASSWORD, ADMIN_LOGIN, safeAdminRedirect } from '../utils/redirect';
import SessionGate from './SessionGate';

function RequireAuthInner({ allowPasswordChange }) {
  const { status, admin, endedReason } = useSelector(selectAuth);
  const location = useLocation();

  if (status !== 'authenticated') {
    return (
      <Navigate
        to={ADMIN_LOGIN}
        replace
        state={{ from: location.pathname + location.search, reason: endedReason }}
      />
    );
  }
  if (admin?.mustChangePassword && !allowPasswordChange) {
    return <Navigate to={ADMIN_CHANGE_PASSWORD} replace />;
  }
  return <Outlet />;
}

/** Signed-in staff only. A temporary password forces the change-password screen. */
export function RequireAuth({ allowPasswordChange = false }) {
  return (
    <SessionGate>
      <RequireAuthInner allowPasswordChange={allowPasswordChange} />
    </SessionGate>
  );
}

function GuestOnlyInner() {
  const { status, admin } = useSelector(selectAuth);
  const location = useLocation();
  if (status === 'authenticated') {
    const to = admin?.mustChangePassword ? ADMIN_CHANGE_PASSWORD : safeAdminRedirect(location.state?.from);
    return <Navigate to={to} replace />;
  }
  return <Outlet />;
}

/** Login screen: signed-in staff are sent straight to the panel. */
export function GuestOnly() {
  return (
    <SessionGate>
      <GuestOnlyInner />
    </SessionGate>
  );
}

/** Role gate for sections such as Staff (super admins only). */
export function RequireRole({ roles }) {
  const admin = useSelector((s) => s.auth.admin);
  if (!admin || !roles.includes(admin.role)) return <Navigate to="/admin" replace />;
  return <Outlet />;
}
