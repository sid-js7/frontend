import { ArrowDown, Send } from 'lucide-react';
import { useRef } from 'react';
import { Link } from 'react-router-dom';

import Button from '@/shared/components/ui/Button';
import { SITE } from '@/shared/config/site.config';
import { gsap, prefersLiteMotion, prefersReducedMotion, startIntro, useGSAP } from '@/shared/lib/gsap';

import { STATS, TICKER } from '../data/landing.data';
import HeroVisual from './HeroVisual';

// Stat cell dividers: a 2×2 grid on the narrowest phones (< 380px), one row of 4 from there up.
const STAT_BORDERS = [
  '',
  'border-l',
  'border-t min-[380px]:border-t-0 min-[380px]:border-l',
  'border-l border-t min-[380px]:border-t-0'
];

/** "@GraxArena_Bot" from https://t.me/GraxArena_Bot (falls back to "the GraxArena bot"). */
const botHandle = (() => {
  try {
    const name = new URL(SITE.telegramBotUrl).pathname.replace(/^\/+|\/+$/g, '');
    return name ? `@${name}` : `the ${SITE.name} bot`;
  } catch {
    return `the ${SITE.name} bot`;
  }
})();

/** The gold 4-point spark from the logo crest. */
function Spark({ className = '' }) {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true" className={className}>
      <path d="M6 0l1.6 4.4L12 6 7.6 7.6 6 12 4.4 7.6 0 6l4.4-1.6z" fill="currentColor" />
    </svg>
  );
}

/**
 * One headline line. The slide-up reveal needs the bottom edge clipped, but only
 * the bottom: letter tops, italic edges and the spark stay visible.
 */
function HeadlineLine({ className = '', children }) {
  return (
    <span className="block pb-2 [clip-path:inset(-60%_-60%_0_-60%)]">
      <span data-h="line" className={`block ${className}`}>
        {children}
      </span>
    </span>
  );
}

/*
 * Landing hero, staged like an arena at match time: two sweeping spotlights,
 * a perspective floor and a huge outlined ARENA behind everything. The copy
 * sits on the left, the live drop-zone map (HeroVisual) on the right.
 */
export default function Hero() {
  const root = useRef(null);

  useGSAP(
    () => {
      startIntro();
      if (prefersReducedMotion()) return undefined;
      // Phones/tablets: the full intro, but no scroll-scrubbed parallax afterwards.
      const lite = prefersLiteMotion();

      // Short intro (~1.3s). Content is plain HTML underneath, so it is readable even if JS is slow.
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      tl.from('[data-h="chip"]', { y: 12, autoAlpha: 0, duration: 0.4 })
        .from('[data-h="line"]', { yPercent: 110, duration: 0.75, stagger: 0.09 }, 0.05)
        .fromTo('[data-h="fill"]', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.9, ease: 'power2.inOut' }, 0.45)
        .from('[data-h="spark"]', { scale: 0, rotation: -120, duration: 0.6, ease: 'back.out(3)' }, 0.9)
        .from('[data-h="fade"]', { y: 16, autoAlpha: 0, duration: 0.5, stagger: 0.07 }, 0.4);
      // One-off fades: cheap on phones too (opacity / transform only).
      tl.from('[data-h="floor"]', { autoAlpha: 0, duration: 1.2, ease: 'power1.out' }, 0)
        .from('[data-h="word"]', { yPercent: 30, autoAlpha: 0, duration: 1.4, ease: 'power4.out' }, 0.1)
        .from('[data-h="beam"]', { autoAlpha: 0, duration: 1, ease: 'power1.out' }, 0.2);

      // Count stats up from 0 (final value is already in the markup).
      gsap.utils.toArray('[data-count]').forEach((el) => {
        const target = Number(el.dataset.count);
        const obj = { v: 0 };
        tl.to(obj, { v: target, duration: 1, ease: 'power2.out', onUpdate: () => (el.textContent = String(Math.round(obj.v))) }, 0.7);
      });

      // The ARENA word drifts as you scroll away (desktop only: scrubbing on every touch scroll frame is janky on phones).
      if (!lite) {
        gsap.to('[data-h="word"]', {
          yPercent: -18,
          ease: 'none',
          scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true }
        });
      }

      // Safety net: never leave the intro half-played (e.g. throttled background tab).
      const t = setTimeout(() => tl.progress(1), 2500);
      return () => clearTimeout(t);
    },
    { scope: root }
  );

  return (
    <>
      <section ref={root} data-intro className="relative isolate overflow-hidden">
        {/* ---- Stage ---- */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          {/* phones/tablets: a soft glow plus one swaying spotlight without blur
              (blur is the costly part; rotating a gradient is composited on the GPU) */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_25%_0%,color-mix(in_oklab,var(--brand)_26%,transparent),transparent_70%)] lg:hidden" />
          <div
            data-h="beam"
            className="absolute -top-[6%] left-[-10%] h-[85%] w-[130%] origin-top animate-beam bg-gradient-to-b from-brand/30 via-brand/8 to-transparent opacity-80 will-change-transform [--beam-from:-10deg] [--beam-to:8deg] [clip-path:polygon(47%_0,53%_0,78%_100%,22%_100%)] lg:hidden"
          />
          {/* spotlights */}
          <div
            className="absolute -top-[8%] left-[8%] hidden h-[115%] w-[34rem] origin-top animate-beam bg-gradient-to-b from-brand/35 via-brand/10 to-transparent blur-2xl [--beam-from:-14deg] [--beam-to:6deg] [clip-path:polygon(46%_0,54%_0,100%_100%,0_100%)] lg:block"
          />
          <div
            className="absolute -top-[8%] right-[4%] hidden h-[115%] w-[30rem] origin-top animate-beam bg-gradient-to-b from-fg/10 via-brand/10 to-transparent blur-2xl [--beam-from:12deg] [--beam-to:-4deg] [animation-delay:-4s] [clip-path:polygon(46%_0,54%_0,100%_100%,0_100%)] lg:block"
          />
          {/* arena floor */}
          <div data-h="floor" className="absolute inset-x-0 bottom-0 h-[55%] [perspective:520px]">
            <div className="bg-grid absolute inset-x-[-50%] bottom-0 h-[160%] origin-bottom [transform:rotateX(64deg)] [mask-image:linear-gradient(to_top,black_10%,transparent_75%)]" />
          </div>
          {/* giant ARENA */}
          <p
            data-h="word"
            className="outline-text absolute -bottom-[0.2em] left-1/2 -translate-x-1/2 font-display text-[27vw] leading-none font-extrabold whitespace-nowrap uppercase italic opacity-[0.14] select-none [--outline-color:var(--brand)] dark:opacity-[0.2]"
          >
            Arena
          </p>
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-bg to-transparent" />
        </div>

        {/* side rail, only where there is room outside the content */}
        {/* Vertical text (writing-mode, not a rotated box), centred in the section so it never runs up under the header. */}
        <p
          aria-hidden="true"
          className="absolute top-1/2 left-5 hidden max-h-[80%] -translate-y-1/2 rotate-180 overflow-hidden font-display text-xs font-bold tracking-[0.45em] whitespace-nowrap text-muted uppercase [writing-mode:vertical-rl] 2xl:block"
        >
          <span className="text-brand">◆</span> Daily custom rooms · BGMI · Free Fire
        </p>

        <div className="mx-auto grid max-w-7xl gap-12 px-4 pt-8 pb-16 sm:px-6 sm:pt-12 sm:pb-20 lg:min-h-[calc(100svh-4rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-10 lg:px-8 lg:py-12 xl:gap-16">
          {/* Copy. `@container`: the headline scales with this column, not the window. */}
          <div className="@container max-w-2xl lg:max-w-none">
            <p
              data-h="chip"
              className="cut-sm inline-flex max-w-full items-center gap-2 border border-line bg-surface/90 py-1.5 pr-3 pl-1.5 text-[11px] font-semibold text-muted sm:text-xs lg:bg-surface/70 lg:backdrop-blur"
            >
              <span className="bg-brand px-1.5 py-0.5 font-display text-[11px] font-bold tracking-widest text-white uppercase">Live</span>
              <span className="truncate">
                Daily <span className="hidden min-[380px]:inline">custom-room </span>tournaments · <span className="text-fg">BGMI</span> · <span className="text-fg">Free Fire</span>
              </span>
            </p>

            <h1 className="mt-5 text-[clamp(2.9rem,15.5cqw,6.75rem)] leading-[0.86] sm:mt-6">
              <HeadlineLine>Squad up.</HeadlineLine>
              <HeadlineLine className="relative pr-4 italic">
                {/* offset outline echo behind the filled line */}
                <span aria-hidden="true" className="outline-text absolute top-[0.06em] left-[0.06em] [--outline-color:var(--brand)]">
                  Lock in.
                </span>
                <span data-h="fill" className="text-brand-gradient relative inline-block pr-[0.08em]">
                  Lock in.
                </span>
              </HeadlineLine>
              <HeadlineLine>
                Top the{' '}
                <span className="relative inline-block">
                  board.
                  <span data-h="spark" className="absolute -top-[0.22em] -right-[0.34em] inline-block">
                    <Spark className="block h-[0.36em] w-[0.36em] animate-twinkle text-gold" />
                  </span>
                </span>
              </HeadlineLine>
            </h1>

            <p data-h="fade" className="mt-5 max-w-lg text-base leading-relaxed text-muted sm:mt-6 sm:text-lg">
              Daily <span className="font-semibold text-fg">BGMI</span> and <span className="font-semibold text-fg">Free Fire</span>{' '}
              custom-room tournaments, run right inside Telegram. Pick a lobby, get the room ID from the bot and earn for your{' '}
              <span className="font-semibold text-fg">placement and every kill</span>.
            </p>

            <div data-h="fade" className="mt-7 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:items-center">
              <Button href={SITE.telegramBotUrl} size="responsive" className="w-full sm:w-auto">
                <Send size={18} /> Play on Telegram
              </Button>
              <div className="hidden sm:block">
                <Button to="/#how-it-works" variant="outline" size="responsive">
                  How it works <ArrowDown size={18} />
                </Button>
              </div>
            </div>
            <p data-h="fade" className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-muted sm:justify-start">
              <span>
                Opens <span className="font-semibold text-fg">{botHandle}</span> · No app needed
              </span>
              <Link to="/#how-it-works" className="inline-flex items-center gap-1 font-semibold text-fg hover:text-brand sm:hidden">
                How it works <ArrowDown size={13} />
              </Link>
            </p>

            <dl data-h="fade" className="cut mt-8 grid grid-cols-2 border border-line min-[380px]:grid-cols-4 bg-surface/90 sm:mt-10 lg:bg-surface/60 lg:backdrop-blur">
              {STATS.map((s, i) => (
                <div
                  key={s.label}
                  className={`group relative flex flex-col-reverse justify-end border-line px-2.5 py-3 sm:px-4 sm:py-4 ${STAT_BORDERS[i] ?? ''}`}
                >
                  <span aria-hidden="true" className="absolute top-0 left-2.5 h-0.5 w-6 bg-brand transition-[width] duration-300 group-hover:w-12 sm:left-4" />
                  <dt className="mt-1 text-[10px] leading-tight font-semibold tracking-wide text-muted uppercase sm:text-xs">{s.label}</dt>
                  <dd className="font-display text-3xl leading-none font-extrabold text-fg italic sm:text-4xl">
                    <span data-count={s.value}>{s.value}</span>
                    <span className="text-brand">{s.suffix}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <HeroVisual />
        </div>
      </section>

      {/* Map ticker: a slanted red tape between the hero and the page. overflow-x-clip keeps the tilted ends from widening the page. */}
      <div aria-hidden="true" className="relative z-10 overflow-x-clip">
        <div className="brand-gradient relative -mx-[3%] -rotate-[1.4deg] border-y border-white/20 py-3 shadow-[0_24px_50px_-24px_var(--brand)] sm:py-3.5">
          <div className="stripes absolute inset-0 opacity-60" />
          <ul className="relative flex w-max animate-marquee gap-7">
            {[...TICKER, ...TICKER].map((t, i) => (
              <li key={i} className="flex items-center gap-7 font-display text-xl font-bold tracking-wide whitespace-nowrap text-white uppercase italic sm:text-2xl">
                {t}
                <Spark className="h-3.5 w-3.5 text-white/75" />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}
