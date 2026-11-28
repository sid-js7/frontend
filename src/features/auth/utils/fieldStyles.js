/** Shared input style for the admin forms. */
export const inputCls = (error) =>
  `w-full border bg-bg px-4 py-3 text-fg transition-colors placeholder:text-muted/70 focus:border-brand focus:outline-none ${
    error ? 'border-brand' : 'border-line'
  }`;
