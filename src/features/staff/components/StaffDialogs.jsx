import { Loader2, Mail, UserCheck, UserPlus, UserX } from 'lucide-react';
import { useState } from 'react';

import { Field } from '@/features/admin/components/form';
import Modal from '@/features/admin/components/Modal';
import { controlCls, describedBy } from '@/features/admin/utils/formStyles';
import FormAlert from '@/features/auth/components/FormAlert';
import { TEMP_PASSWORD_TTL_HOURS } from '@/features/auth/utils/passwordPolicy';
import Button from '@/shared/components/ui/Button';

import { useCreateStaffMutation, useDisableStaffMutation, useEnableStaffMutation } from '../api/staffApi';
import { staffName } from '../utils/staff.util';

const Spinner = () => <Loader2 size={18} className="animate-spin" />;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Server error → message, plus field details when the API sent any. */
function ServerError({ error, title }) {
  if (!error) return null;
  return (
    <FormAlert title={title}>
      <p>{error.message}</p>
      {error.details?.length > 0 && (
        <ul className="mt-1 list-disc pl-5">
          {error.details.map((d, i) => (
            <li key={i}>{typeof d?.message === 'string' ? d.message : 'Invalid value'}</li>
          ))}
        </ul>
      )}
    </FormAlert>
  );
}

/* ---------------------------------------------------------------- add */

/**
 * Creates an *admin* account (the API takes no role). The backend emails a
 * temporary password and sign-in link and only reports whether that email
 * went out (`credentialsEmailSent`).
 */
export function AddStaffDialog({ open, onClose, onDone }) {
  const [form, setForm] = useState({ name: '', email: '' });
  const [touched, setTouched] = useState(false);
  const [create, { isLoading, error, reset }] = useCreateStaffMutation();

  const errs = {
    name: !form.name.trim() ? 'Enter their name.' : form.name.trim().length > 80 ? 'Keep it under 80 characters.' : null,
    email: !EMAIL.test(form.email.trim()) ? 'Enter a valid email address.' : form.email.length > 254 ? 'Email is too long.' : null
  };
  const show = (k) => (touched ? errs[k] : null);
  const set = (patch) => {
    if (error) reset();
    setForm((f) => ({ ...f, ...patch }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setTouched(true);
    if (errs.name || errs.email) return;
    try {
      const email = form.email.trim().toLowerCase();
      const res = await create({ name: form.name.trim(), email }).unwrap();
      const to = res?.staff?.email ?? email;
      if (res?.credentialsEmailSent === true) {
        onDone(`Admin account created. Sign-in details were emailed to ${to} (temporary password valid ${TEMP_PASSWORD_TTL_HOURS} hours).`);
      } else {
        onDone(
          `Admin account created, but the sign-in email to ${to} couldn't be sent. Ask them to use “Forgot password” on the sign-in page to set a password.`,
          'warn'
        );
      }
    } catch {
      /* shown below */
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={isLoading}
      title="Add admin"
      icon={UserPlus}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button type="submit" form="add-staff" disabled={isLoading}>
            {isLoading ? <Spinner /> : <UserPlus size={18} />} Create admin
          </Button>
        </>
      }
    >
      <form id="add-staff" onSubmit={onSubmit} noValidate className="space-y-4">
        <ServerError error={error} title="Couldn't create the account" />
        <Field id="staff-name" label="Name" error={show('name')}>
          <input
            id="staff-name"
            autoComplete="off"
            maxLength={80}
            value={form.name}
            onChange={(e) => set({ name: e.target.value })}
            className={controlCls(show('name'))}
            {...describedBy('staff-name', show('name'))}
          />
        </Field>
        <Field id="staff-email" label="Work email" error={show('email')}>
          <input
            id="staff-email"
            type="email"
            autoComplete="off"
            maxLength={254}
            value={form.email}
            onChange={(e) => set({ email: e.target.value })}
            className={controlCls(show('email'))}
            {...describedBy('staff-email', show('email'))}
          />
        </Field>
        <FormAlert tone="info" title="Admin role">
          New accounts are always admins: they run matches, payments and players but can&apos;t manage staff.
        </FormAlert>
        <p className="flex items-start gap-2 text-xs text-muted">
          <Mail size={14} className="mt-px shrink-0" />
          <span>
            We email them a temporary password (valid {TEMP_PASSWORD_TTL_HOURS} hours) and a sign-in link. They choose their own
            password the first time they sign in.
          </span>
        </p>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------ disable */

export function DisableDialog({ staff, open, onClose, onDone }) {
  const [reason, setReason] = useState('');
  const [disable, { isLoading, error }] = useDisableStaffMutation();

  const submit = async () => {
    try {
      await disable({ id: staff._id, reason: reason.trim() || undefined }).unwrap();
      onDone(`${staffName(staff)} is disabled and signed out everywhere.`);
    } catch {
      /* shown below */
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={isLoading}
      title="Disable account"
      icon={UserX}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={isLoading}>
            {isLoading ? <Spinner /> : <UserX size={18} />} Disable account
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <ServerError error={error} title="Couldn't disable the account" />
        <p className="text-sm text-muted">
          <span className="font-semibold text-fg">{staffName(staff)}</span> is signed out of every device right away and can&apos;t
          sign in or request a reset link until you enable the account again.
        </p>
        <Field id="disable-reason" label="Reason (optional)" hint="Kept in the audit log. Up to 255 characters.">
          <textarea
            id="disable-reason"
            rows={3}
            maxLength={255}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className={`resize-y ${controlCls(false)}`}
            {...describedBy('disable-reason', null, true)}
          />
        </Field>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------- enable */

export function EnableDialog({ staff, open, onClose, onDone }) {
  const [enable, { isLoading, error }] = useEnableStaffMutation();
  const submit = async () => {
    try {
      await enable(staff._id).unwrap();
      onDone(`${staffName(staff)} can sign in again.`);
    } catch {
      /* shown below */
    }
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={isLoading}
      title="Enable account"
      icon={UserCheck}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={isLoading}>
            {isLoading ? <Spinner /> : <UserCheck size={18} />} Enable
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <ServerError error={error} title="Couldn't enable the account" />
        <p className="text-sm text-muted">
          <span className="font-semibold text-fg">{staffName(staff)}</span> can sign in again with their existing password. If it
          may have been compromised, ask them to change it with “Forgot password” on the sign-in page.
        </p>
      </div>
    </Modal>
  );
}
