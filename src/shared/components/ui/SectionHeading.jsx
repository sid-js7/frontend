/**
 * Section title: small eyebrow tag, big condensed heading, optional intro line.
 * `index` (e.g. 1) adds a large outlined section number behind the heading,
 * which gives long pages like the landing a steady rhythm.
 */
export default function SectionHeading({ eyebrow, title, subtitle, index, align = 'left', className = '' }) {
  const center = align === 'center';
  return (
    <div data-reveal className={`relative isolate ${center ? 'mx-auto max-w-3xl text-center' : 'max-w-2xl'} ${className}`}>
      {index != null && (
        <span
          aria-hidden="true"
          className={`outline-text pointer-events-none absolute -top-[0.58em] -z-10 font-display text-[6rem] leading-none font-extrabold italic opacity-30 select-none [--outline-color:var(--brand)] sm:text-[8rem] dark:opacity-40 ${
            center ? 'left-1/2 -translate-x-1/2' : '-left-[0.06em]'
          }`}
        >
          {String(index).padStart(2, '0')}
        </span>
      )}
      {eyebrow && (
        <p className={`inline-flex items-center gap-2 font-display text-sm font-bold tracking-[0.25em] text-brand uppercase ${center ? 'justify-center' : ''}`}>
          <span aria-hidden="true" className="h-3 w-1.5 -skew-x-12 bg-brand" />
          {eyebrow}
        </p>
      )}
      <h2 className="mt-2.5 text-[2.5rem] leading-[0.95] text-fg sm:mt-3 sm:text-5xl lg:text-6xl">{title}</h2>
      {subtitle && <p className={`mt-3 text-[15px] text-muted sm:mt-4 sm:text-lg ${center ? 'mx-auto max-w-xl' : 'max-w-xl'}`}>{subtitle}</p>}
    </div>
  );
}
