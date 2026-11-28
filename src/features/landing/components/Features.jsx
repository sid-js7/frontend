import { useRef } from 'react';

import SectionHeading from '@/shared/components/ui/SectionHeading';
import { useReveal } from '@/shared/hooks/useReveal';

import { FEATURES } from '../data/landing.data';

const LEDGER = [
  { k: 'Deposit · UPI', v: '+ ₹200', c: 'text-up' },
  { k: 'Entry · Erangel Squad', v: '− ₹50', c: 'text-muted' },
  { k: 'Prize · #1 + 14 kills', v: '+ ₹2,500', c: 'text-up' },
  { k: 'Withdrawal · UPI', v: '− ₹2,000', c: 'text-muted' }
];

function Card({ icon: Icon, title, text, className = '', children, index }) {
  return (
    <div data-reveal style={{ '--d': `${(index % 3) * 0.08}s` }} className={className}>
      <article className="group relative h-full overflow-hidden border border-line bg-surface p-4 transition-[border-color,box-shadow] duration-300 hover:border-brand/50 hover:shadow-[var(--glow)] sm:p-7">
        
        <span aria-hidden="true" className="absolute top-0 left-0 h-0.5 w-0 bg-brand transition-[width] duration-500 group-hover:w-full" />
        <span className="grid h-10 w-10 shrink-0 -skew-x-6 sm:h-11 sm:w-11 place-items-center bg-brand/10 text-brand transition-colors duration-300 group-hover:bg-brand group-hover:text-white">
          <Icon size={21} />
        </span>
        <h3 className="mt-4 text-xl leading-none text-fg sm:mt-5 sm:text-3xl">{title}</h3>
        <p className="mt-2 text-xs leading-relaxed text-muted sm:text-sm">{text}</p>
        {children}
      </article>
    </div>
  );
}

export default function Features() {
  const root = useRef(null);
  useReveal(root);
  const [wallet, ...rest] = FEATURES;

  return (
    <section id="features" ref={root} className="scroll-mt-16 border-y border-line bg-bg-soft py-14 sm:py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Built for competitors"
          title={
            <>
              Why squads pick <span className="text-brand italic">GraxArena</span>
            </>
          }
          subtitle="Tournament tech that keeps your money safe and every lobby fair."
        />

        <div className="mt-8 grid grid-cols-2 gap-3 sm:mt-12 sm:gap-4 lg:grid-cols-3">
          <Card {...wallet} index={0} className="col-span-2 lg:row-span-2">
            <ul className="mt-5 divide-y divide-line border border-line bg-bg text-sm">
              {LEDGER.map((r, i) => (
                <li key={r.k} className={`items-center justify-between px-4 py-3 ${i % 2 ? 'hidden sm:flex' : 'flex'}`}>
                  <span className="text-muted">{r.k}</span>
                  <span className={`font-display text-lg font-bold ${r.c}`}>{r.v}</span>
                </li>
              ))}
              <li className="flex items-center justify-between bg-surface-2 px-4 py-3">
                <span className="font-semibold text-fg">Wallet balance</span>
                <span className="font-display text-2xl font-extrabold text-fg">₹650</span>
              </li>
            </ul>
            <p className="mt-2 text-right text-[11px] tracking-wide text-muted uppercase">Example ledger</p>
          </Card>
          {rest.map((f, i) => (
            <Card key={f.title} {...f} index={i + 1} />
          ))}
        </div>
      </div>
    </section>
  );
}
