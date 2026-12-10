/**
 * Single-choice button row (filters, chart views). Not a form field: use
 * `Segmented` from ./form for that.
 */
export default function ButtonGroup({ options, value, onChange, label, size = 'md', className = '' }) {
  const h = size === 'sm' ? 'h-7 px-2.5 text-xs' : 'h-8 px-3 text-sm';
  return (
    <div role="radiogroup" aria-label={label} className={`inline-flex max-w-full shrink-0 flex-wrap border border-line bg-bg p-0.5 ${className}`}>
      {options.map((o) => {
        const on = o.value === value;
        const Icon = o.icon;
        return (
          <button
            key={o.value || 'all'}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={`inline-flex items-center gap-1.5 font-display font-bold tracking-wide whitespace-nowrap uppercase transition-colors ${h} ${
              on ? 'bg-brand text-white' : 'text-muted hover:text-fg'
            }`}
          >
            {Icon && <Icon size={13} />}
            <span className={Icon ? 'max-sm:sr-only' : undefined}>{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
