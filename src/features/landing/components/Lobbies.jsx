import { Clock, Send, Ticket, Users } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import SectionHeading from '@/shared/components/ui/SectionHeading';
import { SITE } from '@/shared/config/site.config';
import { useReveal } from '@/shared/hooks/useReveal';

import { SAMPLE_LOBBIES } from '../data/landing.data';

const pad = (n) => String(n).padStart(2, '0');
const inr = (n) => n.toLocaleString('en-IN');

/** One shared 1s clock for all cards. */
function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

const hms = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
};

function LobbyCard({ lobby, startsAt, now }) {
  const pct = Math.round((lobby.filled / lobby.slots) * 100);
  const hot = pct >= 80;
  return (
    // @container: the card lays itself out by its own width (it is 84% of a phone
    // carousel, a third of a desktop grid…), not by the viewport.
    <article className="hud group @container flex h-full flex-col border border-line bg-surface shadow-ink transition-[border-color,translate] duration-300 hover:-translate-y-1 hover:border-brand/60">
      <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3 @2xs:px-5">
        <span className="bg-fg px-2 py-0.5 font-display text-xs font-bold tracking-widest text-bg uppercase">{lobby.game}</span>
        <span className="font-display text-sm font-bold tracking-wider text-muted uppercase">{lobby.mode}</span>
      </div>

      <div className="flex flex-1 flex-col p-4 @2xs:p-5">
        <h3 className="text-2xl leading-none text-fg sm:text-3xl">{lobby.title}</h3>

        {/* On narrow cards (< 16rem) the timer wraps under the prize and aligns left. */}
        <div className="mt-5 flex flex-wrap items-end justify-between gap-x-3 gap-y-3">
          <div>
            <p className="text-xs font-medium tracking-wide text-muted uppercase">Prize pool</p>
            <p className="font-display text-4xl leading-none font-extrabold text-gold sm:text-5xl">₹{inr(lobby.prize)}</p>
          </div>
          <div className="@3xs:text-right">
            <p className="inline-flex items-center gap-1 text-xs font-medium tracking-wide text-muted uppercase">
              <Clock size={12} /> Starts in
            </p>
            <p className="font-display text-2xl leading-none font-bold text-brand tabular-nums">{hms(startsAt - now)}</p>
          </div>
        </div>

        {/* Two columns only when both cells fit; otherwise they stack. */}
        <div className="mt-5 grid grid-cols-[repeat(auto-fit,minmax(6.75rem,1fr))] gap-px border border-line bg-line text-sm">
          <p className="flex items-center gap-2 bg-surface-2 px-3 py-2 text-muted">
            <Ticket size={15} className="text-brand" /> Entry <b className="ml-auto font-semibold text-fg">₹{lobby.entry}</b>
          </p>
          <p className="flex items-center gap-2 bg-surface-2 px-3 py-2 text-muted">
            <Users size={15} className="text-brand" /> Slots{' '}
            <b className="ml-auto font-semibold text-fg">
              {lobby.filled}/{lobby.slots}
            </b>
          </p>
        </div>

        <div className="mt-4">
          <div className="flex justify-between text-xs">
            <span className={hot ? 'font-semibold text-brand' : 'text-muted'}>{hot ? 'Almost full' : 'Filling up'}</span>
            <span className="text-muted">{pct}%</span>
          </div>
          <div className="mt-1.5 h-1.5 bg-surface-2" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Slots filled">
            <div className="h-full bg-gradient-to-r from-brand-strong to-brand" style={{ width: `${pct}%` }} />
          </div>
        </div>

        <a
          href={SITE.telegramBotUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="cut mt-6 inline-flex h-11 items-center justify-center gap-2 brand-gradient font-display text-base font-bold tracking-wide text-white uppercase transition-[filter] hover:brightness-110"
        >
          <Send size={16} /> Join in the bot
        </a>
      </div>
    </article>
  );
}

export default function Lobbies() {
  const root = useRef(null);
  const [base] = useState(() => Date.now());
  const now = useNow();
  useReveal(root);

  return (
    <section id="lobbies" ref={root} className="relative scroll-mt-16 border-y border-line bg-bg-soft py-14 sm:py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <SectionHeading
            eyebrow="Lobbies filling up"
            title={
              <>
                Upcoming <span className="text-brand italic">matches</span>
              </>
            }
            subtitle="Grab a slot before the room fills. The full live list is always in the bot."
          />
          <span data-reveal className="w-fit border border-line bg-surface px-3 py-1.5 text-xs font-semibold tracking-wide text-muted uppercase">
            Sample lobbies
          </span>
        </div>

        <div className="-mx-4 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:-mx-6 sm:px-6 md:mx-0 md:mt-12 md:grid md:grid-cols-2 md:gap-5 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-3">
          {SAMPLE_LOBBIES.map((l, i) => (
            <div key={l.id} data-reveal style={{ '--d': `${i * 0.1}s` }} className="w-[84%] shrink-0 snap-center sm:w-[62%] md:w-auto md:max-lg:last:odd:col-span-2">
              <LobbyCard lobby={l} startsAt={base + l.startsIn * 60_000} now={now} />
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted md:hidden">Swipe for more →</p>
      </div>
    </section>
  );
}
