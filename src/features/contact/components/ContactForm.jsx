import { CheckCircle2, Send } from 'lucide-react';
import { useState } from 'react';

import Button from '@/shared/components/ui/Button';
import { SITE } from '@/shared/config/site.config';

import { LIMITS, sanitizeContact, TOPICS, validateContact } from '../utils/contactValidation';

const EMPTY = { name: '', email: '', telegram: '', topic: '', message: '' };

function Field({ id, label, error, optional, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 flex items-baseline justify-between font-display text-sm font-bold tracking-wider uppercase">
        {label}
        {optional && <span className="font-sans tracking-normal text-muted normal-case">Optional</span>}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs text-brand">
          {error}
        </p>
      )}
    </div>
  );
}

const inputCls = (err) =>
  `w-full border bg-bg px-4 py-3 text-fg placeholder:text-muted/70 transition-colors focus:border-brand focus:outline-none ${
    err ? 'border-brand' : 'border-line'
  }`;

/**
 * There is no public contact endpoint yet, so the form opens the visitor's
 * email app with the message pre-filled. Nothing is sent to any server from
 * this page.
 */
export default function ContactForm() {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [done, setDone] = useState(false);

  const onChange = (e) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }));
  };

  const onSubmit = (e) => {
    e.preventDefault();
    const clean = sanitizeContact(values);
    const errs = validateContact(clean);
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const subject = `[${clean.topic}] ${clean.name}`;
    const body = [
      `Name: ${clean.name}`,
      `Email: ${clean.email}`,
      clean.telegram ? `Telegram: @${clean.telegram}` : null,
      `Topic: ${clean.topic}`,
      '',
      clean.message
    ]
      .filter((l) => l !== null)
      .join('\n');

    window.location.href = `mailto:${SITE.supportEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setDone(true);
    setValues(EMPTY);
  };

  if (done) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-16 text-center" role="status">
        <CheckCircle2 size={56} className="text-brand" />
        <h3 className="text-4xl leading-none font-bold">Almost there</h3>
        <p className="max-w-sm text-sm text-muted">
          Your email app should have opened with the message ready — just hit send. If it didn&apos;t, email us at{' '}
          <span className="text-fg">{SITE.supportEmail}</span>.
        </p>
        <Button variant="outline" onClick={() => setDone(false)}>
          Write another
        </Button>
      </div>
    );
  }

  const aria = (k) => ({ 'aria-invalid': Boolean(errors[k]), 'aria-describedby': errors[k] ? `c-${k}-error` : undefined });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="c-name" label="Name" error={errors.name}>
          <input id="c-name" name="name" autoComplete="name" maxLength={LIMITS.name} value={values.name} onChange={onChange} className={inputCls(errors.name)} placeholder="Your name" {...aria('name')} />
        </Field>
        <Field id="c-email" label="Email" error={errors.email}>
          <input id="c-email" name="email" type="email" autoComplete="email" maxLength={LIMITS.email} value={values.email} onChange={onChange} className={inputCls(errors.email)} placeholder="you@example.com" {...aria('email')} />
        </Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="c-telegram" label="Telegram" optional error={errors.telegram}>
          <input id="c-telegram" name="telegram" autoComplete="off" maxLength={LIMITS.telegram + 1} value={values.telegram} onChange={onChange} className={inputCls(errors.telegram)} placeholder="@username" {...aria('telegram')} />
        </Field>
        <Field id="c-topic" label="Topic" error={errors.topic}>
          <select id="c-topic" name="topic" value={values.topic} onChange={onChange} className={inputCls(errors.topic)} {...aria('topic')}>
            <option value="">Select a topic</option>
            {TOPICS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field id="c-message" label="Message" error={errors.message}>
        <textarea id="c-message" name="message" rows={5} maxLength={LIMITS.message} value={values.message} onChange={onChange} className={`${inputCls(errors.message)} resize-y`} placeholder="Include your player ID and match name if this is about a match." {...aria('message')} />
        <p className="mt-1 text-right text-[0.6875rem] text-muted">
          {values.message.length}/{LIMITS.message}
        </p>
      </Field>
      <p className="text-xs text-muted">Never share your UPI PIN, OTP or passwords — our team will never ask for them.</p>
      <Button type="submit" size="lg" className="w-full sm:w-auto">
        <Send size={18} /> Send message
      </Button>
    </form>
  );
}
