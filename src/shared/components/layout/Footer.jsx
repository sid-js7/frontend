import { Mail, Send, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

import { SITE } from '@/shared/config/site.config';

import Logo from '../ui/Logo';

const COLUMNS = [
  {
    title: 'Platform',
    links: [
      { label: 'Games', to: '/#games' },
      { label: 'Lobbies', to: '/#lobbies' },
      { label: 'How it works', to: '/#how-it-works' },
      { label: 'FAQ', to: '/#faq' }
    ]
  },
  {
    title: 'Legal',
    links: [
      { label: 'Terms & Conditions', to: '/terms' },
      { label: 'Privacy Policy', to: '/privacy-policy' },
      { label: 'Fair Play Policy', to: '/fair-play-policy' },
      { label: 'Refund & Cancellation', to: '/refund-policy' }
    ]
  },
  {
    title: 'Support',
    links: [
      { label: 'Contact Us', to: '/contact' },
      { label: 'Telegram Bot', href: SITE.telegramBotUrl },
      { label: SITE.supportEmail, href: `mailto:${SITE.supportEmail}` }
    ]
  }
];

const year = new Date().getFullYear();
const iconCls = 'grid h-10 w-10 place-items-center border border-line bg-surface text-fg transition-colors hover:border-brand hover:text-brand';

export default function Footer() {
  return (
    <footer className="relative border-t border-line bg-bg-soft">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand to-transparent" />
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <div className="col-span-2 lg:col-span-1">
            <Logo />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
              Skill-based esports tournaments for BGMI, Free Fire and the games coming next. Join through Telegram,
              compete in verified rooms and get paid out fast.
            </p>
            <div className="mt-6 flex gap-2">
              <a href={SITE.telegramBotUrl} target="_blank" rel="noopener noreferrer" aria-label="Telegram" className={iconCls}>
                <Send size={17} />
              </a>
              <a href={`mailto:${SITE.supportEmail}`} aria-label="Email support" className={iconCls}>
                <Mail size={17} />
              </a>
            </div>
          </div>

          {COLUMNS.map((col) => (
            <div key={col.title} className={col.title === 'Support' ? 'col-span-2 sm:col-span-1' : undefined}>
              <h3 className="text-lg tracking-wider text-fg">{col.title}</h3>
              <ul className="mt-3 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.label}>
                    {l.to ? (
                      <Link to={l.to} className="text-sm text-muted transition-colors hover:text-brand">
                        {l.label}
                      </Link>
                    ) : (
                      <a
                        href={l.href}
                        {...(l.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                        className="text-sm break-all text-muted transition-colors hover:text-brand"
                      >
                        {l.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <p className="mt-12 text-xs leading-relaxed text-muted/80">
          BGMI and Free Fire are trademarks of their respective owners. {SITE.name} is an independent tournament organiser
          and is not affiliated with, endorsed or sponsored by KRAFTON, Garena or their affiliates.
        </p>
      </div>

      <div className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          {/* The prerendered year can be last year's until the next deploy. */}
          <p suppressHydrationWarning>
            © {year} {SITE.name}. All rights reserved.
          </p>
          <p className="inline-flex items-center gap-2">
            <ShieldCheck size={14} className="text-brand" /> 18+ only · Skill-based competition · Play responsibly
          </p>
        </div>
      </div>
    </footer>
  );
}
