/** Hero band at the top of inner pages (legal, contact…). Pure CSS, always visible. */
export default function PageHeader({ eyebrow, title, subtitle, children }) {
  return (
    <section className="relative overflow-hidden border-b border-line">
      <div aria-hidden="true" className="bg-grid absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
      <div
        aria-hidden="true"
        className="absolute -top-40 right-[-10%] h-[28rem] w-[46rem] rotate-[-12deg] bg-brand/15 blur-[90px]"
      />
      <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        {eyebrow && (
          <p className="inline-flex items-center gap-2 font-display text-sm font-bold tracking-[0.25em] text-brand uppercase">
            <span aria-hidden="true" className="h-3 w-1.5 -skew-x-12 bg-brand" />
            {eyebrow}
          </p>
        )}
        <h1 className="mt-3 max-w-4xl text-5xl leading-[0.92] text-fg sm:text-6xl lg:text-7xl">{title}</h1>
        {subtitle && <p className="mt-5 max-w-2xl text-muted sm:text-lg">{subtitle}</p>}
        {children}
      </div>
    </section>
  );
}
