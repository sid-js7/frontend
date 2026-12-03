/**
 * Match rules mirrored from the backend (constants.config.js → MATCH_CONFIG,
 * MATCH_SLOT_CONFIG, match.schema.js and MatchService #resolveSetup). The
 * backend stays the authority; these only shape the form so admins can't
 * build an invalid combination.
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

/** Arena and Clash Squad are always one team against another (MATCH_CONFIG.HEAD_TO_HEAD_SLOTS). */
export const isTeamVsTeam = (mode) => mode === 'arena' || mode === 'clash_squad';
export const HEAD_TO_HEAD_SLOTS = 2;

export function slotsFor({ mode, map, teamFormat }) {
  if (isTeamVsTeam(mode)) return HEAD_TO_HEAD_SLOTS;
  return SLOTS[map]?.[teamFormat] ?? 0;
}

export const PERSPECTIVES = [
  { value: 'tpp', label: 'TPP' },
  { value: 'fpp', label: 'FPP' }
];

export const REWARD_TYPES = [
  { value: 'cash', label: 'Cash' },
  { value: 'bonus', label: 'Bonus' },
  { value: 'item', label: 'Item' }
];

/**
 * Fields the backend freezes once any team has registered
 * (MatchService #LOCKED_AFTER_REGISTRATION). Title, schedule and required
 * slots stay editable while the match is open.
 */
export const LOCKED_AFTER_REGISTRATION = [
  'game',
  'mode',
  'map',
  'teamFormat',
  'perspective',
  'entryFee',
  'maxBonusPercent',
  'reward'
];

/**
 * Status display (backend lifecycle: open → live → processing → completed,
 * or open / live → cancelled with every entry fee refunded).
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
/** Cancelling refunds every team (MatchService #CANCELLABLE_STATUSES). */
export const CANCELLABLE_STATUSES = ['open', 'live'];
/**
 * One team can be cancelled (and refunded) before room details are shared,
 * or when it was left active in an already-cancelled match
 * (MatchService #REGISTRATION_CANCELLABLE_STATUSES).
 */
export const TEAM_CANCELLABLE_STATUSES = ['open', 'cancelled'];
/** Only matches nobody ever registered for (MatchService #DELETABLE_STATUSES). */
export const DELETABLE_STATUSES = ['open', 'cancelled'];

// MATCH_CONFIG / match.schema limits.
export const TITLE_MAX = 120;
export const ROOM_DETAIL_MAX = 50;
export const CANCEL_REASON_MAX = 300;
export const MAX_REWARDS = 100;
export const MAX_PAISE = 100_000_000; // ₹10,00,000 per amount (match.schema paiseSchema)
