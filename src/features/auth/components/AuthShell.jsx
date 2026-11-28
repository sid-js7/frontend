import { Fingerprint, ShieldCheck, Timer } from 'lucide-react';
import { useEffect, useRef } from 'react';

import { ThemeToggle } from '@/features/theme';
import Logo from '@/shared/components/ui/Logo';
import { gsap, prefersReducedMotion, useGSAP } from '@/shared/lib/gsap';

const POINTS = [
  { icon: ShieldCheck, text: 'Short-lived, encrypted sessions' },
  { icon: Timer, text: 'Auto-lock after repeated failed sign-ins' },
  { icon: Fingerprint, text: 'Every admin action is audit-logged' }
];

/**
 * Split-screen frame for the admin sign-in & password screens.
 * `title` renders in the card's ink header bar.
 */
export default function AuthShell({ title, children }) {
  const root = useRef(null);

  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return undefined;
      const tl = gsap.timeline();
      tl.from('[data-auth-card]', { y: 30, autoAlpha: 0, duration: 0.6, ease: 'power3.out' }, 0.05)
        .from('[data-auth-line]', { yPercent: 100, duration: 0.8, stagger: 0.1, ease: 'power4.out' }, 0.1)
        .from('[data-auth-point]', { x: -30, autoAlpha: 0, stagger: 0.08, duration: 0.45, ease: 'power2.out' }, 0.4);
      // Never leave the form half-faded (throttled/background tab).
      const t = setTimeout(() => tl.progress(1), 2000);
      return () => clearTimeout(t);
    },
    { scope: root }
  );

  return (
    <div ref={root} className="grid min-h-[100svh] bg-bg text-fg lg:grid-cols-[1.05fr_0.95fr]">
      {/* Brand panel */}
      <aside className="brand-gradient relative hidden flex-col justify-between overflow-hidden p-12 text-white lg:flex">
        <Logo tone="light" />

        <div>
          <p className="font-display text-sm font-bold tracking-[0.25em] text-white/80 uppercase">Staff only</p>
          <h2 className="mt-2 text-7xl leading-[0.88] xl:text-8xl">
            <span className="block overflow-hidden">
              <span data-auth-line className="block">
                Run the
              </span>
            </span>
            <span className="block overflow-hidden">
              <span data-auth-line className="block">
                arena.
              </span>
            </span>
          </h2>
          <p className="mt-6 max-w-sm text-lg text-white/90">
            Manage tournaments, results, wallets and payouts from one console.
          </p>
          <ul className="mt-8 space-y-3">
            {POINTS.map(({ icon: Icon, text }) => (
              <li key={text} data-auth-point className="flex items-center gap-3">
                <span className="grid h-9 w-9 -skew-x-12 place-items-center bg-white text-brand">
                  <Icon size={17} />
                </span>
                <span className="font-display text-xl font-bold tracking-wide uppercase">{text}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-sm text-white/80">Authorised staff only. Unauthorised access is prohibited and monitored.</p>
      </aside>

      {/* Form side */}
      <main className="flex flex-col">
        <header className="flex items-center justify-between p-5">
          <Logo className="lg:invisible" />
          <ThemeToggle />
        </header>
        <div className="flex flex-1 items-center justify-center px-4 pb-14 sm:px-5">
          <div data-auth-card className="hud w-full max-w-md border border-line bg-surface shadow-ink">
            <p className="flex items-center gap-2 border-b border-line px-6 py-3.5 font-display text-sm font-bold tracking-[0.25em] text-muted uppercase before:h-2 before:w-2 before:rotate-45 before:bg-brand">{title}</p>
            <div className="px-6 py-8">{children}</div>
          </div>
        </div>
      </main>
    </div>
  );
}
