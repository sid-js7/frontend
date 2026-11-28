import { Clock, Mail, MessageCircle, ShieldAlert } from 'lucide-react';
import { useEffect, useRef } from 'react';

import PageHeader from '@/shared/components/ui/PageHeader';
import { SITE } from '@/shared/config/site.config';
import { useReveal } from '@/shared/hooks/useReveal';

import ContactForm from '../components/ContactForm';

const CHANNELS = [
  {
    icon: MessageCircle,
    title: 'Telegram bot',
    text: 'Fastest for match & wallet help.',
    value: 'Open the bot',
    href: SITE.telegramBotUrl,
    external: true
  },
  {
    icon: Mail,
    title: 'Email',
    text: 'For detailed queries & documents.',
    value: SITE.supportEmail,
    href: `mailto:${SITE.supportEmail}`
  },
  {
    icon: Clock,
    title: 'Support hours',
    text: 'We reply within a few hours.',
    value: SITE.supportHours
  }
];

export default function ContactPage() {
  const root = useRef(null);
  useReveal(root);

  useEffect(() => {
    document.title = `Contact Us — ${SITE.name}`;
  }, []);

  return (
    <div ref={root}>
      <PageHeader
        eyebrow="Support"
        title="Contact us"
        subtitle="Room ID not received? Payment stuck? Want to partner with us? Reach the GraxArena team here."
      />

      <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-[1fr_1.4fr] lg:px-8">
        <div className="space-y-4">
          {CHANNELS.map(({ icon: Icon, title, text, value, href, external }, i) => {
            const body = (
              <>
                <span className="grid h-12 w-12 shrink-0 -skew-x-6 place-items-center bg-brand/10 text-brand transition-colors group-hover:bg-brand group-hover:text-white">
                  <Icon size={22} />
                </span>
                <span className="min-w-0">
                  <span className="block font-display text-2xl leading-none tracking-wide uppercase">{title}</span>
                  <span className="block text-sm text-muted">{text}</span>
                  <span className="mt-1 block text-sm font-semibold break-all text-fg">{value}</span>
                </span>
              </>
            );
            const cls =
              'group flex items-start gap-4 border border-line bg-surface p-5 transition-colors hover:border-brand';
            return href ? (
              <a
                key={title}
                href={href}
                data-reveal="left"
                style={{ '--d': `${i * 0.1}s` }}
                className={cls}
                {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              >
                {body}
              </a>
            ) : (
              <div key={title} data-reveal="left" style={{ '--d': `${i * 0.1}s` }} className={cls}>
                {body}
              </div>
            );
          })}

          <div data-reveal="left" className="flex gap-3 border border-brand bg-brand/5 p-5 text-sm">
            <ShieldAlert size={20} className="shrink-0 text-brand" />
            <p className="text-muted">
              {SITE.name} staff will <span className="font-semibold text-fg">never</span> DM you first asking for
              money, OTPs or passwords. Only trust the official bot.
            </p>
          </div>
        </div>

        <div data-reveal="right" className="hud shadow-ink border border-line bg-surface p-6 sm:p-8">
          <h2 className="text-4xl leading-none font-bold">Send a message</h2>
          <p className="mt-1 mb-6 text-sm text-muted">We usually respond within a few hours.</p>
          <ContactForm />
        </div>
      </div>
    </div>
  );
}
