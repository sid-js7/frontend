import { Crosshair, KeyRound, Radio } from 'lucide-react';

/*
 * Hero visual: a lobby "radar". Each blip is a squad that has locked in;
 * the sweep keeps turning while the lobby fills. Sample data, labelled so.
 */
const TOTAL = 25;
const LOCKED = 18;
const YOU = 11; // the blip highlighted as "your squad"

// Golden-angle spiral: evenly spread, deterministic positions (no layout shift).
const BLIPS = Array.from({ length: LOCKED }, (_, i) => {
  const angle = (i * 137.508 * Math.PI) / 180;
  const r = 0.3 + 0.58 * Math.sqrt((i + 0.5) / LOCKED);
  return { left: 50 + r * 44 * Math.cos(angle), top: 50 + r * 44 * Math.sin(angle), delay: (i % 6) * 0.45 };
});

const TICKS = Array.from({ length: 36 }, (_, i) => i * 10);

export default function HeroVisual() {
  return (
    <div className="relative mx-auto w-full max-w-md">
      <div data-hv="radar" className="relative mx-auto aspect-square w-full max-w-[17rem] sm:max-w-[22rem]">
        {/* soft glow behind the scope */}
        <div aria-hidden="true" className="absolute inset-[8%] rounded-full bg-brand/25 blur-3xl" />

        <div className="absolute inset-0 overflow-hidden rounded-full border border-line bg-surface/80 shadow-ink backdrop-blur">
          {/* rings, crosshair and bearing ticks */}
          <svg aria-hidden="true" viewBox="0 0 200 200" className="absolute inset-0 h-full w-full">
            <g fill="none" stroke="var(--border)" strokeWidth="0.6">
              <circle cx="100" cy="100" r="88" />
              <circle cx="100" cy="100" r="62" strokeDasharray="2 3" />
              <circle cx="100" cy="100" r="36" />
              <line x1="100" y1="8" x2="100" y2="192" />
              <line x1="8" y1="100" x2="192" y2="100" />
            </g>
            <g stroke="var(--muted)" strokeOpacity="0.5" strokeWidth="0.8">
              {TICKS.map((deg) => (
                <line key={deg} x1="100" y1={deg % 90 === 0 ? 3 : 5} x2="100" y2="9" transform={`rotate(${deg} 100 100)`} />
              ))}
            </g>
          </svg>

          {/* rotating sweep */}
          <div
            aria-hidden="true"
            className="absolute inset-0 animate-sweep rounded-full"
            style={{
              background:
                'conic-gradient(from 0deg, transparent 0deg, transparent 285deg, color-mix(in oklab, var(--brand) 12%, transparent) 330deg, color-mix(in oklab, var(--brand) 55%, transparent) 360deg)'
            }}
          />

          {/* squads that have locked in */}
          {BLIPS.map((b, i) => {
            const you = i === YOU;
            return (
              <span
                key={i}
                data-hv="blip"
                aria-hidden="true"
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${b.left}%`, top: `${b.top}%` }}
              >
                <span
                  className={`absolute inset-0 animate-ping-soft rounded-full ${you ? 'bg-gold' : 'bg-brand'}`}
                  style={{ animationDelay: `${b.delay}s` }}
                />
                <span className={`relative block rounded-full ${you ? 'h-2.5 w-2.5 bg-gold ring-2 ring-gold/30' : 'h-1.5 w-1.5 bg-brand'}`} />
                {you && (
                  <span className="absolute top-1/2 left-full ml-2 -translate-y-1/2 border border-gold/50 bg-bg/90 px-1.5 py-px font-display text-[10px] font-bold tracking-widest whitespace-nowrap text-gold uppercase">
                    Your squad
                  </span>
                )}
              </span>
            );
          })}

          {/* centre readout */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 border border-line bg-bg/85 px-3 py-2 text-center backdrop-blur sm:px-4">
            <p className="font-display text-3xl leading-none font-extrabold tabular-nums sm:text-4xl">
              {LOCKED}
              <span className="text-lg text-muted sm:text-xl">/{TOTAL}</span>
            </p>
            <p className="mt-1 font-display text-[10px] font-bold tracking-[0.2em] text-muted uppercase">Squads locked</p>
          </div>
        </div>
      </div>

      {/* next drop */}
      <div data-hv="card" className="hud relative mt-5 border border-line bg-surface sm:mt-6">
        <div className="flex items-start justify-between gap-3 px-4 pt-3.5 sm:px-5">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 font-display text-[11px] font-bold tracking-[0.2em] text-brand uppercase">
              <Radio size={12} /> Next drop
            </p>
            <p className="mt-1 truncate font-display text-xl leading-none font-bold tracking-wide uppercase">Erangel · Squad · TPP</p>
          </div>
          <span className="shrink-0 border border-line px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-muted uppercase">
            Sample
          </span>
        </div>

        <div className="px-4 pt-3 sm:px-5">
          <div className="flex h-1.5 gap-[3px]" role="img" aria-label={`${LOCKED} of ${TOTAL} slots filled`}>
            {Array.from({ length: TOTAL }, (_, i) => (
              <span key={i} data-hv="slot" className={`flex-1 ${i < LOCKED ? 'bg-brand' : 'bg-surface-2'}`} />
            ))}
          </div>
        </div>

        <dl className="mt-3 grid grid-cols-2 border-t border-line text-xs">
          <div className="flex items-center gap-2 px-3 py-2.5 sm:px-5">
            <KeyRound size={14} className="shrink-0 text-brand" />
            <div className="min-w-0">
              <dt className="text-muted">Room ID</dt>
              <dd className="font-semibold text-fg">On Telegram at start</dd>
            </div>
          </div>
          <div className="flex items-center gap-2 border-l border-line px-3 py-2.5 sm:px-5">
            <Crosshair size={14} className="shrink-0 text-brand" />
            <div className="min-w-0">
              <dt className="text-muted">Ranked by</dt>
              <dd className="font-semibold text-fg">Placement + kills</dd>
            </div>
          </div>
        </dl>
      </div>
    </div>
  );
}
