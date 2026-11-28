import { Loader2, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useSelector } from 'react-redux';

import Button from '@/shared/components/ui/Button';

import { useChangePasswordMutation } from '../api/authApi';
import { selectAdmin } from '../authSlice';
import { passwordChecks } from '../utils/passwordPolicy';
import FormAlert from './FormAlert';
import PasswordField from './PasswordField';
import PasswordStrength from './PasswordStrength';

const EMPTY = { currentPassword: '', newPassword: '', confirmPassword: '' };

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

    const errs = {};
    if (!form.currentPassword) errs.currentPassword = 'Enter your current password.';
    if (!passwordChecks(form.newPassword, admin?.email).every((c) => c.ok))
      errs.newPassword = 'The new password does not meet every requirement below.';
    else if (form.newPassword === form.currentPassword) errs.newPassword = 'Choose a password you have not used here.';
    if (form.confirmPassword !== form.newPassword) errs.confirmPassword = 'Passwords do not match.';
    setFieldErrors(errs);
    if (Object.keys(errs).length) return;

    try {
      await changePassword({ currentPassword: form.currentPassword, newPassword: form.newPassword }).unwrap();
      setForm(EMPTY);
      setDone(true);
      onSuccess?.();
    } catch {
      setForm((f) => ({ ...f, currentPassword: '' }));
    }
  };

  const serverProblems = error?.details?.map((d) => d?.message).filter((m) => typeof m === 'string') ?? [];

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {error && (
        <FormAlert title={error.status === 0 ? 'Server unreachable' : 'Could not change password'}>
          {error.message}
          {serverProblems.length > 0 && (
            <ul className="mt-1 list-disc pl-4">
              {serverProblems.map((m) => (
                <li key={m}>Password {m}.</li>
              ))}
            </ul>
          )}
        </FormAlert>
      )}
      {done && (
        <FormAlert tone="info" title="Password updated">
          Your other sessions were signed out.
        </FormAlert>
      )}

      <PasswordField
        id="current-password"
        name="currentPassword"
        label="Current password"
        autoComplete="current-password"
        value={form.currentPassword}
        onChange={onChange}
        error={fieldErrors.currentPassword}
        hint={admin?.mustChangePassword ? 'The temporary password you were given.' : undefined}
      />
      <PasswordField
        id="new-password"
        name="newPassword"
        label="New password"
        autoComplete="new-password"
        value={form.newPassword}
        onChange={onChange}
        error={fieldErrors.newPassword}
      />
      <PasswordStrength password={form.newPassword} email={admin?.email} />
      <PasswordField
        id="confirm-password"
        name="confirmPassword"
        label="Confirm new password"
        autoComplete="new-password"
        value={form.confirmPassword}
        onChange={onChange}
        error={fieldErrors.confirmPassword}
      />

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
