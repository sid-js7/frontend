import { CheckCircle2, KeyRound } from 'lucide-react';

import { SAMPLE_STANDINGS } from '../data/landing.data';

/** Product-style preview: a live lobby card with two floating notifications (sample data). */
export default function HeroVisual() {
  const top = SAMPLE_STANDINGS[0].pts;
  return (
    <div className="relative mx-auto w-full max-w-md sm:pt-12 sm:pb-12">
      {/* glow plate */}
      <div aria-hidden="true" className="absolute inset-x-6 top-4 -bottom-3 sm:top-16 sm:bottom-6 -rotate-3 brand-gradient opacity-90 blur-[2px]" />

      <div data-hv="card" className="hud relative border border-line bg-surface shadow-ink">
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
          <div>
            <p className="font-display text-xl leading-none font-bold tracking-wide text-fg uppercase">Erangel Squad Finals</p>
            <p className="mt-1 text-xs text-muted">BGMI · Classic · TPP · Sample lobby</p>
          </div>
          <span className="inline-flex items-center gap-1.5 bg-brand px-2 py-1 font-display text-xs font-bold tracking-widest text-white uppercase">
            <span className="h-1.5 w-1.5 animate-blink rounded-full bg-white" /> Live
          </span>
        </div>

        <ol className="divide-y divide-line">
          {SAMPLE_STANDINGS.map((r, i) => (
            <li key={r.team} className="flex items-center gap-3 px-4 py-2.5 sm:px-5 sm:py-3">
              <span
                className={`grid h-7 w-7 shrink-0 -skew-x-6 place-items-center font-display text-base font-bold ${
                  i === 0 ? 'bg-gold text-black' : 'bg-surface-2 text-muted'
                }`}
              >
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-lg leading-none font-bold tracking-wide text-fg uppercase">{r.team}</p>
                <div className="mt-1.5 h-1 bg-surface-2">
                  <div data-hv="bar" className="h-full origin-left bg-brand" style={{ width: `${(r.pts / top) * 100}%` }} />
                </div>
              </div>
              <span className="hidden text-xs text-muted min-[380px]:block">{r.kills} kills</span>
              <span className="w-9 text-right font-display text-2xl leading-none font-bold text-fg">{r.pts}</span>
            </li>
          ))}
        </ol>

        <div className="border-t border-line bg-surface-2 px-4 py-2.5 sm:px-5 sm:py-3">
          <p className="text-xs text-muted">
            Prize pool <span className="ml-1 font-display text-2xl font-bold text-gold">₹10,000</span>
          </p>
        </div>
      </div>

      {/* Floating notifications */}
      <div
        data-hv="toast"
        className="absolute top-0 left-2 hidden animate-float sm:flex items-center gap-2.5 border border-line bg-surface px-3.5 py-2.5 shadow-ink sm:-left-6"
      >
        <CheckCircle2 size={20} className="text-up" />
        <div className="leading-tight">
          <p className="text-[11px] text-muted">Winnings credited</p>
          <p className="font-display text-lg font-bold text-fg">+ ₹2,500</p>
        </div>
      </div>
      <div
        data-hv="toast"
        className="absolute right-2 bottom-0 hidden animate-float sm:flex items-center gap-2.5 border border-line bg-surface px-3.5 py-2.5 shadow-ink [animation-delay:-3s] sm:-right-6"
      >
        <span className="grid h-8 w-8 place-items-center bg-brand/10 text-brand">
          <KeyRound size={16} />
        </span>
        <div className="leading-tight">
          <p className="text-[11px] text-muted">Room details sent</p>
          <p className="font-display text-lg font-bold text-fg">ID 48291 · GG77</p>
        </div>
      </div>
    </div>
  );
}
