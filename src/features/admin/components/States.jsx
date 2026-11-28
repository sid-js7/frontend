import { AlertTriangle, Inbox, Loader2, RotateCw } from 'lucide-react';

/** Loading / empty / error placeholders shared by admin lists. */
export function LoadingState({ label = 'Loading…', className = '' }) {
  return (
    <div role="status" className={`flex items-center justify-center gap-3 py-16 text-muted ${className}`}>
      <Loader2 size={20} className="animate-spin text-brand" />
      <span className="font-display text-lg tracking-wide uppercase">{label}</span>
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, text, action, className = '' }) {
  return (
    <div className={`flex flex-col items-center px-4 py-14 text-center ${className}`}>
      <span className="grid h-14 w-14 -skew-x-6 place-items-center bg-brand/10 text-brand">
        <Icon size={26} />
      </span>
      <p className="mt-4 font-display text-2xl leading-none font-bold tracking-wide uppercase">{title}</p>
      {text && <p className="mt-2 max-w-sm text-sm text-muted">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry, className = '' }) {
  return (
    <div role="alert" className={`flex flex-col items-center px-4 py-14 text-center ${className}`}>
      <AlertTriangle size={28} className="text-brand" />
      <p className="mt-3 font-display text-2xl leading-none font-bold tracking-wide uppercase">Couldn&apos;t load this</p>
      <p className="mt-2 max-w-sm text-sm text-muted">{error?.message ?? 'Something went wrong.'}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex h-10 items-center gap-2 border border-line px-4 font-display text-sm font-bold tracking-wide uppercase transition-colors hover:border-brand hover:text-brand"
        >
          <RotateCw size={15} /> Try again
        </button>
      )}
    </div>
  );
}
