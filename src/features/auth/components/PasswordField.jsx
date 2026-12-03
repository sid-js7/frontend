import { useState } from 'react';

import { inputCls } from '../utils/fieldStyles';
import { FieldLabel } from './TextField';

/** Password input with show/hide toggle and a Caps Lock warning. `action` sits beside the label (e.g. a link). */
export default function PasswordField({ id, label, error, hint, autoComplete, action, ...props }) {
  const [visible, setVisible] = useState(false);
  const [capsLock, setCapsLock] = useState(false);

  const onKey = (e) => setCapsLock(Boolean(e.getModifierState?.('CapsLock')));
  const describedBy = [error && `${id}-error`, capsLock && `${id}-caps`].filter(Boolean).join(' ') || undefined;

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {action}
      </div>
      <div className="relative mt-1">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          spellCheck={false}
          autoCapitalize="none"
          maxLength={256}
          onKeyDown={onKey}
          onKeyUp={onKey}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={`${inputCls(error)} pr-20`}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-pressed={visible}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-controls={id}
          className="absolute inset-y-0 right-3 font-display text-sm font-bold tracking-wider text-muted uppercase hover:text-brand"
        >
          {visible ? 'Hide' : 'Show'}
        </button>
      </div>
      {capsLock && (
        <p id={`${id}-caps`} className="mt-1.5 text-xs text-warn">
          Caps Lock is on
        </p>
      )}
      {hint && !error && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs text-brand">
          {error}
        </p>
      )}
    </div>
  );
}
