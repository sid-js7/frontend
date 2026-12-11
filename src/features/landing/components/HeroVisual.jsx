import { useEffect, useRef, useState } from 'react';

import { BrandMark } from '@/shared/components/ui/Logo';
import { GAMES } from '@/shared/config/site.config';
import { gsap, prefersLiteMotion, prefersReducedMotion, ScrollTrigger, useGSAP } from '@/shared/lib/gsap';

/*
 * Hero visual: a tactical "drop map". An original island (no real game map),
 * a flight path with the drop plane, and the play zone closing in on your
 * squad (the GraxArena crest) while rival squads outside it drop out.
 * Every label is real product info: game names, maps, formats and the
 * join → room ID → payout flow. No sample players or prize numbers.
 *
 * All art is one 400×400 SVG; HTML overlays are placed in % and sized in
 * cqw, so the whole stage scales with its column.
 */

const ZONE_START = { cx: 200, cy: 200, r: 190 };
// Phones close the zone in two steps; this is the halfway circle.
const ZONE_MID = { cx: 218, cy: 193, r: 120 };
const ZONE_END = { cx: 236, cy: 186, r: 64 };

// Rival squads. Anything outside the final zone is "eliminated" each loop.
const RIVALS = [
  [96, 130], [150, 250], [118, 205], [300, 140], [268, 270],
  [205, 300], [320, 220], [180, 120], [255, 160], [222, 214]
];
const outside = (zone) => ([x, y]) => Math.hypot(x - zone.cx, y - zone.cy) > zone.r - 6;
const outsideZone = outside(ZONE_END);
// Which step of the phone loop knocks each rival out: "mid", "end" or none.
const stageOf = (p) => (outside(ZONE_MID)(p) ? 'mid' : outsideZone(p) ? 'end' : 'in');

const ISLAND =
  'M70 170C60 120 110 80 160 88c40-28 100-18 130 12 50 10 65 60 45 100 15 50-15 100-65 110-30 35-90 30-120 5-50 5-90-35-75-75-25-25-20-50-5-70z';
const GRID = [50, 100, 150, 200, 250, 300, 350];
const COLS = 'ABCDEFGH';

// Map names cycled in the HUD, alternating games.
const DROPS = (() => {
  const [a, b] = GAMES;
  const out = [];
  // Short names only, so the HUD label never wraps.
  const short = (g) => (g?.maps ?? []).filter((m) => m.length <= 10).slice(0, 4);
  const ma = short(a);
  const mb = short(b);
  for (let i = 0; i < 4; i += 1) {
    if (ma[i]) out.push({ map: ma[i], game: a.name });
    if (mb[i]) out.push({ map: mb[i], game: b.name });
  }
  return out.length ? out : [{ map: 'Custom room', game: 'Esports' }];
})();

const STEPS = ['Join a lobby in the bot', 'Room ID sent to you', 'Paid for rank + kills'];

function useCycle(length, ms) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (length < 2 || prefersReducedMotion()) return undefined;
    const t = setInterval(() => setI((n) => (n + 1) % length), ms);
    return () => clearInterval(t);
  }, [length, ms]);
  return i;
}

export default function HeroVisual() {
  const root = useRef(null);
  const drop = DROPS[useCycle(DROPS.length, 2600)];

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);

      // Reduced motion: a still map, zone half closed.
      if (prefersReducedMotion()) {
        gsap.set(q('[data-zone]'), { attr: ZONE_MID });
        return undefined;
      }
      // Phones, tablets and touch screens get the same scene, made cheaper:
      // the masked, hatched danger area is the costly layer (it redraws the
      // whole map), so there it moves in steps instead of every frame.
      const lite = prefersLiteMotion();

      // Intro: the map screen pops in.
      const intro = gsap.timeline();
      intro.from(q('[data-hv="frame"]'), { scale: lite ? 0.96 : 0.92, autoAlpha: 0, duration: lite ? 0.7 : 1, ease: 'power4.out' }, 0.15);
      // Rival squads blip onto the map, then your squad lands.
      intro.from(q('[data-rival]'), { scale: 0, autoAlpha: 0, transformOrigin: '50% 50%', duration: 0.3, stagger: 0.05, ease: 'back.out(3)' }, 0.5);
      intro.from(q('[data-hv="squad"]'), { scale: 0, transformOrigin: '50% 50%', duration: 0.55, ease: 'back.out(2.5)' }, 0.85);
      // Safety net: never leave the map hidden if the tab is throttled mid-intro.
      const safety = setTimeout(() => intro.progress(1), 2500);

      // Zone loop: close in on the squad, rivals outside drop out, then reset.
      const out = q('[data-rival="out"]');
      const danger = q('[data-hv="danger"]');
      const zone = gsap.timeline({ repeat: -1, repeatDelay: 0.6, delay: 1.4 });
      const knockOut = { scale: 0, autoAlpha: 0, transformOrigin: '50% 50%', duration: 0.3, stagger: 0.14, ease: 'back.in(2)' };
      if (lite) {
        // The ring glides (cheap: one stroked circle); the hatched area snaps
        // to it once per step. Two steps, like a real zone.
        const ring = q('[data-zone="ring"]');
        const hole = q('[data-zone="hole"]');
        zone
          .to(ring, { attr: ZONE_MID, duration: 1.3, ease: 'power2.inOut' }, 0.6)
          .set(hole, { attr: ZONE_MID })
          .to(q('[data-stage="mid"]'), knockOut)
          .to(ring, { attr: ZONE_END, duration: 1.3, ease: 'power2.inOut' }, '+=1.1')
          .set(hole, { attr: ZONE_END })
          .to(q('[data-stage="end"]'), knockOut)
          .to(danger, { autoAlpha: 0, duration: 0.5 }, '+=1.6')
          .set(out, { scale: 1, autoAlpha: 1 })
          .set([...ring, ...hole], { attr: ZONE_START })
          .to(danger, { autoAlpha: 1, duration: 0.5 });
      } else {
        zone
          .fromTo(q('[data-zone]'), { attr: ZONE_START }, { attr: ZONE_END, duration: 6, ease: 'power1.inOut' })
          .to(out, { ...knockOut, duration: 0.35, stagger: 0.55 }, 0.9)
          .to(danger, { autoAlpha: 0, duration: 0.6 }, '+=1.4')
          .set(out, { scale: 1, autoAlpha: 1 })
          .set(q('[data-zone]'), { attr: ZONE_START })
          .to(danger, { autoAlpha: 1, duration: 0.6 });
      }

      // Drop plane crosses the map.
      const plane = gsap.fromTo(q('[data-hv="plane"]'), { x: -30, y: 34 }, { x: 430, y: 348, duration: 9, ease: 'none', repeat: -1 });

      // Radar sweep + ping around the squad.
      const sweep = gsap.to(q('[data-hv="sweep"]'), { rotation: 360, svgOrigin: `${ZONE_END.cx} ${ZONE_END.cy}`, duration: 3.2, ease: 'none', repeat: -1 });
      const ping = gsap.fromTo(q('[data-hv="ping"]'), { attr: { r: 12 }, autoAlpha: 0.8 }, { attr: { r: 40 }, autoAlpha: 0, duration: 1.8, ease: 'power2.out', repeat: -1 });

      // Only animate while the map is on screen.
      const loops = [zone, plane, sweep, ping];
      ScrollTrigger.create({
        trigger: root.current,
        start: 'top bottom',
        end: 'bottom top',
        onToggle: (self) => loops.forEach((l) => (self.isActive ? l.resume() : l.pause()))
      });

      // Gentle 3D tilt toward the pointer (fine pointers only).
      const stage = root.current;
      const tilt = q('[data-hv="tilt"]')[0];
      if (!tilt || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return () => clearTimeout(safety);
      gsap.set(tilt, { transformPerspective: 1100 });
      const rx = gsap.quickTo(tilt, 'rotationX', { duration: 0.7, ease: 'power3.out' });
      const ry = gsap.quickTo(tilt, 'rotationY', { duration: 0.7, ease: 'power3.out' });
      const onMove = (e) => {
        const r = stage.getBoundingClientRect();
        ry(((e.clientX - r.left) / r.width - 0.5) * 9);
        rx(-((e.clientY - r.top) / r.height - 0.5) * 7);
      };
      const onLeave = () => {
        rx(0);
        ry(0);
      };
      stage.addEventListener('pointermove', onMove);
      stage.addEventListener('pointerleave', onLeave);
      return () => {
        clearTimeout(safety);
        stage.removeEventListener('pointermove', onMove);
        stage.removeEventListener('pointerleave', onLeave);
      };
    },
    { scope: root }
  );

  return (
    <div ref={root} className="@container relative isolate mx-auto w-full max-w-[25rem] sm:max-w-[30rem] lg:max-w-[34rem]">
      {/* glow */}
      <div
        aria-hidden="true"
        className="absolute -inset-[6%] -z-10 bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--brand)_32%,transparent),transparent)]"
      />

      <div data-hv="tilt" className="relative">
        {/* Map screen */}
        <div data-hv="frame" className="hud relative">
          <div className="cut-lg relative aspect-square overflow-hidden bg-gradient-to-br from-line to-line/30 p-px">
            <div className="cut-lg relative h-full w-full overflow-hidden bg-bg-soft">
              <svg viewBox="0 0 400 400" className="absolute inset-0 h-full w-full" aria-hidden="true">
                <defs>
                  <pattern id="hv-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                    <rect width="2.4" height="7" fill="var(--brand)" fillOpacity=".38" />
                  </pattern>
                  <mask id="hv-zone-hole">
                    <rect width="400" height="400" fill="#fff" />
                    <circle data-zone="hole" cx={ZONE_START.cx} cy={ZONE_START.cy} r={ZONE_START.r} fill="#000" />
                  </mask>
                  <radialGradient id="hv-sea" cx=".5" cy=".45" r=".7">
                    <stop offset="0" stopColor="var(--surface-2)" />
                    <stop offset="1" stopColor="var(--bg-soft)" />
                  </radialGradient>
                  <linearGradient id="hv-sweep" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0" stopColor="var(--brand)" stopOpacity="0" />
                    <stop offset="1" stopColor="var(--brand)" stopOpacity=".55" />
                  </linearGradient>
                </defs>

                <rect width="400" height="400" fill="url(#hv-sea)" />

                {/* coordinate grid */}
                <g stroke="var(--border)" strokeWidth="1">
                  {GRID.map((v) => (
                    <path key={v} d={`M${v} 0V400M0 ${v}H400`} />
                  ))}
                </g>
                <g fill="var(--muted)" fontSize="9" fontFamily="Barlow Condensed, sans-serif" fontWeight="700" opacity=".7">
                  {COLS.split('').map((c, i) => (
                    <text key={c} x={i * 50 + 21} y="13">
                      {c}
                    </text>
                  ))}
                  {GRID.map((v, i) => (
                    <text key={v} x="5" y={v - 20}>
                      {i + 1}
                    </text>
                  ))}
                </g>

                {/* island with contour lines */}
                <path d={ISLAND} fill="var(--surface)" stroke="var(--fg)" strokeOpacity=".22" strokeWidth="1.5" />
                {[0.74, 0.5, 0.28].map((s) => (
                  <path
                    key={s}
                    d={ISLAND}
                    fill="none"
                    stroke="var(--fg)"
                    strokeOpacity=".1"
                    vectorEffect="non-scaling-stroke"
                    transform={`translate(205 200) scale(${s}) translate(-205 -200)`}
                  />
                ))}
                <ellipse cx="338" cy="330" rx="20" ry="11" fill="var(--surface)" stroke="var(--fg)" strokeOpacity=".18" />
                <path d="M112 112c56 44 36 108 100 128s70 54 96 66" fill="none" stroke="var(--series-1)" strokeOpacity=".35" strokeWidth="3" strokeLinecap="round" />

                {/* flight path + plane */}
                <path d="M-30 34 430 348" stroke="var(--fg)" strokeOpacity=".35" strokeWidth="1.5" strokeDasharray="6 6" />
                <g data-hv="plane" transform="translate(-30 34)">
                  <path
                    transform="rotate(34.3) scale(1.4)"
                    d="M-9 0 6-1.6 10 0 6 1.6zM0-1-3-9h-3l2 8zM0 1l-3 8h-3l2-8zM-8-.6l-2-3.4h-1.5l1 4-1 4h1.5l2-3.4z"
                    fill="var(--fg)"
                  />
                </g>

                {/* the closing zone */}
                <g data-hv="danger">
                  <rect width="400" height="400" fill="var(--brand)" fillOpacity=".08" mask="url(#hv-zone-hole)" />
                  <rect width="400" height="400" fill="url(#hv-hatch)" mask="url(#hv-zone-hole)" />
                  <circle data-zone="ring" cx={ZONE_START.cx} cy={ZONE_START.cy} r={ZONE_START.r} fill="none" stroke="var(--brand)" strokeWidth="2.5" />
                </g>
                <circle cx={ZONE_END.cx} cy={ZONE_END.cy} r={ZONE_END.r} fill="none" stroke="var(--fg)" strokeOpacity=".75" strokeWidth="1.5" strokeDasharray="5 5" />

                {/* rival squads */}
                {RIVALS.map(([x, y]) => (
                  <g key={`${x}-${y}`} data-rival={outsideZone([x, y]) ? 'out' : 'in'} data-stage={stageOf([x, y])}>
                    <circle cx={x} cy={y} r="5" fill="var(--fg)" fillOpacity=".85" />
                    <circle cx={x} cy={y} r="9" fill="none" stroke="var(--fg)" strokeOpacity=".3" />
                  </g>
                ))}

                {/* your squad */}
                <g>
                  <path
                    data-hv="sweep"
                    d={`M${ZONE_END.cx} ${ZONE_END.cy}h56a56 56 0 0 0-39.6-39.6z`}
                    fill="url(#hv-sweep)"
                  />
                  <circle data-hv="ping" cx={ZONE_END.cx} cy={ZONE_END.cy} r="12" fill="none" stroke="var(--brand)" strokeWidth="2" />
                  <g data-hv="squad">
                    <BrandMark x={ZONE_END.cx - 19} y={ZONE_END.cy - 21} width="38" height="38" spark={false} />
                  </g>
                </g>
              </svg>

              {/* HUD overlays */}
              <div className="pointer-events-none absolute inset-x-[4%] top-[4.5%] flex items-start justify-between gap-2">
                <p className="flex items-center gap-[1.6cqw] border border-line bg-surface/95 px-[2.2cqw] py-[1.2cqw] lg:bg-surface/85 lg:backdrop-blur">
                  <span className="relative flex h-[1.8cqw] w-[1.8cqw]">
                    <span className="absolute inset-0 animate-ping-soft rounded-full bg-brand" />
                    <span className="relative h-full w-full rounded-full bg-brand" />
                  </span>
                  <span key={drop.map} className="animate-rise font-display text-[max(11px,3.4cqw)] leading-none font-bold tracking-wider text-fg uppercase">
                    {drop.map}
                    <span className="text-muted"> · {drop.game}</span>
                  </span>
                </p>
                <p className="border border-line bg-surface/95 px-[2.2cqw] py-[1.2cqw] font-display text-[max(11px,3.4cqw)] leading-none font-bold tracking-wider text-muted uppercase lg:bg-surface/85 lg:backdrop-blur">
                  Solo · Duo · <span className="text-brand">Squad</span>
                </p>
              </div>

              <p
                className="pointer-events-none absolute font-display text-[max(9px,2.8cqw)] font-bold tracking-[0.2em] whitespace-nowrap text-fg uppercase"
                style={{ left: `${(ZONE_END.cx / 400) * 100}%`, top: `${((ZONE_END.cy + ZONE_END.r + 6) / 400) * 100}%`, transform: 'translateX(-50%)' }}
              >
                Your squad
              </p>

              {/* Desktop: steps on the map. Below lg they sit under the map in readable text (see below). */}
              <ol className="absolute inset-x-[4%] bottom-[4%] hidden grid-cols-3 border border-line bg-surface/90 backdrop-blur lg:grid">
                {STEPS.map((s, i) => (
                  <li key={s} className="flex items-center gap-[1.6cqw] border-l border-line px-[2cqw] py-[1.8cqw] first:border-l-0">
                    <span className="font-display text-[4.6cqw] leading-none font-extrabold text-brand italic">0{i + 1}</span>
                    <span className="text-[2.6cqw] leading-tight font-semibold text-fg">{s}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>

        {/* Phones / tablets: the same steps under the map, at a size you can read. */}
        <ol className="mt-3 grid grid-cols-3 border border-line bg-surface lg:hidden">
          {STEPS.map((s, i) => (
            <li key={s} className="border-l border-line px-3 py-2.5 first:border-l-0">
              <span className="block font-display text-xl leading-none font-extrabold text-brand italic">0{i + 1}</span>
              <span className="mt-1 block text-xs leading-snug font-semibold text-fg">{s}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
