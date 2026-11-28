export default function PageLoader({ label = 'Loading', className = 'min-h-[70vh]' }) {
  return (
    <div className={`grid place-items-center ${className}`} role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-3">
        <div className="flex gap-1.5" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="h-7 w-2 -skew-x-12 animate-pulse bg-brand" style={{ animationDelay: `${i * 150}ms` }} />
          ))}
        </div>
        <span className="font-display text-sm font-bold tracking-[0.3em] text-muted uppercase">{label}</span>
      </div>
    </div>
  );
}
