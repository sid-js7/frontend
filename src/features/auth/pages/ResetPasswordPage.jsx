import { KeyRound, Link2Off, Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import Button from '@/shared/components/ui/Button';
import { SITE } from '@/shared/config/site.config';

import { useResetPasswordMutation } from '../api/authApi';
import AuthShell from '../components/AuthShell';
import FormAlert from '../components/FormAlert';
import NewPasswordFields from '../components/NewPasswordFields';
import { policyProblems, RESET_TOKEN_REGEX, validateNewPassword } from '../utils/passwordPolicy';
import { ADMIN_FORGOT_PASSWORD, ADMIN_LOGIN } from '../utils/redirect';

const EMPTY = { newPassword: '', confirmPassword: '' };
const readToken = (search) => new URLSearchParams(search).get('token') ?? '';

/**
 * Landing page for the emailed link: /admin/reset-password?token=…
 *
 * The token is read once into memory and removed from the address bar, so it
 * doesn't stay in history, get copied with the URL or leak in a Referer.
 * Success ends every session (backend) and sends the admin to sign in.
 */
export default function ResetPasswordPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [token] = useState(() => readToken(location.search));
  const [form, setForm] = useState(EMPTY);
  const [fieldErrors, setFieldErrors] = useState({});
  const [resetPassword, { isLoading, error }] = useResetPasswordMutation();
  const validLink = RESET_TOKEN_REGEX.test(token);

  useEffect(() => {
    document.title = `Choose a new password — ${SITE.name}`;
    const meta = document.createElement('meta');
    meta.name = 'referrer';
    meta.content = 'no-referrer';
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);

  // Strip ?token=… from the URL once it's in memory.
  useEffect(() => {
    if (location.search) navigate(location.pathname, { replace: true });
  }, [location.pathname, location.search, navigate]);

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setFieldErrors((fe) => ({ ...fe, [name]: undefined }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (isLoading) return;
    const errs = validateNewPassword(form);
    setFieldErrors(errs);
    if (Object.keys(errs).length) return;
    try {
      await resetPassword({ token, newPassword: form.newPassword }).unwrap();
      navigate(ADMIN_LOGIN, { replace: true, state: { reason: 'password-reset' } });
    } catch {
      /* shown below */
    }
  };

  // A link that's malformed, or that the server says is used / expired.
  // (Other 400s, e.g. "must be different from the current password", stay on the form.)
  const deadLink = !validLink || (error?.status === 400 && /link/i.test(error.message ?? ''));

  if (deadLink) {
    return (
      <AuthShell title="Reset link">
        <span className="grid h-14 w-14 -skew-x-6 place-items-center bg-brand/10 text-brand">
          <Link2Off size={28} />
        </span>
        <h1 className="mt-5 text-5xl leading-none font-bold text-fg">Link not valid</h1>
        <p className="mt-3 text-muted">
          {error?.message ?? 'This reset link is invalid or has expired. Request a new one.'} Links work once and expire after
          30 minutes.
        </p>
        <Button to={ADMIN_FORGOT_PASSWORD} size="lg" className="mt-8 w-full">
          Request a new link
        </Button>
        <Button to={ADMIN_LOGIN} variant="ghost" className="mt-2 w-full">
          Back to sign in
        </Button>
      </AuthShell>
    );
  }

  const problems = policyProblems(error);

  return (
    <AuthShell title="Reset password">
      <h1 className="text-5xl leading-none font-bold text-fg">New password</h1>
      <p className="mt-2 text-muted">Choose a new password. Every device signed in to your account will be signed out.</p>

      {error && (
        <div className="mt-6">
          <FormAlert title={error.status === 0 ? 'Server unreachable' : 'Could not reset password'}>
            {error.message}
            {problems.length > 0 && (
              <ul className="mt-1 list-disc pl-4">
                {problems.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            )}
          </FormAlert>
        </div>
      )}

      <form onSubmit={onSubmit} noValidate className="mt-6 space-y-5">
        {/* Lets password managers attach the new password to the right account. */}
        <input type="text" name="username" autoComplete="username" hidden readOnly value="" />
        <NewPasswordFields values={form} onChange={onChange} errors={fieldErrors} idPrefix="reset-" />
        <Button type="submit" size="lg" className="w-full" disabled={isLoading} aria-busy={isLoading}>
          {isLoading ? <Loader2 size={18} className="animate-spin" /> : <KeyRound size={18} />}
          {isLoading ? 'Saving' : 'Set new password'}
        </Button>
      </form>
    </AuthShell>
  );
}
