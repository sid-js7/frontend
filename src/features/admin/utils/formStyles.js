/** Shared input style for admin forms. */
export const controlCls = (error) =>
  `w-full border bg-bg px-3.5 py-2.5 text-fg transition-colors placeholder:text-muted/70 focus:border-brand focus:outline-none disabled:opacity-60 ${
    error ? 'border-brand' : 'border-line'
  }`;

/** Props that wire an input to its Field's error / hint text. */
export const describedBy = (id, error, hint) => ({
  'aria-invalid': Boolean(error),
  'aria-describedby': error ? `${id}-error` : hint ? `${id}-hint` : undefined
});
