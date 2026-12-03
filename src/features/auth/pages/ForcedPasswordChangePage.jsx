import { LogOut } from 'lucide-react';
import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { Navigate } from 'react-router-dom';

import { SITE } from '@/shared/config/site.config';

import { useLogoutMutation } from '../api/authApi';
import { selectAdmin } from '../authSlice';
import AuthShell from '../components/AuthShell';
import ChangePasswordForm from '../components/ChangePasswordForm';
import FormAlert from '../components/FormAlert';
import { ADMIN_HOME } from '../utils/redirect';

/** First sign-in with a temporary password: must set a new one before anything else. */
export default function ForcedPasswordChangePage() {
  const admin = useSelector(selectAdmin);
  const [logout, { isLoading: signingOut }] = useLogoutMutation();

  useEffect(() => {
    document.title = `Set your password — ${SITE.name}`;
  }, []);

  // Nothing to force once the password is changed.
  if (!admin?.mustChangePassword) return <Navigate to={ADMIN_HOME} replace />;

  return (
    <AuthShell title="One more step">
      <h1 className="text-5xl leading-none font-bold text-fg">Set your password</h1>
      <p className="mt-2 text-muted">
        Signed in as <span className="font-semibold break-all text-fg">{admin.email}</span>
      </p>
      <div className="mt-5">
        <FormAlert tone="warn" title="Temporary password">
          You signed in with the temporary password from your email. Replace it before using the panel — it stops working 48
          hours after it was issued (after that, use “Forgot password” on the sign-in page).
        </FormAlert>
      </div>
      <div className="mt-6">
        <ChangePasswordForm submitLabel="Set password & continue" />
      </div>
      <button
        type="button"
        onClick={() => logout()}
        disabled={signingOut}
        className="mx-auto mt-6 flex items-center gap-2 font-display text-sm font-bold tracking-wider text-muted uppercase hover:text-brand"
      >
        <LogOut size={16} /> Sign out instead
      </button>
    </AuthShell>
  );
}
