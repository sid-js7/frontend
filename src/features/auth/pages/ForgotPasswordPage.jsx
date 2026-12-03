import { ArrowLeft, Loader2, MailCheck, Send } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import Button from '@/shared/components/ui/Button';
import { SITE } from '@/shared/config/site.config';

import { useForgotPasswordMutation } from '../api/authApi';
import AuthShell from '../components/AuthShell';
import FormAlert from '../components/FormAlert';
import TextField from '../components/TextField';
import { EMAIL_REGEX } from '../utils/passwordPolicy';
import { ADMIN_LOGIN } from '../utils/redirect';

const LINK_TTL_MINUTES = 30; // ADMIN_AUTH_CONFIG.PASSWORD_RESET_TTL_MINUTES

/**
 * POST /app/auth/forgot-password. The backend answers the same way whether or
 * not the email has an account, so this page never says which it was.
 */
export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [fieldError, setFieldError] = useState(null);
  const [sentTo, setSentTo] = useState(null);
  const [requestReset, { isLoading, error, reset }] = useForgotPasswordMutation();

  useEffect(() => {
    document.title = `Reset your password — ${SITE.name}`;
  }, []);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (isLoading) return;
    const value = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(value)) {
      setFieldError('Enter a valid email address.');
      return;
    }
    try {
      await requestReset({ email: value }).unwrap();
      setSentTo(value);
    } catch {
      /* shown below */
    }
  };

  if (sentTo) {
    return (
      <AuthShell title="Check your inbox">
        <span className="grid h-14 w-14 -skew-x-6 place-items-center bg-up/15 text-up">
          <MailCheck size={28} />
        </span>
        <h1 className="mt-5 text-5xl leading-none font-bold text-fg">Check your email</h1>
        <p className="mt-3 text-muted">
          If <span className="font-semibold break-all text-fg">{sentTo}</span> belongs to an active staff account, a reset link is on
          its way. It works once and expires in {LINK_TTL_MINUTES} minutes.
        </p>
        <ul className="mt-5 space-y-1.5 text-sm text-muted">
          <li>• Look in spam or promotions if it hasn&apos;t arrived in a few minutes.</li>
          <li>• Only one email is sent per account every few minutes.</li>
          <li>• Disabled accounts don&apos;t receive links — ask a super admin to enable yours first.</li>
        </ul>
        <Button to={ADMIN_LOGIN} variant="outline" size="lg" className="mt-8 w-full">
          <ArrowLeft size={18} /> Back to sign in
        </Button>
        <button
          type="button"
          onClick={() => {
            setSentTo(null);
            reset();
          }}
          className="mx-auto mt-4 block text-sm text-muted underline-offset-4 hover:text-brand hover:underline"
        >
          Use a different email
        </button>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Forgot password">
      <h1 className="text-5xl leading-none font-bold text-fg">Reset your password</h1>
      <p className="mt-2 text-muted">Enter your staff email and we&apos;ll send you a link to choose a new password.</p>

      {error && (
        <div className="mt-6">
          <FormAlert title={error.status === 429 ? 'Too many requests' : error.status === 0 ? 'Server unreachable' : 'Something went wrong'}>
            {error.message}
          </FormAlert>
        </div>
      )}

      <form onSubmit={onSubmit} noValidate className="mt-6 space-y-5">
        <TextField
          id="forgot-email"
          name="email"
          label="Email"
          type="email"
          inputMode="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={254}
          autoFocus
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setFieldError(null);
          }}
          error={fieldError}
          placeholder="admin@graxarena.com"
        />
        <Button type="submit" size="lg" className="w-full" disabled={isLoading} aria-busy={isLoading}>
          {isLoading ? <Loader2 size={20} className="animate-spin" /> : <Send size={18} />}
          {isLoading ? 'Sending' : 'Send reset link'}
        </Button>
      </form>

      <Link
        to={ADMIN_LOGIN}
        className="mt-6 inline-flex items-center gap-1.5 border-t border-line pt-5 text-sm text-muted transition-colors hover:text-brand"
      >
        <ArrowLeft size={15} /> Back to sign in
      </Link>
    </AuthShell>
  );
}
