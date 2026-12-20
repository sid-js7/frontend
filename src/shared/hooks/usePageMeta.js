import { useEffect } from 'react';

import { applyPageMeta } from '@/shared/lib/pageMeta';

/** Title, description and search tags for a public page: `usePageMeta(PAGES.contact)`. */
export function usePageMeta(page) {
  useEffect(() => applyPageMeta(page), [page]);
}
