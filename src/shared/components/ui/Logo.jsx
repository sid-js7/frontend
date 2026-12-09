import { useId } from 'react';
import { Link } from 'react-router-dom';

/*
 * GraxArena brand art. The same shapes live as static files in public/brand/
 * and public/favicon.svg; change both together.
 *
 * Mark: a horned esports crest split into a lit and a shaded facet, with an
 * italic block "G" and a gold spark. Wordmark: custom blocky letters with the
 * site's cut-corner language (top-left and bottom-right chamfers), set at -12°.
 */
const CREST_LEFT = 'M32 2 24 9H9L3 3v33l29 26z';
const CREST_RIGHT = 'M32 2l8 7h15l6-6v33L32 62z';
const CREST_BEVEL = 'M32 7.4 26.2 12.6H11.4L7.6 8.8v25.6L32 56.3l24.4-21.9V8.8l-3.8 3.8H37.8z';
const CREST_G = 'M24 0H4L0 4V26H20.5L24 22.5V11.18H12V17.68H17.5V19.5H6.5V6.5H24Z';
const SPARK = 'M52 0l1.6 4.4L58 6l-4.4 1.6L52 12l-1.6-4.4L46 6l4.4-1.6z';

const WORD_GRAX =
  'M24 0H5L0 5V40H20L24 36V17.2H12V25.2H16V32H8V8H24ZM32 0H46L51 5V17.2L48 21.2L51 25.2V36L47 40H43V25.2H35V40H27V5ZM35 8V17.2H43V8ZM54 40V8L62 0H70L78 8V36L74 40H70V28.8H62V40ZM62 20.8V12L66 8L70 12V20.8ZM81 0L91 0L93 5.71L95 0L105 0L98 20L105 40L95 40L93 34.29L91 40L81 40L88 20Z';
const WORD_ARENA =
  'M108 40V8L116 0H124L132 8V36L128 40H124V28.8H116V40ZM116 20.8V12L120 8L124 12V20.8ZM140 0H154L159 5V17.2L156 21.2L159 25.2V36L155 40H151V25.2H143V40H135V5ZM143 8V17.2H151V8ZM167 0H182V8H170V16.5H180V23.5H170V32H182V36L178 40H162V5ZM185 40V5L190 0H193L201 19.75V0H209V36L205 40H201L193 20.25V40ZM212 40V8L220 0H228L236 8V36L232 40H228V28.8H220V40ZM220 20.8V12L224 8L228 12V20.8Z';
const WORD_VIEWBOX = '0 0 244.6 40';

const TONES = {
  default: {
    lit: ['#ff4d66', '#e3132f'],
    shade: ['#c80f2a', '#760414'],
    ink: '#ffffff',
    inkShadow: '#5c0310',
    bevel: '#ffffff',
    grax: 'currentColor',
    arena: ['#ff4560', '#e3132f', '#b00c23'],
  },
  // For red panels: white crest, red G, all-white wordmark.
  light: {
    lit: ['#ffffff', '#ffe1e6'],
    shade: ['#ffcdd5', '#f2aab6'],
    ink: '#b00c23',
    inkShadow: '#b00c23',
    bevel: '#b00c23',
    grax: '#ffffff',
    arena: null,
  },
};

/** `useId` output is not always a valid url(#…) fragment, so keep it to safe characters. */
function useSvgId() {
  return `ga${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
}

/** The crest on its own (64×64 art). Size it with className, e.g. `h-10 w-10`. */
export function BrandMark({ tone = 'default', spark = true, className = '', ...rest }) {
  const t = TONES[tone] ?? TONES.default;
  const id = useSvgId();
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false" {...rest}>
      <defs>
        <linearGradient id={`${id}l`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={t.lit[0]} />
          <stop offset="1" stopColor={t.lit[1]} />
        </linearGradient>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={t.shade[0]} />
          <stop offset="1" stopColor={t.shade[1]} />
        </linearGradient>
      </defs>
      <path d={CREST_LEFT} fill={`url(#${id}l)`} />
      <path d={CREST_RIGHT} fill={`url(#${id}s)`} />
      <path d={CREST_BEVEL} fill="none" stroke={t.bevel} strokeOpacity=".3" strokeWidth="1.2" />
      <path d={CREST_G} transform="translate(23.9 19.3) skewX(-10)" fill={t.inkShadow} fillOpacity=".4" />
      <path d={CREST_G} transform="translate(22.3 17.5) skewX(-10)" fill={t.ink} />
      {spark && (
        <path
          d={SPARK}
          fill="#ffc23d"
          className="origin-center animate-twinkle transition-transform duration-500 [transform-box:fill-box] group-hover:scale-125 group-hover:rotate-90"
        />
      )}
    </svg>
  );
}

/** The GRAXARENA letters on their own. Size it by height, e.g. `h-5`; width follows. */
export function BrandWordmark({ tone = 'default', className = '' }) {
  const t = TONES[tone] ?? TONES.default;
  const id = useSvgId();
  return (
    <svg
      viewBox={WORD_VIEWBOX}
      className={`w-auto ${className}`}
      style={{ aspectRatio: '244.6 / 40' }}
      aria-hidden="true"
      focusable="false"
    >
      {t.arena && (
        <defs>
          <linearGradient id={`${id}a`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={t.arena[0]} />
            <stop offset=".55" stopColor={t.arena[1]} />
            <stop offset="1" stopColor={t.arena[2]} />
          </linearGradient>
        </defs>
      )}
      <g transform="translate(8.5 0) skewX(-12)" fillRule="evenodd">
        <path d={WORD_GRAX} fill={t.grax} />
        <path d={WORD_ARENA} fill={t.arena ? `url(#${id}a)` : '#ffffff'} fillOpacity={t.arena ? 1 : 0.78} />
      </g>
    </svg>
  );
}

/** Crest + wordmark, linked home. `tone="light"` is for red panels. */
export default function Logo({ className = '', tone = 'default', to = '/' }) {
  const light = tone === 'light';
  return (
    <Link
      to={to}
      aria-label="GraxArena home"
      className={`group inline-flex shrink-0 items-center gap-2.5 ${light ? 'text-white' : 'text-fg'} ${className}`}
    >
      <BrandMark
        tone={tone}
        className="h-10 w-10 shrink-0 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:-rotate-6"
      />
      <BrandWordmark tone={tone} className="h-[19px]" />
    </Link>
  );
}
