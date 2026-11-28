import { ArrowUpRight, Map, Plus } from 'lucide-react';
import { useRef } from 'react';

import SectionHeading from '@/shared/components/ui/SectionHeading';
import { GAMES, SITE } from '@/shared/config/site.config';
import { useReveal } from '@/shared/hooks/useReveal';

import GameArt from './GameArt';

const LOOK = {
  bgmi: { from: '#ff4d2e', to: '#7a0a17', tag: 'Battle royale' },
  free_fire: { from: '#ff2d6f', to: '#5b0a2c', tag: 'Battle royale · Clash Squad' }
};

function GameCard({ game, index }) {
  const look = LOOK[game.id] ?? { from: '#ff2d4b', to: '#5b0a17', tag: 'Esports' };
  return (
    <div data-reveal style={{ '--d': `${index * 0.1}s` }} className="w-[84%] shrink-0 snap-center sm:w-[62%] md:w-auto">
      <article
        className="group relative flex h-full min-h-[21rem] flex-col sm:min-h-[24rem] overflow-hidden text-white transition-[translate,box-shadow] duration-300 hover:-translate-y-1.5 hover:shadow-[0_30px_60px_-25px_var(--brand)]"
        style={{ background: `linear-gradient(150deg, ${look.from} 0%, ${look.to} 75%, #0b0b10 100%)` }}
      >
        <div aria-hidden="true" className="stripes absolute inset-0 opacity-60" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
        <GameArt
          id={game.id}
          className="absolute -top-4 -right-6 w-[62%] max-w-64 text-white/20 transition-[scale,rotate] duration-700 group-hover:scale-110 group-hover:-rotate-6"
        />

        <div className="relative flex items-center justify-between p-5 sm:p-6">
          <span className="inline-flex items-center gap-1.5 bg-black/35 px-2.5 py-1 font-display text-xs font-bold tracking-widest uppercase backdrop-blur">
            <span className="h-1.5 w-1.5 animate-blink rounded-full bg-[#3dff9e]" /> Live now
          </span>
          <span className="font-display text-sm font-bold tracking-widest text-white/70 uppercase">0{index + 1}</span>
        </div>

        <div className="relative mt-auto p-5 sm:p-6">
          <p className="font-display text-sm font-bold tracking-[0.2em] text-white/75 uppercase">{look.tag}</p>
          <h3 className="mt-1 text-5xl leading-[0.85] italic sm:text-7xl">{game.name}</h3>
          <p className="mt-2 text-sm text-white/80">{game.full}</p>

          <div className="mt-5 flex flex-wrap gap-1.5">
            {game.formats.map((f) => (
              <span key={f} className="bg-white px-2.5 py-1 font-display text-xs font-bold tracking-wider text-black uppercase">
                {f}
              </span>
            ))}
          </div>
          <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-white/75">
            <Map size={14} className="mt-0.5 shrink-0" /> {game.maps.join(' · ')}
          </p>
        </div>
      </article>
    </div>
  );
}

export default function Games() {
  const root = useRef(null);
  useReveal(root);

  return (
    <section id="games" ref={root} className="mx-auto max-w-7xl scroll-mt-16 px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-28">
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <SectionHeading
          eyebrow="Choose your battlefield"
          title={
            <>
              Pick your <span className="text-brand italic">game</span>
            </>
          }
          subtitle="Daily custom-room tournaments in Solo, Duo and Squad. Each game has its own lobbies, prize pools and rules."
        />
        <a
          data-reveal
          href={SITE.telegramBotUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex w-fit items-center gap-1.5 font-display text-base font-bold tracking-wider text-fg uppercase hover:text-brand"
        >
          Open the bot <ArrowUpRight size={18} />
        </a>
      </div>

      <div className="-mx-4 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:-mx-6 sm:px-6 md:mx-0 md:mt-12 md:grid md:grid-cols-2 md:gap-5 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-3">
        {GAMES.map((g, i) => (
          <GameCard key={g.id} game={g} index={i} />
        ))}

        <div data-reveal style={{ '--d': '0.2s' }} className="w-[84%] shrink-0 snap-center sm:w-[62%] md:w-auto md:col-span-2 lg:col-span-1">
          <article className="relative flex h-full min-h-[21rem] flex-col items-start justify-end sm:min-h-[24rem] md:min-h-[14rem] lg:min-h-[24rem] overflow-hidden border border-dashed border-line bg-surface p-6">
            <GameArt className="absolute -top-4 -right-6 w-[62%] max-w-64 text-brand/10" />
            <span className="grid h-12 w-12 place-items-center bg-brand/10 text-brand">
              <Plus size={24} />
            </span>
            <h3 className="mt-5 text-5xl leading-[0.9] text-fg">
              More games <span className="text-brand italic">incoming</span>
            </h3>
            <p className="mt-3 max-w-xs text-sm text-muted">
              New titles are joining the arena. Tell us what you play in the bot and we&apos;ll add it to the list.
            </p>
          </article>
        </div>
      </div>
      <p className="mt-3 text-xs text-muted md:hidden">Swipe for more →</p>
    </section>
  );
}
