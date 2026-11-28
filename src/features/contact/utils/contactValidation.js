export const TOPICS = [
  'Match / result issue',
  'Deposit or withdrawal',
  'Refund request',
  'Report a cheater',
  'Account & KYC',
  'Partnership / business',
  'Other'
];

export const LIMITS = { name: 60, email: 120, telegram: 33, message: 1500 };

/* oxlint-disable no-control-regex -- stripping control characters is the point */
// Strip control characters (incl. CR/LF that could inject mail headers).
const clean = (v) => String(v ?? '').replace(/[\u0000-\u001F\u007F]/g, ' ').trim();
const cleanMultiline = (v) => String(v ?? '').replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, '').trim();

export function sanitizeContact(values) {
  return {
    name: clean(values.name).slice(0, LIMITS.name),
    email: clean(values.email).slice(0, LIMITS.email),
    telegram: clean(values.telegram).replace(/^@/, '').slice(0, LIMITS.telegram),
    topic: TOPICS.includes(values.topic) ? values.topic : '',
    message: cleanMultiline(values.message).slice(0, LIMITS.message)
  };
}

export function validateContact(v) {
  const errors = {};
  if (v.name.length < 2) errors.name = 'Please enter your name.';
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v.email)) errors.email = 'Enter a valid email address.';
  if (v.telegram && !/^[A-Za-z0-9_]{5,32}$/.test(v.telegram))
    errors.telegram = 'Telegram usernames are 5–32 letters, numbers or underscores.';
  if (!v.topic) errors.topic = 'Choose a topic.';
  if (v.message.length < 10) errors.message = 'Tell us a little more (at least 10 characters).';
  return errors;
}
