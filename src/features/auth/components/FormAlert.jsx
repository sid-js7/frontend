import { AlertTriangle, Info } from 'lucide-react';

const TONES = {
  error: 'border-brand bg-brand/10 text-brand',
  warn: 'border-warn bg-warn/10 text-warn',
  info: 'border-line bg-surface-2 text-fg'
};

/** Inline alert box for form-level errors / notices. */
export default function FormAlert({ tone = 'error', title, children }) {
  const Icon = tone === 'info' ? Info : AlertTriangle;
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`flex gap-3 border px-4 py-3 text-sm ${TONES[tone]}`}>
      <Icon size={18} className="mt-0.5 shrink-0" />
      <div className="min-w-0">
        {title && <p className="font-display text-lg leading-tight font-bold tracking-wide uppercase">{title}</p>}
        <div className="text-fg/80">{children}</div>
      </div>
    </div>
  );
}
