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

/** MATCH_CONFIG.REWARD_TYPE: every reward is paid into a player wallet. */
export const REWARD_TYPES = [
  { value: 'cash', label: 'Cash' },
  { value: 'bonus', label: 'Bonus' }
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
 * or open → cancelled with every entry fee refunded, or live / processing →
 * cancelled ("voided") until the first team is paid).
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
/** Cancelling before the start refunds every team; the reason is optional. */
export const CANCELLABLE_STATUSES = ['open'];
/**
 * A started match is voided through the same cancel endpoint until any team
 * is paid, and a reason is required. From live (no leaderboard yet) every
 * team is refunded; from processing, teams disqualified on the leaderboard
 * forfeit their fee to the platform and every other team is refunded (its
 * leaderboard result becomes void).
 */
export const VOIDABLE_STATUSES = ['live', 'processing'];

/** Match.cancelledFrom: the status a cancelled match was in. */
export const CANCELLED_FROM = {
  open: { label: 'Cancelled before start', short: 'before it started' },
  live: { label: 'Voided while live', short: 'while live (voided)' },
  processing: { label: 'Voided after play', short: 'after play (voided)' }
};

/** Older cancelled matches have no cancelledFrom: infer open / live from startedAt. */
export const cancelledFromOf = (m) => (m?.status !== 'cancelled' ? null : (m.cancelledFrom ?? (m.startedAt ? 'live' : 'open')));
export const isVoided = (m) => ['live', 'processing'].includes(cancelledFromOf(m));
/**
 * One team can be cancelled (and refunded) before room details are shared,
 * or when it was left active in an already-cancelled match
 * (MatchService #REGISTRATION_CANCELLABLE_STATUSES).
 */
export const TEAM_CANCELLABLE_STATUSES = ['open', 'cancelled'];
/** Only matches nobody ever registered for (MatchService #DELETABLE_STATUSES). */
export const DELETABLE_STATUSES = ['open', 'cancelled'];

export const MODE_FILTERS = [
  { value: '', label: 'All modes' },
  { value: 'classic', label: 'Classic' },
  { value: 'arena', label: 'Arena (TDM)' },
  { value: 'clash_squad', label: 'Clash Squad' }
];

/**
 * Registration statuses (MATCH_REGISTRATION_STATUS): active teams are `paid`,
 * cancelled ones `refund`, and teams disqualified on the leaderboard become
 * `forfeited` when the match is completed or voided (no refund).
 */
export const REGISTRATION_FILTERS = [
  { value: '', label: 'All' },
  { value: 'paid', label: 'Active' },
  { value: 'refund', label: 'Cancelled' },
  { value: 'forfeited', label: 'Forfeited' }
];

/** The happy path, in order (cancelled is shown apart). */
export const LIFECYCLE = [
  { status: 'open', label: 'Open', at: 'createdAt' },
  { status: 'live', label: 'Live', at: 'startedAt' },
  { status: 'processing', label: 'Results', at: 'processingAt' },
  { status: 'completed', label: 'Completed', at: 'completedAt' },
  { status: 'settled', label: 'Escrow cleared', at: 'balanceTransfer.transferredAt' }
];

/** What a completed match still holds in escrow, in paise. */
export const escrowHeld = (m) => Math.max(0, m?.wallet?.balance ?? 0);

/**
 * A completed match whose leftover balance has not been moved out of escrow
 * yet (MatchService.transferBalance): paid match → revenue, free → expense.
 */
export const needsTransfer = (m) => m?.status === 'completed' && !m.balanceTransfer && escrowHeld(m) > 0;

/** Where the leftover goes when transferred. */
export const transferTarget = (m) =>
  m?.entryFee > 0
    ? { walletType: 'platform_revenue', label: 'Platform revenue' }
    : { walletType: 'platform_expense', label: 'Platform expense (unused prize funding)' };

// MATCH_CONFIG / match.schema limits.
export const TITLE_MAX = 120;
export const ROOM_DETAIL_MAX = 50;
export const CANCEL_REASON_MAX = 300;
export const MAX_REWARDS = 100;
export const MAX_PAISE = 100_000_000; // ₹10,00,000 per amount (match.schema paiseSchema)
export const MAX_RESEND = 100; // resendRoomDetailsSchema: per list
export const TELEGRAM_ID_MAX = 40;

/**
 * Uploaded images (IMAGE_UPLOAD_CONFIG): JPEG, PNG or WebP up to 5 MB, sent
 * in the "image" form field. The backend re-encodes them to JPEG.
 */
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
/** The banner can change until the match is played; the standings screenshot only while processing. */
export const IMAGE_EDITABLE_STATUSES = ['open', 'live'];
export const LEADERBOARD_IMAGE_STATUSES = ['processing'];

/** Why a picked file can't be uploaded, or null. */
export function imageFileError(file) {
  if (!file) return 'Pick an image.';
  if (!IMAGE_TYPES.includes(file.type)) return 'Use a JPEG, PNG or WebP image.';
  if (file.size > IMAGE_MAX_BYTES) return 'The image must be 5 MB or smaller.';
  return null;
}

/**
 * The one thing an admin should do next with a match, for list badges and
 * the detail page hint. `tone`: 'brand' (act now), 'warn' (blocked), 'muted'.
 */
export function nextStep(m, now) {
  if (!m) return null;
  const startsIn = new Date(m.matchStart).getTime() - now;
  switch (m.status) {
    case 'open':
      if (m.filledSlots >= m.requiredSlot) return { label: 'Ready to start', tone: 'brand', text: 'Enough teams have joined. Start it with the room ID and password.' };
      if (Number.isFinite(startsIn) && startsIn < 0) return { label: 'Short of teams', tone: 'warn', text: `Start time has passed with ${m.filledSlots} of ${m.requiredSlot} teams needed. Wait, or cancel and refund.` };
      return { label: `${m.requiredSlot - m.filledSlots} more to start`, tone: 'muted', text: 'Registration is open in the bot. You can start once enough teams have joined.' };
    case 'live':
      return { label: 'Being played', tone: 'muted', text: 'When the game ends, move it to processing to enter results.' };
    case 'processing':
      if (!m.leaderboardImage?.url) return { label: 'Needs leaderboard image', tone: 'warn', text: 'Upload the final standings screenshot, enter results, pay winners, then complete.' };
      return { label: 'Enter results', tone: 'brand', text: 'Save every team’s result, pay the winners, then complete the match.' };
    case 'completed':
      if (needsTransfer(m)) return { label: 'Balance to transfer', tone: 'brand', text: `${'₹'}${(escrowHeld(m) / 100).toLocaleString('en-IN')} is still in escrow. Transfer it out to close the books.` };
      return { label: 'Done', tone: 'muted', text: 'Results are final and escrow is cleared.' };
    case 'cancelled':
      if (cancelledFromOf(m) === 'processing')
        return {
          label: CANCELLED_FROM.processing.label,
          tone: 'muted',
          text: 'Disqualified teams forfeited their entry fee; every other team was refunded and its result marked void. No results are published.'
        };
      if (isVoided(m)) return { label: CANCELLED_FROM.live.label, tone: 'muted', text: 'Every team was refunded. No results are published.' };
      return { label: 'Cancelled', tone: 'muted', text: 'Every active team was refunded.' };
    default:
      return null;
  }
}

/** Only http(s) image URLs are rendered. */
export function safeImageUrl(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null;
  } catch {
    return null;
  }
}
