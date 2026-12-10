import { ArrowLeft } from 'lucide-react';

/**
 * Below the lg breakpoint the list and the detail don't sit side by side: the
 * detail replaces the list, and this takes you back. Hidden on desktop.
 */
export default function MobileBack({ onClick, label = 'Back to list' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-9 items-center gap-1.5 justify-self-start border border-line bg-surface px-3 font-display text-sm font-bold tracking-wide text-fg uppercase transition-colors hover:border-brand hover:text-brand lg:hidden"
    >
      <ArrowLeft size={15} className="-mt-0.5" /> {label}
    </button>
  );
}
