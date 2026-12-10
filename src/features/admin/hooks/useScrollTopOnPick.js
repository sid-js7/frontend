import { useEffect } from 'react';

const NARROW = '(max-width: 1023.98px)';

/**
 * On phones and tablets the detail replaces the list, so when a row is picked
 * the page jumps back to the top, where the detail starts.
 */
export function useScrollTopOnPick(id) {
  useEffect(() => {
    if (id && window.matchMedia(NARROW).matches) window.scrollTo({ top: 0, behavior: 'instant' });
  }, [id]);
}
