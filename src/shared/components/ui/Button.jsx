import { Link } from 'react-router-dom';

const variants = {
  primary: 'brand-gradient text-white shadow-[0_12px_30px_-12px_var(--brand)] hover:brightness-110',
  outline: 'border border-line bg-surface/60 text-fg backdrop-blur hover:border-brand hover:text-brand',
  white: 'bg-white text-brand-strong hover:bg-white/90',
  ghost: 'text-fg hover:text-brand'
};

const sizes = {
  sm: 'h-10 px-4 text-sm',
  md: 'h-11 px-5 text-base',
  lg: 'h-13 px-7 text-lg',
  /** Compact on phones, large from sm up. */
  responsive: 'h-12 px-4 text-base sm:h-13 sm:px-7 sm:text-lg'
};

/**
 * One button for internal links (`to`), external links (`href`, always opened
 * safely in a new tab) and plain buttons.
 * Only colour/filter/translate transition, so GSAP tweens never fight it.
 */
export default function Button({ to, href, variant = 'primary', size = 'md', className = '', children, ...rest }) {
  const cls = `cut group relative inline-flex items-center justify-center gap-2 overflow-hidden font-display font-bold tracking-wide whitespace-nowrap uppercase transition-[background-color,color,border-color,filter,translate] duration-200 hover:-translate-y-0.5 active:translate-y-0 disabled:pointer-events-none disabled:opacity-60 ${variants[variant]} ${sizes[size]} ${className}`;

  const inner = (
    <>
      {variant === 'primary' && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 bg-white/25 group-hover:animate-sheen"
        />
      )}
      <span className="relative inline-flex items-center gap-2">{children}</span>
    </>
  );

  if (to) {
    return (
      <Link to={to} className={cls} {...rest}>
        {inner}
      </Link>
    );
  }
  if (href) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={cls} {...rest}>
        {inner}
      </a>
    );
  }
  return (
    <button type="button" className={cls} {...rest}>
      {inner}
    </button>
  );
}
