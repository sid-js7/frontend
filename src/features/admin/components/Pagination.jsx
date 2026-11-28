import { ChevronLeft, ChevronRight } from 'lucide-react';

const btn =
  'inline-flex h-9 items-center gap-1 border border-line bg-surface px-3 font-display text-sm font-bold tracking-wide uppercase transition-colors hover:border-brand hover:text-brand disabled:pointer-events-none disabled:opacity-40';

/** Prev / next pager for the backend's `meta.pagination` shape. */
export default function Pagination({ pagination, onPage, disabled = false, noun = 'items' }) {
  const { page = 1, totalPages = 1, totalDocs = 0 } = pagination ?? {};
  if (totalDocs === 0 || totalPages <= 1) return null;
  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-muted">
        {totalDocs} {noun} · page {page} of {Math.max(totalPages, 1)}
      </p>
      <div className="flex gap-2">
        <button type="button" className={btn} disabled={disabled || page <= 1} onClick={() => onPage(page - 1)}>
          <ChevronLeft size={16} /> Prev
        </button>
        <button type="button" className={btn} disabled={disabled || page >= totalPages} onClick={() => onPage(page + 1)}>
          Next <ChevronRight size={16} />
        </button>
      </div>
    </nav>
  );
}
