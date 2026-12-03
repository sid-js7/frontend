import { FORMAT_LABEL, MAP_LABEL, MODE_LABEL } from '../config/match.config';

/** The backend stores money in paise (₹1 = 100). */
export const toPaise = (rupees) => Math.round(Number(rupees) * 100);
/** Paise → rupee text for an input ("4950" → "49.5"). */
export const fromPaise = (paise) => (Number.isFinite(Number(paise)) ? String(Number(paise) / 100) : '');

const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
export const formatINR = (paise) => `₹${inr.format((Number(paise) || 0) / 100)}`;

const dateTime = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
const shortDateTime = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

const valid = (d) => d && !Number.isNaN(new Date(d).getTime());
export const formatDateTime = (d) => (valid(d) ? dateTime.format(new Date(d)) : '—');
export const formatShort = (d) => (valid(d) ? shortDateTime.format(new Date(d)) : '—');

/** Date → value for <input type="datetime-local"> in the admin's local time. */
export function toLocalInput(d) {
  if (!valid(d)) return '';
  const x = new Date(d);
  const pad = (n) => String(n).padStart(2, '0');
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}T${pad(x.getHours())}:${pad(x.getMinutes())}`;
}

/** <input type="datetime-local"> value (local time) → ISO string, or null. */
export const fromLocalInput = (v) => (v && valid(v) ? new Date(v).toISOString() : null);

/** "BGMI · Classic · Squad · Erangel" */
export function matchSummary(m) {
  const game = m.game === 'free_fire' ? 'Free Fire' : 'BGMI';
  return [
    game,
    MODE_LABEL[m.mode] ?? m.mode,
    FORMAT_LABEL[m.teamFormat] ?? m.teamFormat,
    MAP_LABEL[m.map] ?? m.map,
    m.perspective ? m.perspective.toUpperCase() : null
  ]
    .filter(Boolean)
    .join(' · ');
}

/** "in 2h 5m" / "12m ago" relative to `now`. */
export function relative(d, now = Date.now()) {
  if (!valid(d)) return '';
  const diff = new Date(d).getTime() - now;
  const mins = Math.round(Math.abs(diff) / 60_000);
  const text = mins < 60 ? `${mins}m` : mins < 1440 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : `${Math.floor(mins / 1440)}d`;
  return diff >= 0 ? `in ${text}` : `${text} ago`;
}
