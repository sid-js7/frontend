import { X } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';

/**
 * Accessible modal built on the native <dialog>: focus is trapped, Esc closes
 * it and the page behind is inert. `busy` blocks closing mid-request;
 * `dismissible={false}` ignores Esc / backdrop clicks (close via the footer only).
 */
export default function Modal({ open, onClose, title, icon: Icon, busy = false, dismissible = true, children, footer, size = 'max-w-lg' }) {
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const requestClose = () => {
    if (!busy) onClose?.();
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        if (dismissible) requestClose();
      }}
      // Browsers may close a modal on Esc even when `cancel` is prevented (e.g. no
      // user interaction since it opened). Keep React and the DOM in sync: reopen
      // if it must stay open, otherwise report the close.
      onClose={() => {
        if (!open) return;
        if (dismissible && !busy) onClose?.();
        else ref.current?.showModal();
      }}
      onClick={(e) => {
        if (dismissible && e.target === ref.current) requestClose(); // click on the backdrop
      }}
      // overflow-visible: browsers default modal dialogs to overflow:auto, and the hud
      // corner ticks (1px outside the box) would add scrollbars. The body scrolls itself.
      className={`m-auto max-h-none w-[calc(100%-1.5rem)] overflow-visible ${size} border border-line bg-surface p-0 text-fg shadow-ink backdrop:bg-black/70 backdrop:backdrop-blur-sm`}
    >
      {open && (
        <div className="hud flex max-h-[calc(100dvh-2rem)] flex-col">
          <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
            <h2 id={titleId} className="flex min-w-0 items-center gap-2 text-2xl leading-none tracking-wide">
              {Icon && <Icon size={20} className="shrink-0 text-brand" />}
              <span className="min-w-0 break-words">{title}</span>
            </h2>
            <button
              type="button"
              onClick={requestClose}
              disabled={busy}
              aria-label="Close"
              className="grid h-9 w-9 shrink-0 place-items-center text-muted transition-colors hover:text-brand disabled:opacity-50"
            >
              <X size={18} />
            </button>
          </header>
          <div className="thin-scroll min-h-0 flex-1 overflow-y-auto px-5 py-5">{children}</div>
          {footer && (
            <footer className="flex flex-col-reverse gap-2 border-t border-line bg-surface-2 px-5 py-3 sm:flex-row sm:justify-end">
              {footer}
            </footer>
          )}
        </div>
      )}
    </dialog>
  );
}
