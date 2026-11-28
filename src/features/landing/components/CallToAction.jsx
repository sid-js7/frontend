import { Send } from 'lucide-react';
import { useRef } from 'react';

import Button from '@/shared/components/ui/Button';
import { SITE } from '@/shared/config/site.config';
import { useReveal } from '@/shared/hooks/useReveal';

import GameArt from './GameArt';

export default function CallToAction() {
  const root = useRef(null);
  useReveal(root);

  return (
    <section ref={root} className="mx-auto max-w-7xl px-4 pb-14 sm:px-6 sm:pb-20 lg:px-8 lg:pb-28">
      <div
        data-reveal="scale"
        className="relative overflow-hidden brand-gradient px-5 py-12 text-white [clip-path:polygon(0_0,100%_0,100%_calc(100%-28px),calc(100%-28px)_100%,0_100%)] sm:px-14 sm:py-20"
      >
        <div aria-hidden="true" className="stripes absolute inset-0 opacity-70" />
        <GameArt aria-hidden="true" className="absolute -right-12 -bottom-12 w-52 animate-float text-black/20 sm:-right-10 sm:-bottom-16 sm:w-[26rem]" />
        <div className="relative max-w-2xl">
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
        </div>
      </div>
    </section>
  );
}
