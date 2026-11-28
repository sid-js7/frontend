import { Home, LifeBuoy, Mail, RotateCw, Send } from 'lucide-react';
import { useEffect, useRef } from 'react';

import Button from '@/shared/components/ui/Button';
import { SITE } from '@/shared/config/site.config';
import { gsap, prefersReducedMotion, useGSAP } from '@/shared/lib/gsap';

import { STATUS_CONTENT } from '../data/statusContent';
import { useEmailVerification } from '../hooks/useEmailVerification';
import { maskEmail, STATUS } from '../utils/verification.util';

const TONES = {
  success: { ring: 'border-up/50 text-up', glow: 'bg-up/25', eyebrow: 'text-up' },
  warn: { ring: 'border-warn/50 text-warn', glow: 'bg-warn/20', eyebrow: 'text-warn' },
  error: { ring: 'border-brand/60 text-brand', glow: 'bg-brand/25', eyebrow: 'text-brand' }
};

function Verifying() {
  return (
    <div className="flex flex-col items-center text-center" role="status" aria-live="polite">
      <div className="relative grid h-28 w-28 place-items-center">
        <span data-spin className="absolute inset-0 rounded-full border-2 border-dashed border-brand/50" />
        <span data-spin-rev className="absolute inset-3 rounded-full border-2 border-brand border-t-transparent border-b-transparent" />
        <Mail size={36} className="relative text-brand" />
      </div>
      <p className="mt-8 font-display text-sm font-bold tracking-[0.25em] text-brand uppercase">Please wait</p>
      <h1 className="mt-2 text-5xl leading-none font-bold sm:text-6xl">Verifying your email</h1>
      <p className="mt-3 max-w-sm text-muted">Checking your secure link with the GraxArena servers…</p>
      <div className="mt-8 h-1 w-56 overflow-hidden bg-surface-2">
        <div data-scan className="h-full w-1/3 bg-gradient-to-r from-transparent via-brand to-transparent" />
      </div>
    </div>
  );
}

function Result({ status, result, retry }) {
  const content = STATUS_CONTENT[status] ?? STATUS_CONTENT[STATUS.ERROR];
  const tone = TONES[content.tone];
  const Icon = content.icon;
  const isSuccess = status === STATUS.SUCCESS || status === STATUS.ALREADY_VERIFIED;
  const masked = status === STATUS.SUCCESS ? maskEmail(result?.email) : '';

  return (
    <div className="flex flex-col items-center text-center" role="status" aria-live="polite">
      <div data-result-icon className="relative grid h-28 w-28 place-items-center">
        {isSuccess &&
          Array.from({ length: 10 }).map((_, i) => (
            <span
              key={i}
              data-spark
              aria-hidden="true"
              className="absolute top-1/2 left-1/2 h-1.5 w-1.5 rounded-full bg-up"
              style={{ '--a': `${i * 36}deg` }}
            />
          ))}
        <span className={`relative grid h-24 w-24 place-items-center border-2 bg-surface ${tone.ring}`}>
          <Icon size={44} strokeWidth={1.8} />
        </span>
      </div>

      <p data-result-text className={`mt-8 font-display text-sm font-bold tracking-[0.25em] uppercase ${tone.eyebrow}`}>
        {content.eyebrow}
      </p>
      <h1 data-result-text className="mt-2 text-5xl leading-none font-bold sm:text-6xl">
        {content.title}
      </h1>
      <p data-result-text className="mt-3 max-w-md text-muted">
        {content.text}
      </p>

      {masked && (
        <p data-result-text className="mt-5 inline-flex items-center gap-2 border border-line bg-surface-2 px-4 py-2 text-sm">
          <Mail size={16} className="text-up" />
          <span className="font-semibold">{masked}</span>
        </p>
      )}

      <div data-result-text className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
        {retry && (
          <Button onClick={retry}>
            <RotateCw size={16} /> Try again
          </Button>
        )}
        <Button href={SITE.telegramBotUrl} variant={retry ? 'outline' : 'primary'}>
          <Send size={16} /> {isSuccess ? 'Back to Telegram' : 'Open the bot'}
        </Button>
        <Button to="/" variant="outline">
          <Home size={16} /> Home
        </Button>
      </div>

      {!isSuccess && (
        <p data-result-text className="mt-6 inline-flex items-center gap-1.5 text-xs text-muted">
          <LifeBuoy size={14} /> Still stuck? Email <span className="text-fg">{SITE.supportEmail}</span>
        </p>
      )}
    </div>
  );
}

export default function VerifyEmailPage() {
  const root = useRef(null);
  const { status, result, retry } = useEmailVerification();
  const verifying = status === STATUS.VERIFYING;

  useEffect(() => {
    document.title = `Verify email — ${SITE.name}`;
    // Keep one-time-link pages out of search engines.
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return undefined;
      if (verifying) {
        gsap.to('[data-spin]', { rotate: 360, duration: 6, repeat: -1, ease: 'none' });
        gsap.to('[data-spin-rev]', { rotate: -360, duration: 1.4, repeat: -1, ease: 'none' });
        gsap.fromTo('[data-scan]', { xPercent: -120 }, { xPercent: 320, duration: 1.2, repeat: -1, ease: 'power1.inOut' });
        return undefined;
      }
      const tl = gsap.timeline();
      tl.from('[data-result-icon]', { scale: 0.4, opacity: 0, rotate: -20, duration: 0.7, ease: 'back.out(2)' }).from(
        '[data-result-text]',
        { y: 16, opacity: 0, stagger: 0.08, duration: 0.5, ease: 'power2.out' },
        '-=0.3'
      );
      gsap.utils.toArray('[data-spark]').forEach((el) => {
        const angle = (parseFloat(getComputedStyle(el).getPropertyValue('--a')) * Math.PI) / 180;
        tl.fromTo(
          el,
          { x: 0, y: 0, opacity: 1, scale: 1 },
          { x: Math.cos(angle) * 80, y: Math.sin(angle) * 80, opacity: 0, scale: 0.3, duration: 0.9, ease: 'power3.out' },
          0.25
        );
      });
      // Never leave the result half-faded (throttled/background tab).
      const t = setTimeout(() => tl.progress(1), 2000);
      return () => clearTimeout(t);
    },
    { scope: root, dependencies: [status], revertOnUpdate: true }
  );

  return (
    <section ref={root} className="relative isolate grid min-h-[100svh] place-items-center overflow-hidden px-4 py-16">
      <div aria-hidden="true" className="bg-grid absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)]" />

      <div className="hud shadow-ink w-full max-w-xl border border-line bg-surface px-6 py-12 sm:px-12">
        {verifying ? <Verifying /> : <Result status={status} result={result} retry={retry} />}
      </div>
    </section>
  );
}
