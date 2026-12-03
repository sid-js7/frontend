/** Flash value for <Flash>: accepts a plain string or `{ text, tone }`. */
export const toFlash = (value, tone = 'ok') => (typeof value === 'string' ? { text: value, tone } : (value ?? null));
