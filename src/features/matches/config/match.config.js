/**
 * Match rules mirrored from the backend (constants.config.js → MATCH_CONFIG,
 * MATCH_SLOT_CONFIG and match.schema.js). The backend stays the authority;
 * these only shape the form so admins can't build an invalid combination.
 */

export const GAMES = [
  { value: 'bgmi', label: 'BGMI' },
  { value: 'free_fire', label: 'Free Fire' }
];

export const MODE_LABEL = { classic: 'Classic', arena: 'Arena (TDM)', clash_squad: 'Clash Squad' };
export const FORMAT_LABEL = { solo: 'Solo', duo: 'Duo', squad: 'Squad' };
export const TEAM_SIZE = { solo: 1, duo: 2, squad: 4 };

export const MAP_LABEL = {
  erangel: 'Erangel',
  miramar: 'Miramar',
  sanhok: 'Sanhok',
  vikendi: 'Vikendi',
  livik: 'Livik',
  nusa: 'Nusa',
  tdm: 'TDM Warehouse',
  bermuda: 'Bermuda',
  bermuda_remastered: 'Bermuda Remastered',
  purgatory: 'Purgatory',
  kalahari: 'Kalahari',
  alpine: 'Alpine',
  nexterra: 'NeXTerra',
  solara: 'Solara'
};

const BGMI_CLASSIC_MAPS = ['erangel', 'miramar', 'sanhok', 'vikendi', 'livik', 'nusa'];
const FREE_FIRE_MAPS = ['bermuda', 'bermuda_remastered', 'purgatory', 'kalahari', 'alpine', 'nexterra', 'solara'];

/** game → mode → allowed maps */
const RULES = {
  bgmi: { classic: BGMI_CLASSIC_MAPS, arena: ['tdm'] },
  free_fire: { classic: FREE_FIRE_MAPS, clash_squad: FREE_FIRE_MAPS }
};

/** Team slots per map and format (classic mode). */
const SLOTS = {
  erangel: { solo: 100, duo: 50, squad: 25 },
  miramar: { solo: 100, duo: 50, squad: 25 },
  sanhok: { solo: 100, duo: 50, squad: 25 },
  vikendi: { solo: 100, duo: 50, squad: 25 },
  livik: { solo: 50, duo: 25, squad: 12 },
  nusa: { solo: 32, duo: 16, squad: 8 },
  bermuda: { solo: 50, duo: 25, squad: 12 },
  bermuda_remastered: { solo: 50, duo: 25, squad: 12 },
  purgatory: { solo: 50, duo: 25, squad: 12 },
  kalahari: { solo: 50, duo: 25, squad: 12 },
  alpine: { solo: 50, duo: 25, squad: 12 },
  nexterra: { solo: 50, duo: 25, squad: 12 },
  solara: { solo: 50, duo: 25, squad: 12 }
};

export const modesFor = (game) => Object.keys(RULES[game] ?? {});
export const mapsFor = (game, mode) => RULES[game]?.[mode] ?? [];

/** Arena and Clash Squad are always two squads facing off. */
export const isTeamVsTeam = (mode) => mode === 'arena' || mode === 'clash_squad';

export function slotsFor({ mode, map, teamFormat }) {
  if (isTeamVsTeam(mode)) return 2;
  return SLOTS[map]?.[teamFormat] ?? 0;
}

export const REWARD_TYPES = [
  { value: 'cash', label: 'Cash' },
  { value: 'bonus', label: 'Bonus' },
  { value: 'item', label: 'Item' }
];

/**
 * Status display + what an admin can do next (backend lifecycle:
 * open → live → processing → completed, or open → cancelled).
 */
export const STATUS = {
  open: { label: 'Open', tone: 'up' },
  live: { label: 'Live', tone: 'brand' },
  processing: { label: 'Processing', tone: 'warn' },
  completed: { label: 'Completed', tone: 'muted' },
  cancelled: { label: 'Cancelled', tone: 'muted' }
};

export const STATUS_FILTERS = [
  { value: '', label: 'All' },
  { value: 'open', label: 'Open' },
  { value: 'live', label: 'Live' },
  { value: 'processing', label: 'Processing' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' }
];

/** Statuses in which room details exist and can be re-sent. */
export const ROOM_STATUSES = ['live', 'processing', 'completed'];

export const TITLE_MAX = 80;
