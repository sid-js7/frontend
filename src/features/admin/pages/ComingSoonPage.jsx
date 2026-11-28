import { useEffect } from 'react';

import Button from '@/shared/components/ui/Button';
import { SITE } from '@/shared/config/site.config';

/** Placeholder for admin modules that are not built yet. */
export default function ComingSoonPage({ title }) {
  useEffect(() => {
    document.title = `${title} — ${SITE.name} Admin`;
  }, [title]);

  return (
    <div className="bg-grid hud grid min-h-[60vh] place-items-center border border-line bg-surface px-4 text-center">
      <div>
        <span className="bg-brand px-3 py-1 font-display text-xs font-bold tracking-widest text-white uppercase">In progress</span>
        <h1 className="mt-4 text-6xl leading-[0.9] text-fg sm:text-7xl">{title}</h1>
        <p className="mt-3 text-muted">This module is being built next.</p>
        <Button to="/admin" variant="outline" className="mt-7">
          Back to dashboard
        </Button>
      </div>
    </div>
  );
}
