import { AlertTriangle, CheckCircle2, X } from 'lucide-react';

/**
 * One-line result banner after an action. `flash` is `{ text, tone }` where
 * tone is 'ok' (default) or 'warn' (it worked, but something needs a look).
 */
export default function Flash({ flash, onDismiss }) {
  if (!flash?.text) return null;
  const warn = flash.tone === 'warn';
  return (
    <div
      role={warn ? 'alert' : 'status'}
      className={`flex items-start gap-3 border px-4 py-3 text-sm ${warn ? 'border-warn/50 bg-warn/10' : 'border-up/40 bg-up/10'}`}
    >
      {warn ? (
        <AlertTriangle size={18} className="mt-0.5 shrink-0 text-warn" />
      ) : (
        <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-up" />
      )}
      <p className="min-w-0 flex-1 break-words text-fg">{flash.text}</p>
      <button type="button" onClick={onDismiss} aria-label="Dismiss" className="shrink-0 text-muted hover:text-fg">
        <X size={16} />
      </button>
    </div>
  );
}
