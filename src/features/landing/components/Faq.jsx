import { MessageCircle, Plus } from 'lucide-react';
import { useId, useRef, useState } from 'react';

import Button from '@/shared/components/ui/Button';
import SectionHeading from '@/shared/components/ui/SectionHeading';
import { SITE } from '@/shared/config/site.config';
import { useReveal } from '@/shared/hooks/useReveal';

import { FAQS } from '../data/landing.data';

function FaqItem({ q, a, open, onToggle }) {
  const id = useId();
  return (
    <div className={`border bg-surface transition-colors duration-300 ${open ? 'border-brand/60' : 'border-line'}`}>
      <h3>
        <button
          type="button"
          id={`${id}-btn`}
          aria-expanded={open}
          aria-controls={`${id}-panel`}
          onClick={onToggle}
          className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left font-display text-lg leading-tight sm:px-5 sm:py-4 sm:text-xl font-bold tracking-wide text-fg uppercase sm:text-2xl"
        >
          {q}
          <span
            className={`grid h-8 w-8 shrink-0 place-items-center transition-[rotate,background-color,color] duration-300 ${
              open ? 'rotate-45 bg-brand text-white' : 'bg-surface-2 text-brand'
            }`}
          >
            <Plus size={17} />
          </span>
        </button>
      </h3>
      <div
        id={`${id}-panel`}
        role="region"
        aria-labelledby={`${id}-btn`}
        className={`grid transition-[grid-template-rows] duration-300 ease-out ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
      >
        <div className="overflow-hidden">
          <p className="px-4 pb-4 text-sm sm:px-5 sm:pb-5 leading-relaxed text-muted sm:text-base">{a}</p>
        </div>
      </div>
    </div>
  );
}

export default function Faq() {
  const root = useRef(null);
  const [open, setOpen] = useState(0);
  useReveal(root);

  return (
    <section id="faq" ref={root} className="mx-auto max-w-7xl scroll-mt-16 px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-28">
      <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:grid-rows-[auto_1fr] lg:gap-x-16">
        <SectionHeading index={5} eyebrow="Got questions?" title="FAQ" subtitle="Quick answers before you drop in." />
        <div data-reveal className="space-y-2.5 sm:space-y-3 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          {FAQS.map((f, i) => (
            <FaqItem key={f.q} {...f} open={open === i} onToggle={() => setOpen(open === i ? -1 : i)} />
          ))}
        </div>
        <div data-reveal className="hud border border-line bg-surface p-5 sm:p-6 lg:col-start-1 lg:row-start-2 lg:self-start">
            <MessageCircle className="text-brand" size={26} />
            <p className="mt-3 font-display text-2xl leading-none font-bold text-fg uppercase">Still stuck?</p>
            <p className="mt-2 text-sm text-muted">Our team answers on Telegram and email every day.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button to="/contact" size="sm">
                Contact us
              </Button>
              <Button href={SITE.telegramBotUrl} size="sm" variant="outline">
                Telegram
              </Button>
            </div>
        </div>
      </div>
    </section>
  );
}
