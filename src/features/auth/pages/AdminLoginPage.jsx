import { ArrowRight, Loader2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

import Button from '@/shared/components/ui/Button';
import { SITE } from '@/shared/config/site.config';
import { gsap, prefersReducedMotion } from '@/shared/lib/gsap';

import { useLoginMutation } from '../api/authApi';
import AuthShell from '../components/AuthShell';
import FormAlert from '../components/FormAlert';
import PasswordField from '../components/PasswordField';
import TextField from '../components/TextField';
import { EMAIL_REGEX } from '../utils/passwordPolicy';
import { ADMIN_FORGOT_PASSWORD } from '../utils/redirect';

const NOTICES = {
  expired: 'Your session expired. Please sign in again.',
  'signed-out': 'You have been signed out.',
  'signed-out-elsewhere': 'You were signed out from another tab.',
  'password-reset': 'Password updated and every device signed out. Sign in with your new password.'
};

function validate({ email, password }) {
  const errors = {};
  if (!EMAIL_REGEX.test(email)) errors.email = 'Enter a valid email address.';
  if (!password) errors.password = 'Enter your password.';
  return errors;
}

/**
 * Titles per backend outcome; the text is always the server's own message
 * (wrong credentials, lockout minutes, disabled account, expired temporary
 * password…), which the backend keeps deliberately non-revealing.
 */
function messageFor(error) {
  if (!error) return null;
  if (error.status === 0) return { title: 'Server unreachable', text: error.message };
  if (error.status === 429) return { title: 'Too many attempts', text: error.message };
  if (error.status === 403) return { title: 'Access denied', text: error.message };
  return { title: 'Sign-in failed', text: error.message };
}

export default function AdminLoginPage() {
  const location = useLocation();
  const [login, { isLoading, error }] = useLoginMutation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const formRef = useRef(null);
  const notice = NOTICES[location.state?.reason];
  const failure = messageFor(error);

  useEffect(() => {
    document.title = `Staff sign in — ${SITE.name}`;
  }, []);

  // Shake the form on a failed attempt.
  useEffect(() => {
    if (!error || prefersReducedMotion() || !formRef.current) return;
    gsap.fromTo(formRef.current, { x: -10 }, { x: 0, duration: 0.5, ease: 'elastic.out(1, 0.3)' });
  }, [error]);

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    if (fieldErrors[name]) setFieldErrors((fe) => ({ ...fe, [name]: undefined }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (isLoading) return;
    const payload = { email: form.email.trim().toLowerCase(), password: form.password };
    const errs = validate(payload);
    setFieldErrors(errs);
    if (Object.keys(errs).length) return;

    try {
      await login(payload).unwrap();
      // GuestOnly guard redirects once the session is stored.
    } catch {
      // Never keep a rejected password in memory / the field.
      setForm((f) => ({ ...f, password: '' }));
    }
  };

  return (
    <AuthShell title="Admin login">
      <div ref={formRef}>
        <h1 className="text-5xl leading-none font-bold text-fg">Welcome back</h1>
        <p className="mt-2 text-muted">Sign in with the staff account a super admin issued to you.</p>

        {(notice || failure) && (
          <div className="mt-6">
            {failure ? <FormAlert title={failure.title}>{failure.text}</FormAlert> : <FormAlert tone="info">{notice}</FormAlert>}
          </div>
        )}

        <form onSubmit={onSubmit} noValidate className="mt-6 space-y-5">
          <TextField
            id="admin-email"
            name="email"
            label="Email"
            type="email"
            inputMode="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={254}
            autoFocus
            value={form.email}
            onChange={onChange}
            error={fieldErrors.email}
            placeholder="admin@graxarena.com"
          />

          <PasswordField
            id="admin-password"
            action={
              <Link
                to={ADMIN_FORGOT_PASSWORD}
                className="text-sm text-muted underline-offset-4 transition-colors hover:text-brand hover:underline"
              >
                Forgot password?
              </Link>
            }
            name="password"
            label="Password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={form.password}
            onChange={onChange}
            error={fieldErrors.password}
          />

          <Button type="submit" size="lg" className="w-full" disabled={isLoading} aria-busy={isLoading}>
            {isLoading ? (
              <>
                <Loader2 size={20} className="animate-spin" /> Signing in
              </>
            ) : (
              <>
                Sign in <ArrowRight size={20} />
              </>
            )}
          </Button>
        </form>

        <p className="mt-6 border-t border-line pt-5 text-xs leading-relaxed text-muted">
          Accounts are created by a super admin — there is no self sign-up. New staff get a temporary password by email; it
          expires after 48 hours. Lost or expired password? Use “Forgot password?” above.
        </p>
      </div>
    </AuthShell>
  );
}
