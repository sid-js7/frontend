import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/** Scrolls to top on page change, or to `#section` when the URL has a hash. */
export default function ScrollManager() {
  // `key` changes on every navigation, so clicking the same #link twice scrolls again.
  const { pathname, hash, key } = useLocation();

  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      return undefined;
    }
    // Lazy pages may not be in the DOM yet; retry briefly.
    let tries = 0;
    const id = decodeURIComponent(hash.slice(1));
    const timer = setInterval(() => {
      const el = document.getElementById(id);
      if (el || ++tries > 20) {
        clearInterval(timer);
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 50);
    return () => clearInterval(timer);
  }, [pathname, hash, key]);

  return null;
}
