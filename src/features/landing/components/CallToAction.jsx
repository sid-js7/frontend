import { RotateCcw, Send, ShieldCheck, Zap } from 'lucide-react';
import { useRef } from 'react';

import Button from '@/shared/components/ui/Button';
import { BrandMark } from '@/shared/components/ui/Logo';
import { SITE } from '@/shared/config/site.config';
import { useReveal } from '@/shared/hooks/useReveal';

// Same promises the Lobbies and Features sections make, nothing new.
const PROMISES = [
  { icon: ShieldCheck, text: 'Verified results' },
  { icon: Zap, text: 'UPI payouts' },
  { icon: RotateCcw, text: 'Refund if cancelled' }
];

/** Closing banner: the crest at the centre of the arena, rings pulsing out from it. */
export default function CallToAction() {
  const root = useRef(null);
  useReveal(root);

  return (
    <section ref={root} className="mx-auto max-w-7xl px-4 pb-14 sm:px-6 sm:pb-20 lg:px-8 lg:pb-28">
      <div data-reveal="scale" className="cut-lg relative isolate overflow-hidden brand-gradient px-5 py-12 text-white sm:px-14 sm:py-20">
        <div aria-hidden="true" className="stripes absolute inset-0 -z-10 opacity-70" />
        <div aria-hidden="true" className="absolute -top-1/2 -left-1/4 -z-10 h-[150%] w-2/3 rotate-12 bg-gradient-to-b from-white/15 to-transparent lg:from-white/20 lg:blur-3xl" />

        {/* Arena rings + crest */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 -z-10 hidden aspect-square h-[120%] -translate-y-1/2 sm:-right-24 sm:block sm:opacity-60 lg:-right-16 lg:h-full lg:opacity-100 xl:right-0 xl:h-[112%]"
        >
          <span className="absolute inset-0 rounded-full border border-white/15" />
          <span className="absolute inset-[14%] rounded-full border border-white/20" />
          <span className="absolute inset-[28%] rounded-full border border-white/30" />
          <svg viewBox="0 0 100 100" className="absolute inset-[7%] animate-[spin_40s_linear_infinite]">
            <circle cx="50" cy="50" r="49" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth=".6" strokeDasharray="10 22" />
          </svg>
          <span className="absolute inset-[28%] animate-ping-soft rounded-full border-2 border-white/40 [animation-duration:3.2s]" />
          <span className="absolute inset-[30%] rounded-full bg-black/20 blur-2xl" />
          <BrandMark tone="light" className="absolute inset-[31%] animate-float drop-shadow-[0_24px_30px_rgb(0_0_0/0.35)]" />
        </div>

        <div className="relative max-w-xl">
          <p className="font-display text-sm font-bold tracking-[0.25em] text-white/80 uppercase">Your squad is waiting</p>
          <h2 className="mt-3 text-[2.6rem] leading-[0.9] sm:text-7xl">
            Ready to enter <span className="italic">the arena?</span>
          </h2>
          <p className="mt-5 max-w-md text-white/85 sm:text-lg">
            Open the {SITE.name} bot, register in under a minute and join tonight&apos;s lobbies.
          </p>
          <Button href={SITE.telegramBotUrl} variant="white" size="responsive" className="mt-7 w-full sm:mt-8 sm:w-auto">
            <Send size={18} /> Start the bot
          </Button>
          <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 sm:mt-7">
            {PROMISES.map(({ icon: Icon, text }) => (
              <li key={text} className="inline-flex items-center gap-1.5 font-display text-sm font-bold tracking-wider text-white/90 uppercase">
                <Icon size={15} /> {text}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
