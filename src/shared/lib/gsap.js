import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger, useGSAP);

// Web fonts change layout height after first paint; re-measure scroll triggers then.
if (typeof document !== 'undefined' && document.fonts?.ready) {
  document.fonts.ready.then(() => ScrollTrigger.refresh());
}

export { gsap, ScrollTrigger, useGSAP };

/**
 * Shows the `[data-intro]` element. Prerendered pages arrive with it hidden (see
 * index.css), so the text does not show, vanish and fade in again. Call it first
 * in the effect that plays the intro.
 */
export const startIntro = () => document.documentElement.classList.remove('intro');

/** True when the user asked the OS to minimise motion. */
export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Phones, tablets and touch screens (below Tailwind `lg`, or a coarse pointer).
 * They get a still, lighter version of heavy effects: no endless loops,
 * no scroll-scrubbed parallax. Matches the `lg:` breakpoint used in markup.
 */
export const LITE_MOTION_QUERY = '(max-width: 1023.98px), (pointer: coarse)';

/** True when heavy, continuous motion should be skipped (lite device or reduced motion). */
export const prefersLiteMotion = () =>
  typeof window !== 'undefined' && (prefersReducedMotion() || window.matchMedia(LITE_MOTION_QUERY).matches);
