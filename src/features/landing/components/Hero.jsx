import { CalendarClock, KeyRound, Send, ShieldCheck } from 'lucide-react';
import { useRef } from 'react';

import Button from '@/shared/components/ui/Button';
import { SITE } from '@/shared/config/site.config';
import { gsap, prefersReducedMotion, useGSAP } from '@/shared/lib/gsap';

import { STATS, TICKER } from '../data/landing.data';
import HeroVisual from './HeroVisual';

const TRUST = [
  { icon: KeyRound, text: 'Private custom rooms' },
  { icon: ShieldCheck, text: 'Results checked by admins' },
  { icon: CalendarClock, text: 'New lobbies every day' }
];

export default function Hero() {
  const root = useRef(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return undefined;

      // Short intro (~1.2s). Content is plain HTML underneath, so it is readable even if JS is slow.
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      tl.from('[data-h="chip"]', { y: 12, autoAlpha: 0, duration: 0.4 })
        .from('[data-h="line"]', { yPercent: 105, duration: 0.7, stagger: 0.08 }, 0.05)
        .from('[data-h="fade"]', { y: 16, autoAlpha: 0, duration: 0.5, stagger: 0.06 }, 0.35)
        .from('[data-hv="radar"]', { scale: 0.85, autoAlpha: 0, duration: 0.8 }, 0.2)
        .from('[data-hv="blip"]', { scale: 0, autoAlpha: 0, duration: 0.35, stagger: 0.04, ease: 'back.out(3)' }, 0.55)
        .from('[data-hv="card"]', { y: 24, autoAlpha: 0, duration: 0.6 }, 0.45)
        .from('[data-hv="slot"]', { scaleY: 0, duration: 0.3, stagger: 0.02, ease: 'power2.out' }, 0.7)
        .from('[data-h="stat"]', { y: 14, autoAlpha: 0, duration: 0.4, stagger: 0.05 }, 0.55);

      // Count stats up from 0 (final value is already in the markup).
      gsap.utils.toArray('[data-count]').forEach((el) => {
        const target = Number(el.dataset.count);
        const obj = { v: 0 };
        tl.to(obj, { v: target, duration: 1, ease: 'power2.out', onUpdate: () => (el.textContent = String(Math.round(obj.v))) }, 0.6);
      });

      // Background beam drifts slightly on scroll.
      gsap.to('[data-h="beam"]', {
        yPercent: 15,
        ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true }
      });

      // Safety net: never leave the intro half-played (e.g. throttled background tab).
      const t = setTimeout(() => tl.progress(1), 2500);
      return () => clearTimeout(t);
    },
    { scope: root }
  );

  return (
    <>
      <section ref={root} className="relative isolate overflow-hidden">
        {/* Background */}
        <div aria-hidden="true" className="bg-grid absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_at_70%_40%,black_20%,transparent_70%)]" />
        <div
          aria-hidden="true"
          data-h="beam"
          className="absolute top-[-20%] right-[-15%] -z-10 h-[140%] w-[55%] rotate-[18deg] bg-gradient-to-b from-brand/25 via-brand/10 to-transparent blur-3xl"
        />
        <p
          aria-hidden="true"
          className="outline-text pointer-events-none absolute -bottom-6 left-1/2 hidden lg:block -z-10 -translate-x-1/2 font-display text-[22vw] leading-none font-extrabold whitespace-nowrap uppercase italic opacity-[0.07] [--outline-color:var(--fg)]"
        >
          GraxArena
        </p>

        <div className="mx-auto grid max-w-7xl items-center gap-6 px-4 pt-6 pb-8 sm:gap-8 sm:px-6 sm:pt-8 sm:pb-14 md:grid-cols-[1.1fr_0.9fr] md:gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12 lg:px-8 lg:pt-14 lg:pb-20">
          <div>
            <p
              data-h="chip"
              className="inline-flex items-center gap-2 border border-line bg-surface/70 px-3 py-1.5 text-xs font-semibold text-muted backdrop-blur"
            >
              <span className="h-2 w-2 animate-blink rounded-full bg-brand" />
              Custom-room tournaments · <span className="text-fg">BGMI</span> · <span className="text-fg">Free Fire</span>
            </p>

            <h1 className="mt-5 text-[clamp(2.9rem,14vw,6.25rem)] leading-[0.9] md:text-[clamp(3.4rem,7vw,6.75rem)]">
              <span className="block overflow-hidden pb-1">
                <span data-h="line" className="block">
                  Squad up.
                </span>
              </span>
              <span className="block overflow-hidden pb-1">
                <span data-h="line" className="text-brand-gradient block pr-2 italic">
                  Lock in.
                </span>
              </span>
              <span className="block overflow-hidden pb-1">
                <span data-h="line" className="block">
                  Top the board.
                </span>
              </span>
            </h1>

            <p data-h="fade" className="mt-5 max-w-lg text-[15px] leading-relaxed text-muted sm:mt-6 sm:text-lg">
              {SITE.name} hosts BGMI and Free Fire tournaments in private custom rooms, every day. Pick a lobby in our
              Telegram bot, get the room ID the moment it goes live, and climb a leaderboard decided by placement and kills.
            </p>

            <div data-h="fade" className="mt-7 flex gap-3 sm:mt-8">
              <Button href={SITE.telegramBotUrl} size="responsive" className="flex-1 sm:flex-none">
                <Send size={18} /> Open the bot
              </Button>
              <Button to="/#lobbies" variant="outline" size="responsive" className="flex-1 sm:flex-none">
                Browse lobbies
              </Button>
            </div>

            <ul data-h="fade" className="mt-6 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted sm:mt-7 sm:gap-x-6 sm:text-sm">
              {TRUST.map(({ icon: Icon, text }) => (
                <li key={text} className="inline-flex items-center gap-2">
                  <Icon size={15} className="text-brand" /> {text}
                </li>
              ))}
            </ul>
          </div>

          <HeroVisual />
        </div>

        {/* Stats */}
        <div className="mx-auto max-w-7xl px-4 pb-8 sm:px-6 sm:pb-10 lg:px-8">
          <dl className="grid grid-cols-4 gap-px border border-line bg-line">
            {STATS.map((s) => (
              <div key={s.label} data-h="stat" className="bg-surface px-2 py-3 text-center sm:px-5 sm:py-5 sm:text-left">
                <dd className="font-display text-3xl leading-none font-extrabold text-fg sm:text-5xl">
                  <span data-count={s.value}>{s.value}</span>
                  <span className="text-brand">{s.suffix}</span>
                </dd>
                <dt className="mt-1 text-[10px] leading-tight font-medium tracking-wide text-muted uppercase sm:mt-1.5 sm:text-sm">{s.label}</dt>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Map ticker */}
      <div aria-hidden="true" className="relative overflow-hidden border-y border-line bg-surface py-3 sm:py-4">
        <ul className="flex w-max animate-marquee gap-8">
          {[...TICKER, ...TICKER].map((t, i) => (
            <li key={i} className="flex items-center gap-8 font-display text-xl font-bold tracking-wide whitespace-nowrap text-muted uppercase italic sm:text-2xl">
              {t}
              <span className="h-2 w-2 rotate-45 bg-brand" />
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
