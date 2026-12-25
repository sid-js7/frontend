import { reasonOf } from '@/features/finance/config/finance.config';

/** Mirrored from the backend (constants.config.js → BROADCAST_CONFIG). */
export const LIMITS = {
  title: 100,
  message: 3900,
  messageWithMedia: 900,
  url: 2048,
  buttons: 5,
  buttonText: 40,
  perSecond: 10
};

export const STATUS = {
  sending: { label: 'Sending', cls: 'border-warn/50 bg-warn/10 text-warn' },
  completed: { label: 'Completed', cls: 'border-up/40 bg-up/10 text-up' },
  cancelled: { label: 'Cancelled', cls: 'border-line bg-surface-2 text-muted' },
  failed: { label: 'Failed', cls: 'border-brand/40 bg-brand/10 text-brand' }
};

export const STATUS_FILTERS = [{ value: '', label: 'All' }, ...Object.entries(STATUS).map(([value, { label }]) => ({ value, label }))];

/** Result for one player; the keys are also the counters on a broadcast. */
export const DELIVERY_STATUS = {
  sent: { label: 'Received', cls: 'text-up' },
  blocked: { label: 'Blocked', cls: 'text-warn' },
  failed: { label: 'Failed', cls: 'text-brand' }
};

export const DELIVERY_FILTERS = [{ value: '', label: 'All' }, ...Object.entries(DELIVERY_STATUS).map(([value, { label }]) => ({ value, label }))];

/** Why a player did not get it, in plain words; Telegram's own text when it is not a known one. */
export function deliveryReason({ status, error }) {
  if (status === 'sent') return null;
  if (/deactivated/i.test(error ?? '')) return 'Deleted their Telegram account.';
  if (status === 'blocked') return 'Blocked the bot.';
  if (/chat not found|user not found|PEER_ID_INVALID/i.test(error ?? '')) return 'Telegram doesn’t know this chat. They have to start the bot again.';
  return telegramErrorText(error);
}

/** A new key per form, so a double click or a retry starts one broadcast. */
export const newBroadcastKey = () =>
  `bc_${typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID().replaceAll('-', '') : `${Date.now()}${Math.random().toString(36).slice(2)}`}`;

// ------------------------------------------------------------ the message

let rowId = 0;
/** Rows need a stable React key while they are edited; it is never sent. */
export const newButton = () => ({ key: ++rowId, text: '', url: '' });

export const EMPTY_MESSAGE = { title: '', message: '', media: 'none', imageUrl: '', videoFileId: '', buttons: [] };

/** An earlier message (a broadcast, or content as sent) back in the form, to send again or change. */
export const toForm = ({ title, message, imageUrl, videoFileId, buttons }) => ({
  title,
  message,
  media: videoFileId ? 'video' : imageUrl ? 'image' : 'none',
  imageUrl: imageUrl ?? '',
  videoFileId: videoFileId ?? '',
  buttons: (buttons ?? []).map(({ text, url }) => ({ ...newButton(), text, url }))
});

export const MEDIA_OPTIONS = [
  { value: 'none', label: 'None' },
  { value: 'image', label: 'Image' },
  { value: 'video', label: 'Video' }
];

export const messageMax = (form) => (form.media === 'none' ? LIMITS.message : LIMITS.messageWithMedia);

const FILE_ID = /^[A-Za-z0-9_-]{30,255}$/;

/** The chosen picture or video. The bot answers a video with "TUTORIAL_VIDEO_FILE_ID=…": the whole line may be pasted. */
export const mediaOf = (form) => ({
  imageUrl: form.media === 'image' ? form.imageUrl.trim() : '',
  videoFileId: form.media === 'video' ? form.videoFileId.trim().replace(/^[A-Z_]+=/, '') : ''
});

/** A full https:// address with a real host name, as the backend requires. */
export function isHttpsUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname.includes('.') && value.length <= LIMITS.url;
  } catch {
    return false;
  }
}

/**
 * Problems per field: { title, message, imageUrl, videoFileId, buttons: { [key]: { text, url } } },
 * with only the fields that have one. Empty object = ready to send.
 */
export function messageErrors(form) {
  const errs = {};
  const title = form.title.trim();
  const message = form.message.trim();
  const { imageUrl, videoFileId } = mediaOf(form);
  const max = messageMax(form);

  if (!title) errs.title = 'Write a title.';
  else if (title.length > LIMITS.title) errs.title = `Keep it to ${LIMITS.title} characters.`;

  if (!message) errs.message = 'Write the message.';
  else if (message.length > max)
    errs.message = form.media !== 'none'
      ? `With an image or video, Telegram allows ${max} characters. Remove ${message.length - max}, or the ${form.media}.`
      : `Remove ${message.length - max} characters; the limit is ${max}.`;

  if (form.media === 'image' && !isHttpsUrl(imageUrl)) errs.imageUrl = 'Use a full link that starts with https://';
  if (form.media === 'video' && !FILE_ID.test(videoFileId))
    errs.videoFileId = videoFileId ? 'This is not a video ID. Copy the line the bot sent you.' : 'Paste the video ID the bot sent you.';

  const buttons = {};
  for (const b of form.buttons) {
    const row = {};
    const text = b.text.trim();
    if (!text) row.text = 'Write the button text.';
    else if (text.length > LIMITS.buttonText) row.text = `Keep it to ${LIMITS.buttonText} characters.`;
    if (!isHttpsUrl(b.url.trim())) row.url = 'Use a full link that starts with https://';
    if (row.text || row.url) buttons[b.key] = row;
  }
  if (Object.keys(buttons).length) errs.buttons = buttons;

  return errs;
}

/** The form as the API takes it: trimmed, optional fields only when set. */
export function toContent(form) {
  const { imageUrl, videoFileId } = mediaOf(form);
  return {
    title: form.title.trim(),
    message: form.message.trim(),
    ...(imageUrl && { imageUrl }),
    ...(videoFileId && { videoFileId }),
    ...(form.buttons.length > 0 && { buttons: form.buttons.map((b) => ({ text: b.text.trim(), url: b.url.trim() })) })
  };
}

// ---------------------------------------------------------------- results

/** Telegram's answer in plain words when it is about the video ID. */
export const telegramErrorText = (text) =>
  /wrong (remote )?file (id|identifier)/i.test(text ?? '')
    ? 'Telegram doesn’t know this video ID. Send the video to this bot and use the ID it answers with; an ID from another bot doesn’t work.'
    : text;

/** What to tell the admin when sending to one player failed. */
export function sendErrorText(error) {
  if (!error) return null;
  const limited = error.details?.find((d) => d?.reason === 'TELEGRAM_RATE_LIMITED');
  if (limited) return `Telegram is limiting messages right now. Try again in ${limited.retryAfterSeconds} seconds.`;
  // No answer is not the same as "not sent".
  if (error.code === 'TIMEOUT' || error.code === 'NETWORK_ERROR')
    return `${error.message} The message may still have been delivered: check the player’s activity before sending it again.`;
  return errorText(error);
}

/** What to tell the admin when a broadcast could not be started. */
export function startErrorText(error) {
  if (!error) return null;
  if (reasonOf(error) === 'IDEMPOTENCY_KEY_REUSED')
    return 'An earlier try from this window already started a broadcast. Close it and check the list before sending again.';
  if (error.code === 'TIMEOUT' || error.code === 'NETWORK_ERROR')
    return `${error.message} It is safe to press send again: it will not go out twice.`;
  return errorText(error);
}

const errorText = (error) =>
  error.code === 'VALIDATION_ERROR' && error.details.length > 0 ? error.details.map((d) => d.message).join(' ') : telegramErrorText(error.message);

/** Progress of a broadcast. Players banned while it runs make `done` end below `recipients`. */
export function progressOf(b) {
  const done = b.sent + b.blocked + b.failed;
  const percent = b.status === 'completed' ? 100 : Math.min(99, Math.floor((done / Math.max(1, b.recipients)) * 100));
  return { done, percent, left: Math.max(0, b.recipients - done) };
}

/** "about 17 minutes" for sending to `count` players. */
export function sendingTime(count) {
  const seconds = Math.ceil(count / LIMITS.perSecond);
  if (seconds < 60) return 'less than a minute';
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) return `about ${minutes} minute${minutes === 1 ? '' : 's'}`;
  const hours = (minutes / 60).toFixed(1).replace(/\.0$/, '');
  return `about ${hours} hour${hours === '1' ? '' : 's'}`;
}

const number = new Intl.NumberFormat('en-IN');
export const formatCount = (n) => number.format(n ?? 0);
export const playersText = (n) => `${formatCount(n)} player${n === 1 ? '' : 's'}`;
