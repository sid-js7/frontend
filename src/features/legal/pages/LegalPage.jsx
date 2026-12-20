import { ShieldCheck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import { PAGES } from '@/shared/config/seo.config';
import { usePageMeta } from '@/shared/hooks/usePageMeta';
import { gsap, prefersReducedMotion, startIntro, useGSAP } from '@/shared/lib/gsap';

import PageHeader from '@/shared/components/ui/PageHeader';

import { LEGAL_DOCS } from '../data/legal.data';

const OTHER_DOCS = [
  { key: 'terms', label: 'Terms & Conditions', to: '/terms' },
  { key: 'privacy', label: 'Privacy Policy', to: '/privacy-policy' },
  { key: 'fairPlay', label: 'Fair Play Policy', to: '/fair-play-policy' },
  { key: 'refund', label: 'Refund & Cancellation', to: '/refund-policy' }
];

export default function LegalPage({ docKey }) {
  const doc = LEGAL_DOCS[docKey];
  const root = useRef(null);
  const [active, setActive] = useState(doc.sections[0]?.id);

  usePageMeta(PAGES[docKey]);

  // Highlight the section currently in view.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: '-30% 0px -60% 0px' }
    );
    doc.sections.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [doc]);

  useGSAP(
    () => {
      startIntro();
      gsap.to('[data-read-progress]', {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: { trigger: '[data-legal-body]', start: 'top 120', end: 'bottom bottom', scrub: true }
      });
      if (prefersReducedMotion()) return;
      gsap.from('[data-legal-section]', {
        y: 24,
        opacity: 0,
        duration: 0.6,
        stagger: 0.06,
        ease: 'power2.out',
        delay: 0.2
      });
    },
    { scope: root, dependencies: [docKey], revertOnUpdate: true }
  );

  return (
    <div ref={root}>
      <div aria-hidden="true" className="fixed inset-x-0 top-0 z-[60] h-0.5">
        <div data-read-progress className="h-full origin-left scale-x-0 bg-brand" />
      </div>

      <PageHeader eyebrow={doc.eyebrow} title={doc.title} subtitle={doc.intro} />

      {doc.summary && (
        <div className="mx-auto mb-10 max-w-7xl px-4 sm:px-6 lg:px-8">
          <section aria-labelledby="summary-title" className="border border-brand bg-brand/5 p-6">
            <h2 id="summary-title" className="font-display text-sm font-bold tracking-[0.25em] text-brand uppercase">
              At a glance
            </h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {doc.summary.map((item) => (
                <li key={item} className="flex gap-2 text-sm leading-relaxed text-fg">
                  <ShieldCheck size={16} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 pb-14 sm:px-6 sm:pb-20 lg:grid-cols-[260px_minmax(0,1fr)] lg:px-8">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <nav aria-label="On this page" className="border border-line bg-surface p-5">
            <p className="font-display text-sm font-bold tracking-[0.25em] text-brand uppercase">On this page</p>
            <ol className="mt-3 space-y-1">
              {doc.sections.map((s, i) => (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    className={`flex gap-2 border-l-2 py-1.5 pl-3 text-sm transition-colors ${
                      active === s.id ? 'border-brand text-fg' : 'border-transparent text-muted hover:text-fg'
                    }`}
                  >
                    <span className="font-display text-brand">{String(i + 1).padStart(2, '0')}</span>
                    {s.h}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <nav aria-label="Other policies" className="mt-4 hidden border border-line bg-surface p-5 lg:block">
            <p className="font-display text-sm font-bold tracking-[0.25em] text-brand uppercase">Other policies</p>
            <ul className="mt-3 space-y-2">
              {OTHER_DOCS.filter((d) => d.key !== docKey).map((d) => (
                <li key={d.key}>
                  <Link to={d.to} className="text-sm text-muted hover:text-brand">
                    {d.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        <article data-legal-body data-intro className="prose-legal max-w-3xl">
          {doc.sections.map((s, i) => (
            <section key={s.id} id={s.id} data-legal-section className="scroll-mt-28">
              <h2>
                <span className="mr-2 text-brand">{String(i + 1).padStart(2, '0')}.</span>
                {s.h}
              </h2>
              {s.callout && (
                <p className="!text-fg border-l-4 border-brand bg-brand/5 px-4 py-3 font-semibold">{s.callout}</p>
              )}
              {s.p?.map((para) => (
                <p key={para}>{para}</p>
              ))}
              {s.table && (
                <div className="mb-4 overflow-x-auto border border-line">
                  {/* Phones: each row stacks into a labelled block. From `sm` up: a normal table. */}
                  <table className="block w-full text-left text-sm sm:table sm:min-w-[560px]">
                    <thead className="hidden bg-surface sm:table-header-group">
                      <tr>
                        {s.table.head.map((h) => (
                          <th key={h} scope="col" className="border-b border-line px-4 py-3 font-semibold text-fg">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="block sm:table-row-group">
                      {s.table.rows.map((row) => (
                        <tr key={row[0]} className="block border-b border-line align-top last:border-b-0 sm:table-row">
                          {row.map((cell, ci) =>
                            ci === 0 ? (
                              <th
                                key={ci}
                                scope="row"
                                className="block bg-surface px-4 py-3 font-semibold text-fg sm:table-cell sm:bg-transparent sm:font-medium"
                              >
                                {cell}
                              </th>
                            ) : (
                              <td key={ci} className="block px-4 py-3 leading-relaxed text-muted sm:table-cell">
                                <span className="mb-0.5 block text-xs font-semibold text-fg sm:hidden">{s.table.head[ci]}</span>
                                {cell}
                              </td>
                            )
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {s.list && (
                <ul>
                  {s.list.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
              {s.after?.map((para) => (
                <p key={para}>{para}</p>
              ))}
            </section>
          ))}
        </article>
      </div>
    </div>
  );
}
