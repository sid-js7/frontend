import { isTeamVsTeam, mapsFor, modesFor, slotsFor, TEAM_SIZE, TITLE_MAX } from '../config/match.config';
import { fromLocalInput, toPaise } from './format';

let keySeq = 0;
const key = () => `r${++keySeq}`;

export const newPlacementReward = (rank = 1) => ({ key: key(), basis: 'placement', rank: String(rank), rewardType: 'cash', amount: '' });
export const newKillReward = () => ({ key: key(), basis: 'kill', rewardType: 'cash', amount: '' });

export function initialMatchForm() {
  return {
    title: '',
    game: 'bgmi',
    mode: 'classic',
    teamFormat: 'squad',
    map: 'erangel',
    entryFee: '',
    maxBonusPercent: '0',
    registrationClose: '',
    matchStart: '',
    rewards: [newPlacementReward(1)]
  };
}

/** Keeps mode / map / format valid after the game or mode changes. */
export function normalizeMatchForm(form) {
  const modes = modesFor(form.game);
  const mode = modes.includes(form.mode) ? form.mode : modes[0];
  const maps = mapsFor(form.game, mode);
  const map = maps.includes(form.map) ? form.map : maps[0];
  const teamFormat = isTeamVsTeam(mode) ? 'squad' : form.teamFormat;
  return { ...form, mode, map, teamFormat };
}

const MONEY = /^\d{1,7}(\.\d{1,2})?$/;
const isMoney = (v) => MONEY.test(String(v).trim());

/** Total players in the lobby (slots are teams). */
export const playersFor = (form) => slotsFor(form) * (TEAM_SIZE[form.teamFormat] ?? 1);

/** Same formula as the backend's match model pre-validate hook, in paise. */
export function prizePoolOf(form) {
  const players = playersFor(form);
  return form.rewards.reduce((sum, r) => {
    if (!isMoney(r.amount)) return sum;
    const amount = toPaise(r.amount);
    return sum + (r.basis === 'kill' ? amount * players : amount);
  }, 0);
}

/** Returns `{ field: message }`; empty object means valid. */
export function validateMatchForm(form, now = Date.now()) {
  const e = {};
  const title = form.title.trim();
  if (!title) e.title = 'Give the match a name players will recognise.';
  else if (title.length > TITLE_MAX) e.title = `Keep it under ${TITLE_MAX} characters.`;

  if (!modesFor(form.game).includes(form.mode)) e.mode = 'Pick a mode this game supports.';
  if (!mapsFor(form.game, form.mode).includes(form.map)) e.map = 'Pick a map for this mode.';

  if (String(form.entryFee).trim() === '') e.entryFee = 'Enter an entry fee (0 for a free match).';
  else if (!isMoney(form.entryFee)) e.entryFee = 'Use a rupee amount like 50 or 49.50.';

  const bonus = Number(form.maxBonusPercent);
  if (String(form.maxBonusPercent).trim() === '' || !Number.isInteger(bonus) || bonus < 0 || bonus > 100)
    e.maxBonusPercent = 'Use a whole number from 0 to 100.';

  const close = fromLocalInput(form.registrationClose);
  const start = fromLocalInput(form.matchStart);
  if (!close) e.registrationClose = 'Set when registration closes.';
  else if (new Date(close).getTime() <= now) e.registrationClose = 'Registration must close in the future.';
  if (!start) e.matchStart = 'Set the match start time.';
  else if (close && new Date(start) <= new Date(close)) e.matchStart = 'The match must start after registration closes.';

  const slots = slotsFor(form);
  const ranks = new Set();
  const rewardErrors = {};
  form.rewards.forEach((r) => {
    const msgs = [];
    if (r.basis === 'placement') {
      const rank = Number(r.rank);
      if (!Number.isInteger(rank) || rank < 1) msgs.push('Rank must be 1 or more.');
      else if (slots && rank > slots) msgs.push(`Only ${slots} teams play — rank can't exceed ${slots}.`);
      else if (ranks.has(rank)) msgs.push(`Rank ${rank} is listed twice.`);
      ranks.add(rank);
    }
    if (!isMoney(r.amount)) msgs.push('Enter an amount in rupees.');
    if (msgs.length) rewardErrors[r.key] = msgs[0];
  });
  if (form.rewards.filter((r) => r.basis === 'kill').length > 1) e.rewards = 'Add only one per-kill reward.';
  if (Object.keys(rewardErrors).length) e.rewardRows = rewardErrors;

  return e;
}

/** Form → POST /app/match body (money converted to paise). */
export function toMatchPayload(form) {
  return {
    title: form.title.trim(),
    game: form.game,
    mode: form.mode,
    teamFormat: form.teamFormat,
    map: form.map,
    entryFee: toPaise(form.entryFee),
    // Free matches have no fee to split, so bonus use is meaningless there.
    maxBonusPercent: toPaise(form.entryFee) > 0 ? Number(form.maxBonusPercent) : 0,
    registrationClose: fromLocalInput(form.registrationClose),
    matchStart: fromLocalInput(form.matchStart),
    // Placement prizes first, per-kill last: the backend's winnings calculation
    // (leaderboard.model rewardCalculation) overwrites kill cash if a placement
    // entry comes after the kill entry.
    reward: [...form.rewards]
      .sort((a, b) => Number(a.basis === 'kill') - Number(b.basis === 'kill'))
      .map((r) =>
      r.basis === 'placement'
        ? { basis: 'placement', rank: Number(r.rank), rewardType: r.rewardType, amount: toPaise(r.amount) }
        : { basis: 'kill', rewardType: r.rewardType, amount: toPaise(r.amount) }
    )
  };
}
