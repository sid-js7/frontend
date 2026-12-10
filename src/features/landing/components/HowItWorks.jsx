import { Send } from 'lucide-react';
import { useRef } from 'react';

import Button from '@/shared/components/ui/Button';
import { BrandMark } from '@/shared/components/ui/Logo';
import SectionHeading from '@/shared/components/ui/SectionHeading';
import { SITE } from '@/shared/config/site.config';
import { useReveal } from '@/shared/hooks/useReveal';
import { gsap, prefersReducedMotion, useGSAP } from '@/shared/lib/gsap';

import { CHAT, STEPS } from '../data/landing.data';

function Phone() {
  return (
    <div className="relative mx-auto w-full max-w-[17.5rem] sm:max-w-[20rem]">
      <div aria-hidden="true" className="absolute inset-x-0 -inset-y-12 -z-10 sm:-inset-x-10 bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--brand)_24%,transparent),transparent)]" />
      <div className="rounded-[2.4rem] border border-line bg-fg/90 p-2.5 shadow-ink dark:bg-surface-2">
        <div className="overflow-hidden rounded-[1.9rem] bg-bg">
          <div className="flex items-center gap-3 border-b border-line bg-surface px-4 pt-5 pb-3">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-bg ring-1 ring-line">
              <BrandMark spark={false} className="h-7 w-7" />
            </span>
            <div className="leading-tight">
              <p className="text-sm font-semibold text-fg">{SITE.name} Bot</p>
              <p className="text-[11px] text-up">online</p>
            </div>
          </div>
          <div className="space-y-2.5 px-3 py-4 text-[13px] leading-snug">
            {CHAT.map((m, i) => (
              <div key={m.text} data-reveal style={{ '--d': `${0.25 + i * 0.35}s` }} className={m.me ? 'flex justify-end' : 'flex'}>
                <p
                  className={
                    m.me
                      ? 'max-w-[85%] rounded-2xl rounded-br-sm bg-brand px-3 py-2 text-white'
                      : 'max-w-[85%] rounded-2xl rounded-bl-sm border border-line bg-surface px-3 py-2 text-fg'
                  }
                >
                  {m.text} {m.prize && <b className="text-up">{m.prize}</b>}
                </p>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2 border-t border-line bg-surface px-3 py-3">
            <span className="flex-1 rounded-full border border-line bg-bg px-3 py-2 text-xs text-muted">Message</span>
            <span className="grid h-8 w-8 place-items-center rounded-full bg-brand text-white">
              <Send size={14} />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HowItWorks() {
  const root = useRef(null);
  useReveal(root);

  // Decorative only: the timeline rail fills as you scroll.
  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.fromTo(
        '[data-rail]',
        { scaleY: 0 },
        { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '[data-steps]', start: 'top 75%', end: 'bottom 60%', scrub: 0.5 } }
      );
    },
    { scope: root }
  );

  return (
    <section id="how-it-works" ref={root} className="mx-auto max-w-7xl scroll-mt-16 px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-28">
      <div className="grid items-center gap-10 sm:gap-14 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <SectionHeading
          index={3}
            eyebrow="How it works"
            title={
              <>
                Your whole match day, <span className="text-brand italic">in one chat</span>
              </>
            }
            subtitle="No website sign-up, no extra app. Join, play and withdraw from Telegram."
          />

          <ol data-steps className="relative mt-8 space-y-6 pl-14 sm:mt-10 sm:space-y-7">
            <span aria-hidden="true" className="absolute top-2 bottom-2 left-[19px] w-0.5 bg-line">
              <span data-rail className="block h-full w-full origin-top bg-brand" />
            </span>
            {STEPS.map((s, i) => (
              <li key={s.title} data-reveal="left" style={{ '--d': `${i * 0.08}s` }} className="relative">
                <span className="absolute top-0 -left-14 grid h-10 w-10 -skew-x-6 place-items-center border border-brand bg-surface font-display text-xl font-extrabold text-brand">
                  {i + 1}
                </span>
                <h3 className="text-2xl leading-none text-fg">{s.title}</h3>
                <p className="mt-1.5 text-sm text-muted sm:text-base">{s.text}</p>
              </li>
            ))}
          </ol>

          <div data-reveal className="mt-8 sm:mt-10">
            <Button href={SITE.telegramBotUrl} size="responsive" className="w-full sm:w-auto">
              <Send size={18} /> Start the bot
            </Button>
          </div>
        </div>

        <Phone />
      </div>
    </section>
  );
}
