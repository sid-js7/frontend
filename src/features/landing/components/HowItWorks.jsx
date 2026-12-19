import { ArrowLeft, EllipsisVertical, Mic, Paperclip, Send, Sticker } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import Button from '@/shared/components/ui/Button';
import SectionHeading from '@/shared/components/ui/SectionHeading';
import { SITE } from '@/shared/config/site.config';
import { useReveal } from '@/shared/hooks/useReveal';

import { STEPS } from '../data/landing.data';

/*
 * A phone with the bot open. The screenshots (public/bot) are only the chat;
 * Telegram's header and message box are drawn here so they stay sharp and stay
 * put while the chat changes. Both are sized in cqw, so they scale with the
 * phone. Telegram's dark colours are fixed on purpose: the screenshots do not
 * follow the site theme.
 */
function Phone({ className = '', children }) {
  return (
    <div className={`rounded-[2.1rem] border border-line bg-[#05070b] p-2 shadow-ink ${className}`}>
      <div className="@container overflow-hidden rounded-[1.6rem] bg-[#101823] ring-1 ring-white/10">
        <div aria-hidden="true" className="flex items-center gap-[3.5cqw] bg-[#1c2533] px-[5cqw] pt-[4.5cqw] pb-[3.5cqw] text-left text-white">
          <ArrowLeft className="h-[6cqw] w-[6cqw] shrink-0" />
          <img src="/bot/avatar.webp" alt="" width="106" height="106" loading="lazy" decoding="async" className="h-[12cqw] w-[12cqw] shrink-0 rounded-full" />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="text-[5cqw] font-semibold">Grax Arena</p>
            <p className="text-[3.8cqw] text-[#8394a8]">bot</p>
          </div>
          <EllipsisVertical className="h-[6cqw] w-[6cqw] shrink-0" />
        </div>

        <div className="relative aspect-[900/1430] overflow-hidden">{children}</div>

        <div aria-hidden="true" className="flex items-center gap-[2.5cqw] px-[3cqw] pt-[2.5cqw] pb-[4.5cqw] text-left">
          <span className="flex h-[11cqw] flex-1 items-center gap-[3cqw] rounded-full bg-[#212b3a] px-[4cqw] text-[4.4cqw] text-[#7f8fa3]">
            <Sticker className="h-[5.5cqw] w-[5.5cqw] shrink-0" />
            <span className="flex-1">Message</span>
            <Paperclip className="h-[5.5cqw] w-[5.5cqw] shrink-0" />
          </span>
          <span className="grid h-[11cqw] w-[11cqw] shrink-0 place-items-center rounded-full bg-[#2399ef] text-white">
            <Mic className="h-[5.5cqw] w-[5.5cqw]" />
          </span>
        </div>
      </div>
    </div>
  );
}

function Shot({ step, className = '', ...rest }) {
  return (
    <img
      src={`${step.screen}-900.webp`}
      srcSet={`${step.screen}-600.webp 600w, ${step.screen}-900.webp 900w`}
      sizes="(min-width: 1024px) 320px, 270px"
      alt={step.alt}
      width="900"
      height="1430"
      loading="lazy"
      decoding="async"
      className={`absolute inset-0 h-full w-full text-xs text-white/70 ${className}`}
      {...rest}
    />
  );
}

/** Index of the step at the middle of the window (the last one whose top has passed it). */
function useStepInView(listRef) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const items = [...(listRef.current?.children ?? [])];
    if (!items.length || !('IntersectionObserver' in window)) return undefined;
    // The observed area is the top half of the window, so this fires each time a step crosses the middle.
    const io = new IntersectionObserver(
      () => {
        const middle = window.innerHeight / 2;
        setIndex(Math.max(0, items.findLastIndex((el) => el.getBoundingClientRect().top <= middle)));
      },
      { rootMargin: '0px 0px -50% 0px' }
    );
    items.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [listRef]);
  return index;
}

/*
 * The bot, one screen at a time.
 * Desktop: the phone stays in view while you scroll, and its chat changes with
 * the step you reach. Below lg: a swipe row that moves one screen per swipe.
 */
export default function HowItWorks() {
  const root = useRef(null);
  const list = useRef(null);
  useReveal(root);
  const current = useStepInView(list); // desktop
  const [slide, setSlide] = useState(0); // swipe row

  const goTo = (i) => list.current?.scrollTo({ left: i * list.current.clientWidth, behavior: 'smooth' });

  return (
    <section id="how-it-works" ref={root} className="mx-auto max-w-7xl scroll-mt-16 px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:pt-28 lg:pb-0">
      <div className="lg:grid lg:grid-cols-[1.1fr_0.9fr] lg:gap-14">
        {/* Bottom space sits in this column on desktop, so the phone stays pinned through the last step. */}
        <div className="min-w-0 lg:pb-28">
          <SectionHeading
            index={3}
            eyebrow="How it works"
            title={
              <>
                Your whole match day, <span className="inline-block text-brand italic">in one chat</span>
              </>
            }
            subtitle="No website sign-up, no extra app. Join, play and withdraw from Telegram."
          />

          {/* pb-10: room for the phone shadow, which the swipe row would otherwise cut off. */}
          <ol
            ref={list}
            onScroll={(e) => setSlide(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
            className="-mx-4 mt-8 flex snap-x snap-mandatory overflow-x-auto pb-10 [scrollbar-width:none] sm:-mx-6 lg:mx-0 lg:mt-0 lg:block lg:overflow-visible lg:pb-0"
          >
            {STEPS.map((s, i) => (
              <li
                key={s.title}
                data-reveal
                className="flex w-full shrink-0 snap-center snap-always flex-col px-4 text-center sm:px-6 lg:min-h-[60svh] lg:justify-center lg:px-0 lg:text-left lg:first:min-h-[50svh]"
              >
                {/* The fade sits on an inner element: data-reveal owns the opacity of the <li>. */}
                <div className={`transition-opacity duration-500 ${i === current ? '' : 'lg:opacity-35'}`}>
                  <h3 className="text-3xl leading-none text-fg lg:text-5xl">{s.title}</h3>
                  <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted sm:text-base lg:mx-0 lg:mt-4 lg:text-lg">{s.text}</p>
                </div>
                {/* mt-auto: phones line up even when the copy above them wraps differently. */}
                <div className="mt-auto pt-6 lg:hidden">
                  <Phone className="mx-auto max-w-[18rem]">
                    <Shot step={s} />
                  </Phone>
                </div>
              </li>
            ))}
          </ol>

          <div className="-mt-4 mb-6 flex justify-center lg:hidden">
            {STEPS.map((s, i) => (
              <button
                key={s.title}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Show screen: ${s.title}`}
                aria-current={i === slide ? 'true' : undefined}
                className="grid h-8 place-items-center px-1.5"
              >
                <span className={`block h-1.5 -skew-x-12 transition-[width,background-color] duration-300 ${i === slide ? 'w-8 bg-brand' : 'w-4 bg-muted/40'}`} />
              </button>
            ))}
          </div>

          <div data-reveal className="flex flex-col items-center gap-4 text-center lg:items-start lg:text-left">
            <Button href={SITE.telegramBotUrl} size="responsive" className="w-full sm:w-auto">
              <Send size={18} /> Start the bot
            </Button>
            <p className="text-xs text-muted sm:text-sm">Real screens from the bot. Matches, fees and prizes change every day.</p>
          </div>
        </div>

        {/* Desktop phone. Its width also follows the window height, so the whole phone always fits under the header. */}
        <div className="hidden lg:block">
          <div className="sticky top-16 isolate flex h-[calc(100svh-4rem)] items-center justify-center">
            <div
              aria-hidden="true"
              className="absolute inset-0 -z-10 bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--brand)_26%,transparent),transparent)]"
            />
            <Phone className="w-[min(21rem,calc((100svh-7rem)/1.92))]">
              {/* Stacked screens: the next one wipes in from the bottom, so nothing overlaps mid-change. */}
              {STEPS.map((s, i) => (
                <Shot
                  key={s.title}
                  step={s}
                  aria-hidden={i !== current}
                  className={`transition-[clip-path] duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)] ${i <= current ? '[clip-path:inset(0)]' : '[clip-path:inset(100%_0_0_0)]'}`}
                />
              ))}
            </Phone>
          </div>
        </div>
      </div>
    </section>
  );
}
