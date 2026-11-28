import { useEffect } from 'react';

/**
 * Reveals every `[data-reveal]` element inside `scope` when it scrolls into view
 * (styles live in index.css). Optional `data-reveal="left" | "right"` (clip wipe, never moves the box) or `"scale"`
 * and a `--d` CSS variable for stagger delay.
 *
 * Never leaves content hidden: without IntersectionObserver, or after a
 * safety timeout, everything is shown.
 */
export function useReveal(scope) {
  useEffect(() => {
    const root = scope.current;
    if (!root) return undefined;
    const els = [...root.querySelectorAll('[data-reveal]')];
    const show = (el) => el.classList.add('in');

    if (!('IntersectionObserver' in window) || !document.documentElement.classList.contains('motion')) {
      els.forEach(show);
      return undefined;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          // Reveal on entering, and also anything already scrolled past (e.g. after an anchor jump).
          if (e.isIntersecting || e.boundingClientRect.top < 0) {
            show(e.target);
            io.unobserve(e.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px' }
    );
    els.forEach((el) => io.observe(el));

    // Safety nets: an anchor jump can skip elements without an observer callback,
    // and throttled tabs may deliver callbacks late. Reveal anything at or above the fold.
    const sweep = () => {
      const limit = window.innerHeight * 0.95;
      els.forEach((el) => {
        if (!el.classList.contains('in') && el.getBoundingClientRect().top < limit) {
          show(el);
          io.unobserve(el);
        }
      });
    };
    let pending = 0;
    const onScroll = () => {
      clearTimeout(pending);
      pending = setTimeout(sweep, 120);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    const t = setTimeout(sweep, 2500);

    return () => {
      io.disconnect();
      clearTimeout(t);
      clearTimeout(pending);
      window.removeEventListener('scroll', onScroll);
    };
  }, [scope]);
}
