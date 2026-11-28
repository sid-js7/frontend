import { ArrowUpRight, Clock, ShieldCheck } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';

import { selectAdmin } from '@/features/auth/authSlice';
import { SITE } from '@/shared/config/site.config';
import { gsap, prefersReducedMotion, useGSAP } from '@/shared/lib/gsap';

import Panel from '../components/Panel';
import { ADMIN_NAV, ROLE_LABEL } from '../config/nav.config';

const fmt = (d) =>
  d ? new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(d)) : '—';

export default function DashboardPage() {
  const admin = useSelector(selectAdmin);
  const root = useRef(null);
  const groups = ADMIN_NAV.map((g) => ({
    ...g,
    items: g.items.filter((i) => i.to !== '/admin' && (!i.roles || i.roles.includes(admin?.role)))
  })).filter((g) => g.items.length);

  useEffect(() => {
    document.title = `Dashboard — ${SITE.name} Admin`;
  }, []);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return undefined;
      const tw = gsap.from('[data-dash]', { y: 24, autoAlpha: 0, stagger: 0.05, duration: 0.5, ease: 'power3.out' });
      const t = setTimeout(() => tw.progress(1), 2000);
      return () => clearTimeout(t);
    },
    { scope: root }
  );

  return (
    <div ref={root} className="space-y-5">
      <section data-dash className="brand-gradient relative overflow-hidden p-6 text-white sm:p-8">
        <p className="font-display text-sm font-bold tracking-[0.25em] text-white/80 uppercase">{ROLE_LABEL[admin?.role] ?? 'Staff'}</p>
        <h1 className="mt-1 text-5xl leading-[0.9] sm:text-6xl">Welcome, {admin?.name || 'commander'}</h1>
        <p className="mt-4 inline-flex items-center gap-2 bg-black/25 px-3 py-1.5 text-sm">
          <Clock size={14} /> Last sign-in: {fmt(admin?.lastLoginAt)}
        </p>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        {groups.map((g) => (
          <Panel key={g.group} title={g.group} data-dash bodyClassName="divide-y divide-line">
            {g.items.map(({ label, to, icon: Icon, text }) => (
              <Link key={to} to={to} className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-surface-2">
                <span className="grid h-11 w-11 shrink-0 -skew-x-6 place-items-center bg-brand/10 text-brand transition-colors group-hover:bg-brand group-hover:text-white">
                  <Icon size={20} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-xl leading-none font-bold tracking-wide text-fg uppercase">{label}</span>
                  {text && <span className="mt-1 block truncate text-sm text-muted">{text}</span>}
                </span>
                <ArrowUpRight size={18} className="shrink-0 text-muted transition-colors group-hover:text-brand" />
              </Link>
            ))}
          </Panel>
        ))}
      </div>

      <p data-dash className="inline-flex items-center gap-2 text-xs text-muted">
        <ShieldCheck size={14} className="text-up" /> Your session renews automatically and ends when you sign out.
      </p>
    </div>
  );
}
