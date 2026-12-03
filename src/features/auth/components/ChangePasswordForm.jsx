import { Loader2, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useSelector } from 'react-redux';

import Button from '@/shared/components/ui/Button';

import { useChangePasswordMutation } from '../api/authApi';
import { selectAdmin } from '../authSlice';
import { policyProblems, validateNewPassword } from '../utils/passwordPolicy';
import FormAlert from './FormAlert';
import NewPasswordFields from './NewPasswordFields';
import PasswordField from './PasswordField';

const EMPTY = { currentPassword: '', newPassword: '', confirmPassword: '' };

/**
 * PUT /app/auth/password. On success the backend ends every session and
 * returns a fresh one for this tab (stored by authApi), so other devices are
 * signed out and other tabs here continue via the shared cookie.
 */
export default function ChangePasswordForm({ onSuccess, submitLabel = 'Update password' }) {
  const admin = useSelector(selectAdmin);
  const [changePassword, { isLoading, error }] = useChangePasswordMutation();
  const [form, setForm] = useState(EMPTY);
  const [fieldErrors, setFieldErrors] = useState({});
  const [done, setDone] = useState(false);

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setFieldErrors((fe) => ({ ...fe, [name]: undefined }));
    setDone(false);
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (isLoading) return;

    const errs = validateNewPassword(form, admin?.email);
    if (!form.currentPassword) errs.currentPassword = 'Enter your current password.';
    else if (!errs.newPassword && form.newPassword === form.currentPassword)
      errs.newPassword = 'New password must be different from the current password.';
    setFieldErrors(errs);
    if (Object.keys(errs).length) return;

    try {
      await changePassword({ currentPassword: form.currentPassword, newPassword: form.newPassword }).unwrap();
      setForm(EMPTY);
      setDone(true);
      onSuccess?.();
    } catch {
      // Never keep a rejected password around.
      setForm((f) => ({ ...f, currentPassword: '' }));
    }
  };

  const problems = policyProblems(error);

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {error && (
        <FormAlert title={error.status === 0 ? 'Server unreachable' : 'Could not change password'}>
          {error.message}
          {problems.length > 0 && (
            <ul className="mt-1 list-disc pl-4">
              {problems.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          )}
        </FormAlert>
      )}
      {done && (
        <FormAlert tone="info" title="Password updated">
          Every other device was signed out.
        </FormAlert>
      )}

      <PasswordField
        id="current-password"
        name="currentPassword"
        label={admin?.mustChangePassword ? 'Temporary password' : 'Current password'}
        autoComplete="current-password"
        value={form.currentPassword}
        onChange={onChange}
        error={fieldErrors.currentPassword}
        hint={admin?.mustChangePassword ? 'The one from your sign-in email.' : undefined}
      />
      <NewPasswordFields values={form} onChange={onChange} errors={fieldErrors} email={admin?.email} />

      <Button type="submit" size="lg" className="w-full" disabled={isLoading} aria-busy={isLoading}>
        {isLoading ? (
          <>
            <Loader2 size={18} className="animate-spin" /> Saving
          </>
        ) : (
          <>
            <ShieldCheck size={18} /> {submitLabel}
          </>
        )}
      </Button>
    </form>
  );
}
