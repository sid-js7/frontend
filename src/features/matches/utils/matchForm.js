import { MAX_PAISE, MAX_REWARDS, mapsFor, modesFor, slotsFor, TEAM_SIZE, TITLE_MAX } from '../config/match.config';
import { formatINR, fromLocalInput, fromPaise, toLocalInput, toPaise } from './format';

let keySeq = 0;
const key = () => `r${++keySeq}`;

export const newPlacementReward = (rank = 1, rewardType = 'cash') => ({
  key: key(),
  basis: 'placement',
  rank: String(rank),
  rewardType,
  amount: ''
});
export const newKillReward = (rewardType = 'cash') => ({ key: key(), basis: 'kill', rewardType, amount: '' });

export function initialMatchForm() {
  const form = {
    title: '',
    game: 'bgmi',
    mode: 'classic',
    teamFormat: 'squad',
    map: 'erangel',
    perspective: 'tpp',
    entryFee: '',
    maxBonusPercent: '0',
    requiredSlot: '',
    registrationClose: '',
    matchStart: '',
    rewards: [newPlacementReward(1)]
  };
  return { ...form, requiredSlot: String(slotsFor(form)) };
}

/** A saved match → editable form values (money back to rupees, dates to local time). */
export function formFromMatch(m) {
  return {
    title: m.title ?? '',
    game: m.game,
    mode: m.mode,
    teamFormat: m.teamFormat,
    map: m.map,
    perspective: m.perspective ?? 'tpp',
    entryFee: fromPaise(m.entryFee ?? 0),
    maxBonusPercent: String(m.maxBonusPercent ?? 0),
    requiredSlot: String(m.requiredSlot ?? ''),
    registrationClose: toLocalInput(m.registrationClose),
    matchStart: toLocalInput(m.matchStart),
    rewards: (m.reward ?? []).map((r) =>
      r.basis === 'kill'
        ? { ...newKillReward(r.rewardType), amount: fromPaise(r.amount) }
        : { ...newPlacementReward(r.rank, r.rewardType), amount: fromPaise(r.amount) }
    )
  };
}

/**
 * Keeps mode / map valid after the game or mode changes, and keeps the
 * required slots in step with the lobby size: when it was "every slot" it
 * follows the new size, and it never exceeds it.
 */
export function normalizeMatchForm(prev, next) {
  const modes = modesFor(next.game);
  const mode = modes.includes(next.mode) ? next.mode : modes[0];
  const maps = mapsFor(next.game, mode);
  const map = maps.includes(next.map) ? next.map : maps[0];
  const form = { ...next, mode, map };

  const before = slotsFor(prev);
  const after = slotsFor(form);
  if (after !== before) {
    const req = Number(form.requiredSlot);
    if (form.requiredSlot === String(before) || !Number.isInteger(req) || req > after) form.requiredSlot = String(after);
  }
  return form;
}

const MONEY = /^\d{1,7}(\.\d{1,2})?$/;
const isMoney = (v) => MONEY.test(String(v).trim());

/** Total players in the lobby (slots are teams). */
export const playersFor = (form) => slotsFor(form) * (TEAM_SIZE[form.teamFormat] ?? 1);

/** Same formula as the backend (MatchService #resolveSetup), in paise. */
export function prizePoolOf(form) {
  const players = playersFor(form);
  return form.rewards.reduce((sum, r) => {
    if (!isMoney(r.amount)) return sum;
    const amount = toPaise(r.amount);
    return sum + (r.basis === 'kill' ? amount * players : amount);
  }, 0);
}

function moneyError(value, { required = true } = {}) {
  const text = String(value).trim();
  if (!text) return required ? 'Enter an amount in rupees.' : null;
  if (!isMoney(text)) return 'Use a rupee amount like 50 or 49.50.';
  if (toPaise(text) > MAX_PAISE) return `Keep it at or under ₹${(MAX_PAISE / 100).toLocaleString('en-IN')}.`;
  return null;
}

/**
 * Returns `{ field: message }`; an empty object means valid.
 * `checkClose`: whether the close time must be in the future (always on
 * create; on edit only when it changed, like the backend).
 */
/**
 * The backend's prize cover rule (MatchService #resolveSetup): a paid match
 * starts with at least its required teams, so their fees must cover the
 * prize pool. Same wording as the server's error on `requiredSlot`.
 */
export function prizeCoverError(form) {
  const fee = String(form.entryFee).trim();
  const required = Number(form.requiredSlot);
  if (!isMoney(fee) || !Number.isInteger(required) || required < 1) return null;
  const entryFee = toPaise(fee);
  const minimumFees = required * entryFee;
  const pool = prizePoolOf(form);
  if (entryFee <= 0 || minimumFees >= pool) return null;
  return `Required slots × entry fee (${formatINR(minimumFees)}) must cover the prize pool (${formatINR(pool)}). Raise the entry fee or required slots, or lower the rewards.`;
}

/** Payload fields that change the fees or the prize pool (MatchService #PRIZE_COVER_FIELDS). */
export const PRIZE_COVER_FIELDS = ['game', 'mode', 'map', 'teamFormat', 'entryFee', 'requiredSlot', 'reward'];

/**
 * `checkCover`: apply the prize cover rule. The backend checks it on create,
 * and on edit only when a field in PRIZE_COVER_FIELDS changes.
 */
export function validateMatchForm(form, { now = Date.now(), checkClose = true, checkCover = true } = {}) {
  const e = {};
  const title = form.title.trim();
  if (!title) e.title = 'Give the match a name players will recognise.';
  else if (title.length > TITLE_MAX) e.title = `Keep it under ${TITLE_MAX} characters.`;

  if (!modesFor(form.game).includes(form.mode)) e.mode = 'Pick a mode this game supports.';
  if (!mapsFor(form.game, form.mode).includes(form.map)) e.map = 'Pick a map for this mode.';

  const fee = String(form.entryFee).trim();
  if (fee === '') e.entryFee = 'Enter an entry fee (0 for a free match).';
  else if (moneyError(fee)) e.entryFee = moneyError(fee);

  const bonus = Number(form.maxBonusPercent);
  if (String(form.maxBonusPercent).trim() === '' || !Number.isInteger(bonus) || bonus < 0 || bonus > 100)
    e.maxBonusPercent = 'Use a whole number from 0 to 100.';

  const slots = slotsFor(form);
  const required = Number(form.requiredSlot);
  if (!Number.isInteger(required) || required < 1) e.requiredSlot = 'Enter how many teams must join before you can start (1 or more).';
  else if (slots && required > slots) e.requiredSlot = `This lobby has ${slots} slots — required can't be more.`;
  else if (checkCover && prizeCoverError(form)) e.requiredSlot = prizeCoverError(form);

  const close = fromLocalInput(form.registrationClose);
  const start = fromLocalInput(form.matchStart);
  if (!close) e.registrationClose = 'Set when registration closes.';
  else if (checkClose && new Date(close).getTime() <= now) e.registrationClose = 'Registration must close in the future.';
  if (!start) e.matchStart = 'Set the match start time.';
  else if (close && new Date(start) <= new Date(close)) e.matchStart = 'The match must start after registration closes.';

  const placements = new Set();
  const killTypes = new Set();
  const rewardErrors = {};
  form.rewards.forEach((r) => {
    let msg = null;
    if (r.basis === 'placement') {
      const rank = Number(r.rank);
      const id = `${rank}:${r.rewardType}`;
      if (!Number.isInteger(rank) || rank < 1) msg = 'Rank must be 1 or more.';
      else if (slots && rank > slots) msg = `Only ${slots} teams play — rank can't exceed ${slots}.`;
      else if (placements.has(id)) msg = `Rank ${rank} already has a ${r.rewardType} prize.`;
      placements.add(id);
    } else {
      if (killTypes.has(r.rewardType)) msg = `Only one ${r.rewardType} per-kill reward is allowed.`;
      killTypes.add(r.rewardType);
    }
    msg = msg ?? moneyError(r.amount);
    if (msg) rewardErrors[r.key] = msg;
  });
  if (form.rewards.length > MAX_REWARDS) e.rewards = `Keep it to ${MAX_REWARDS} prize lines or fewer.`;
  if (Object.keys(rewardErrors).length) e.rewardRows = rewardErrors;

  return e;
}

/** Rewards in the backend's canonical order: placements by rank, per-kill last. */
function rewardPayload(rewards) {
  return rewards
    .map((r) =>
      r.basis === 'placement'
        ? { basis: 'placement', rank: Number(r.rank), rewardType: r.rewardType, amount: toPaise(r.amount) }
        : { basis: 'kill', rewardType: r.rewardType, amount: toPaise(r.amount) }
    )
    .sort(
      (a, b) =>
        Number(a.basis === 'kill') - Number(b.basis === 'kill') ||
        (a.rank ?? 0) - (b.rank ?? 0) ||
        a.rewardType.localeCompare(b.rewardType)
    );
}

/** Form → POST /app/match body (money in paise; slots and prize pool are the server's). */
export function toMatchPayload(form) {
  const entryFee = toPaise(form.entryFee);
  return {
    title: form.title.trim(),
    game: form.game,
    mode: form.mode,
    teamFormat: form.teamFormat,
    map: form.map,
    perspective: form.perspective,
    entryFee,
    // Free matches have no fee to split, so bonus use is meaningless there.
    maxBonusPercent: entryFee > 0 ? Number(form.maxBonusPercent) : 0,
    requiredSlot: Number(form.requiredSlot),
    registrationClose: fromLocalInput(form.registrationClose),
    matchStart: fromLocalInput(form.matchStart),
    reward: rewardPayload(form.rewards)
  };
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/**
 * PUT /app/match/:id body: only the fields that differ from what was loaded.
 * Sending untouched dates would round them to the minute and make the
 * server re-check them (e.g. "registration must close in the future").
 */
export function toUpdatePayload(form, original) {
  const next = toMatchPayload(form);
  const base = toMatchPayload(original);
  const changes = {};
  for (const k of Object.keys(next)) {
    if (k === 'registrationClose' || k === 'matchStart') {
      if (form[k] !== original[k]) changes[k] = next[k];
    } else if (!same(next[k], base[k])) changes[k] = next[k];
  }
  return changes;
}
