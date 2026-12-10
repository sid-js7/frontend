import { Send } from 'lucide-react';
import { useRef } from 'react';

import Button from '@/shared/components/ui/Button';
import SectionHeading from '@/shared/components/ui/SectionHeading';
import { SITE } from '@/shared/config/site.config';
import { useReveal } from '@/shared/hooks/useReveal';

import { LOBBY_FACTS } from '../data/landing.data';

/*
 * What a lobby tells you before you pay. Live lobbies (with real fees,
 * prizes and countdowns) are listed in the bot, so nothing here is sample data.
 */
export default function Lobbies() {
  const root = useRef(null);
  useReveal(root);

  return (
    <section id="lobbies" ref={root} className="relative scroll-mt-16 overflow-hidden border-y border-line bg-bg-soft py-14 sm:py-20 lg:py-28">
      <div aria-hidden="true" className="bg-grid absolute inset-0 opacity-50 [mask-image:linear-gradient(to_bottom,black,transparent_70%)]" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <SectionHeading
          index={2}
            eyebrow="Inside every lobby"
            title={
              <>
                Know the deal <span className="text-brand italic">before you pay</span>
              </>
            }
            subtitle="New lobbies open in the bot every day. Each one lists the full rules up front, so you only join the matches you want."
          />
          <div data-reveal className="shrink-0">
            <Button href={SITE.telegramBotUrl} size="md" className="w-full md:w-auto">
              <Send size={16} /> See open lobbies
            </Button>
          </div>
        </div>

        <ul className="mt-8 grid gap-3 sm:mt-12 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {LOBBY_FACTS.map(({ icon: Icon, title, text }, i) => (
            <li key={title} data-reveal style={{ '--d': `${(i % 3) * 0.08}s` }}>
              {/* < 400px: icon above the text, so the copy gets the full card width. */}
              <article className="hud group relative flex h-full flex-col gap-3 overflow-hidden min-[400px]:flex-row min-[400px]:gap-4 border border-line bg-gradient-to-br from-surface to-surface-2 p-5 transition-[border-color,translate,box-shadow] duration-300 hover:-translate-y-1 hover:border-brand/50 hover:shadow-[var(--glow)] sm:p-6">
                <span aria-hidden="true" className="absolute top-0 left-0 h-0.5 w-0 bg-brand transition-[width] duration-500 group-hover:w-full" />
                <Icon
                  aria-hidden="true"
                  strokeWidth={1.25}
                  className="pointer-events-none absolute -right-5 -bottom-6 h-32 w-32 text-brand/[0.07] transition-[scale,rotate,color] duration-500 group-hover:-rotate-12 group-hover:scale-110 group-hover:text-brand/[0.12]"
                />
                <span className="relative grid h-11 w-11 shrink-0 -skew-x-6 place-items-center bg-brand/10 text-brand transition-colors duration-300 group-hover:bg-brand group-hover:text-white">
                  <Icon size={21} />
                </span>
                <div className="relative min-w-0 min-[400px]:pr-6">
                  <h3 className="text-2xl leading-none text-fg">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{text}</p>
                </div>
                <span
                  aria-hidden="true"
                  className="absolute top-3 right-4 font-display text-sm font-bold tracking-widest text-muted/50"
                >
                  {String(i + 1).padStart(2, '0')}
                </span>
              </article>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
