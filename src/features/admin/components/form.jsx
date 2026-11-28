import { useId } from 'react';

/** Small form kit for admin screens (labels, inputs, segmented choices). */

export function Field({ id, label, hint, error, children, className = '' }) {
  return (
    <div className={`min-w-0 ${className}`}>
      <label htmlFor={id} className="font-display text-base font-semibold tracking-wide text-fg uppercase">
        {label}
      </label>
      <div className="mt-1">{children}</div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs text-brand">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="mt-1.5 text-xs text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

/**
 * Radio group rendered as buttons. Wraps onto new lines instead of
 * overflowing on narrow screens.
 */
export function Segmented({ label, value, options, onChange, disabled = false, hint }) {
  const name = useId();
  return (
    <fieldset className="min-w-0" disabled={disabled}>
      <legend className="font-display text-base font-semibold tracking-wide text-fg uppercase">{label}</legend>
      <div className="mt-1 flex flex-wrap gap-1.5">
        {options.map((o) => {
          const active = o.value === value;
          return (
            <label
              key={o.value}
              className={`relative cursor-pointer border px-3 py-2 font-display text-sm font-bold tracking-wide uppercase transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand ${
                active ? 'border-brand bg-brand text-white' : 'border-line bg-bg text-muted hover:border-brand/60 hover:text-fg'
              } ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
            >
              <input
                type="radio"
                name={name}
                value={o.value}
                checked={active}
                onChange={() => onChange(o.value)}
                className="sr-only"
              />
              {o.label}
            </label>
          );
        })}
      </div>
      {hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
    </fieldset>
  );
}
