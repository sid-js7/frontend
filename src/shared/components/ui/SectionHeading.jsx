/** Section title: small eyebrow tag, big condensed heading, optional intro line. */
export default function SectionHeading({ eyebrow, title, subtitle, align = 'left', className = '' }) {
  const center = align === 'center';
  return (
    <div data-reveal className={`${center ? 'mx-auto max-w-3xl text-center' : 'max-w-2xl'} ${className}`}>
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
