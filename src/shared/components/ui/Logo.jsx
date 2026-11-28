import { useId } from 'react';
import { Link } from 'react-router-dom';

/** Shield mark + wordmark. `tone="light"` is for red panels. */
export default function Logo({ className = '', tone = 'default', to = '/' }) {
  const light = tone === 'light';
  const gid = useId();
  return (
    <Link to={to} aria-label="GraxArena home" className={`group inline-flex items-center gap-2.5 ${className}`}>
      <svg viewBox="0 0 40 44" className="h-9 w-8 shrink-0 transition-transform duration-300 group-hover:-rotate-6" aria-hidden="true">
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={light ? '#ffffff' : '#ff3d58'} />
            <stop offset="1" stopColor={light ? '#ffd6dc' : '#b00c23'} />
          </linearGradient>
        </defs>
        <path d="M20 1 38 8v15c0 10-7.5 17-18 20C9.5 40 2 33 2 23V8z" fill={`url(#${gid})`} />
        <path
          d="M27.5 15.5A9 9 0 1 0 28.6 25H20.5v-4.6h4"
          fill="none"
          stroke={light ? '#b00c23' : '#fff'}
          strokeWidth="3.6"
          strokeLinecap="square"
        />
      </svg>
      <span className={`font-display text-2xl leading-none font-extrabold tracking-tight uppercase italic ${light ? 'text-white' : 'text-fg'}`}>
        Grax<span className={light ? 'text-white/75' : 'text-brand'}>Arena</span>
      </span>
    </Link>
  );
}
