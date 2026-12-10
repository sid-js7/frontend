import { Ban, Check } from 'lucide-react';
import { useRef } from 'react';

import SectionHeading from '@/shared/components/ui/SectionHeading';
import { useReveal } from '@/shared/hooks/useReveal';

import { FEATURES, RESULT_FLOW } from '../data/landing.data';

const BANNED = ['Hacks & mods', 'Teaming', 'Account sharing', 'Unapproved emulators'];

/**
 * `inline`: on the narrowest phones (< 400px, where the grid is one column)
 * the icon sits beside the text, so small cards stay short.
 */
function Card({ icon: Icon, title, text, className = '', children, index, inline = false }) {
  return (
    <div data-reveal style={{ '--d': `${(index % 3) * 0.08}s` }} className={className}>
      <article
        className={`group relative flex h-full overflow-hidden border border-line bg-surface p-4 transition-[border-color,box-shadow] duration-300 hover:border-brand/50 hover:shadow-[var(--glow)] sm:p-7 ${
          inline ? 'flex-row items-start gap-3.5 min-[400px]:flex-col min-[400px]:gap-0' : 'flex-col'
        }`}
      >
        <span aria-hidden="true" className="absolute top-0 left-0 h-0.5 w-0 bg-brand transition-[width] duration-500 group-hover:w-full" />
        <span className="grid h-10 w-10 shrink-0 -skew-x-6 place-items-center bg-brand/10 text-brand transition-colors duration-300 group-hover:bg-brand group-hover:text-white sm:h-11 sm:w-11">
          <Icon size={21} />
        </span>
        <div className={`min-w-0 ${inline ? 'min-[400px]:mt-4 sm:mt-5' : 'mt-4 sm:mt-5'}`}>
          <h3 className="text-xl leading-none text-fg sm:text-3xl">{title}</h3>
          <p className={`mt-2 leading-relaxed text-muted sm:text-sm ${inline ? 'text-sm min-[400px]:text-xs' : 'text-xs'}`}>{text}</p>
        </div>
        {children}
      </article>
    </div>
  );
}

/** From final whistle to UPI: the path every result takes. */
function ResultFlow() {
  return (
    <>
      <ol className="relative mt-6 space-y-3 sm:mt-7">
        <span aria-hidden="true" className="absolute top-4 bottom-4 left-[15px] w-px bg-gradient-to-b from-brand via-brand/40 to-up" />
        {RESULT_FLOW.map((s, i) => (
          <li key={s.title} className="relative flex items-start gap-3 sm:gap-4">
            <span className="relative z-10 grid h-8 w-8 shrink-0 place-items-center border border-brand bg-surface font-display text-base font-extrabold text-brand">
              {i + 1}
            </span>
            <div className="flex min-w-0 flex-1 flex-wrap items-start justify-between gap-x-3 gap-y-1 border border-line bg-bg px-3 py-2.5 sm:px-4">
              <div className="min-w-0">
                <p className="font-display text-lg leading-tight font-bold tracking-wide text-fg uppercase">{s.title}</p>
                <p className="text-xs leading-relaxed text-muted sm:text-sm">{s.text}</p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 bg-up/10 px-2 py-0.5 font-display text-[11px] font-bold tracking-widest text-up uppercase">
                <Check size={12} strokeWidth={3} /> {s.tag}
              </span>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-auto pt-6">
        <p className="font-display text-xs font-bold tracking-[0.2em] text-muted uppercase">Zero tolerance for</p>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {BANNED.map((b) => (
            <li key={b} className="cut-sm inline-flex items-center gap-1.5 border border-brand/30 bg-brand/5 px-2.5 py-1 text-xs font-semibold text-fg">
              <Ban size={12} className="text-brand" /> {b}
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

export default function Features() {
  const root = useRef(null);
  useReveal(root);
  const [verified, ...rest] = FEATURES;

  return (
    <section id="features" ref={root} className="scroll-mt-16 border-y border-line bg-bg-soft py-14 sm:py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          index={4}
          eyebrow="Built for competitors"
          title={
            <>
              Why squads pick <span className="text-brand italic">GraxArena</span>
            </>
          }
          subtitle="Every result checked, every rupee tracked, every lobby played by the rules."
        />

        {/* One column on the narrowest phones (< 400px), two from there, three on desktop. */}
        <div className="mt-8 grid grid-cols-1 gap-3 min-[400px]:grid-cols-2 sm:mt-12 sm:gap-4 lg:grid-cols-3">
          <Card {...verified} index={0} className="min-[400px]:col-span-2 lg:row-span-2">
            <ResultFlow />
          </Card>
          {rest.map((f, i) => (
            <Card
              key={f.title}
              {...f}
              inline
              index={i + 1}
              className={i === rest.length - 1 ? 'min-[400px]:col-span-2 lg:col-span-1' : ''}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
