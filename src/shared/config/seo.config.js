import { SITE } from './site.config';

/*
 * What Google and link previews show for each public page. Used by usePageMeta
 * in the browser and by scripts/prerender.mjs, which also builds sitemap.xml
 * from this list. A new public page needs an entry here and a route.
 *
 * Google cuts titles at about 60 characters and descriptions at about 155.
 * Only promise what the page itself says.
 */
export const PAGES = Object.freeze({
  home: {
    path: '/',
    title: `${SITE.name} — BGMI & Free Fire Tournaments on Telegram`,
    description:
      'Join daily BGMI and Free Fire custom-room tournaments on Telegram. Solo, Duo and Squad, prizes shown before you join, verified results and UPI withdrawals.'
  },
  contact: {
    path: '/contact',
    name: 'Contact Us',
    title: `Contact Us — ${SITE.name}`,
    description: `Room ID not received or payment stuck? Reach the ${SITE.name} support team on Telegram or by email, every day from 10 AM to 10 PM IST.`
  },
  terms: {
    path: '/terms',
    name: 'Terms & Conditions',
    title: `Terms & Conditions — ${SITE.name}`,
    description: `The rules for playing on ${SITE.name}: who can join (18+), entry fees and prizes, your wallet, withdrawals, results and disputes.`
  },
  privacy: {
    path: '/privacy-policy',
    name: 'Privacy Policy',
    title: `Privacy Policy — ${SITE.name}`,
    description: `What data ${SITE.name} collects when you play, why we need it and how we protect it. No KYC documents, no advertising trackers, and we never sell your data.`
  },
  fairPlay: {
    path: '/fair-play-policy',
    name: 'Fair Play Policy',
    title: `Fair Play Policy — ${SITE.name}`,
    description: `What counts as cheating in ${SITE.name} BGMI and Free Fire matches, how we check results, the penalties, and how to report a cheater.`
  },
  refund: {
    path: '/refund-policy',
    name: 'Refund & Cancellation',
    title: `Refund & Cancellation Policy — ${SITE.name}`,
    description: `When ${SITE.name} refunds your entry fee: cancelled matches are refunded in full to your wallet. How to ask for a refund, and how long it takes.`
  }
});

/** Unknown URLs, and the empty shell served for /admin and one-time links. */
export const NOT_FOUND_PAGE = Object.freeze({ title: `Page not found — ${SITE.name}`, noindex: true });
export const APP_SHELL = Object.freeze({ title: SITE.name, noindex: true });

/** Square brand picture for link previews (WhatsApp, Telegram…) and Google thumbnails. */
export const SHARE_IMAGE = Object.freeze({ path: '/brand/graxarena-share.jpg', width: 1080, height: 1080, alt: `${SITE.name} logo` });

/** The logo icon, for Google's knowledge panel. Google needs a bitmap of at least 112 × 112. */
export const LOGO_IMAGE = Object.freeze({ path: '/brand/graxarena-avatar-512.png', width: 512, height: 512 });
