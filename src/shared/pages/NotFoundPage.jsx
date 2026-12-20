import Button from '@/shared/components/ui/Button';
import { NOT_FOUND_PAGE } from '@/shared/config/seo.config';
import { usePageMeta } from '@/shared/hooks/usePageMeta';

export default function NotFoundPage() {
  usePageMeta(NOT_FOUND_PAGE);

  return (
    <section className="bg-grid relative grid min-h-[75vh] place-items-center overflow-hidden px-4 text-center">
      <div>
        <p className="outline-text font-display [--outline-color:var(--brand)] text-[10rem] leading-[0.8] font-bold text-brand sm:text-[14rem]">404</p>
        <h1 className="mt-4 text-5xl font-bold">Out of the zone</h1>
        <p className="mt-2 text-muted">This page doesn&apos;t exist or was moved.</p>
        <Button to="/" size="lg" className="mt-8">
          Back to base
        </Button>
      </div>
    </section>
  );
}
