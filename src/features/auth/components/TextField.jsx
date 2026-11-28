import { inputCls } from '../utils/fieldStyles';

export function FieldLabel({ htmlFor, children }) {
  return (
    <label htmlFor={htmlFor} className="font-display text-lg font-semibold tracking-wide text-fg uppercase">
      {children}
    </label>
  );
}

/** Labelled text input with an inline error. */
export default function TextField({ id, label, error, ...props }) {
  return (
    <div>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`mt-1 ${inputCls(error)}`}
        {...props}
      />
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs text-brand">
          {error}
        </p>
      )}
    </div>
  );
}
