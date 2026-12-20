/**
 * Public, build-time site configuration.
 * Values come from VITE_* env vars and are validated so a bad or malicious
 * value can never become a link on the page (e.g. a `javascript:` URL).
 */

function safeUrl(value, { fallback, allowedHosts }) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') return fallback;
    if (allowedHosts && !allowedHosts.includes(url.hostname)) return fallback;
    return url.toString();
  } catch {
    return fallback;
  }
}

function safeEmail(value, fallback) {
  return typeof value === 'string' && /^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/i.test(value)
    ? value
    : fallback;
}

const env = import.meta.env;

export const SITE = Object.freeze({
  name: 'GraxArena',
  /** The address Google should list (canonical links, sitemap). public/robots.txt has it too. */
  url: 'https://graxarena.com',
  tagline: 'Squad up. Lock in. Top the board.',
  legalEntity: 'GraxArena',
  telegramBotUrl: safeUrl(env.VITE_TELEGRAM_BOT_URL, {
    fallback: 'https://t.me/GraxArena_Bot',
    allowedHosts: ['t.me', 'telegram.me']
  }),
  supportEmail: safeEmail(env.VITE_SUPPORT_EMAIL, 'support@graxarena.com'),
  supportHours: 'Mon – Sun, 10:00 AM – 10:00 PM IST'
});

export const GAMES = Object.freeze([
  {
    id: 'bgmi',
    name: 'BGMI',
    full: 'Battlegrounds Mobile India',
    status: 'live',
    modes: ['Classic', 'Arena', 'TDM'],
    formats: ['Solo', 'Duo', 'Squad'],
    maps: ['Erangel', 'Miramar', 'Sanhok', 'Vikendi', 'Livik', 'Nusa'],
    perspectives: ['TPP', 'FPP']
  },
  {
    id: 'free_fire',
    name: 'Free Fire',
    full: 'Free Fire MAX',
    status: 'live',
    modes: ['Battle Royale', 'Clash Squad'],
    formats: ['Solo', 'Duo', 'Squad'],
    maps: ['Bermuda', 'Bermuda Remastered', 'Purgatory', 'Kalahari', 'Alpine', 'Nexterra', 'Solara']
  }
]);
