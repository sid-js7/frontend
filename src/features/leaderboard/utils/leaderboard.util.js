/** Leaderboard helpers. Mirrors the backend's leaderboard model / service rules. */

export const MAX_KILLS_PER_PLAYER = 96; // leaderboard.model.js → players.kills.max
// leaderboard.schema.js → reason (LEADERBOARD_CONFIG.DISQUALIFY_REASON_MAX_LENGTH)
export const DISQUALIFY_REASON_MIN = 3;
export const DISQUALIFY_REASON_MAX = 300;

/**
 * Leaderboard.result labels. `void`: the match was voided and the team
 * refunded (rank and winnings cleared, kills kept).
 */
export const RESULT_LABEL = {
  pending: 'No result yet',
  won: 'Won',
  lost: 'Lost',
  disqualified: 'Disqualified',
  void: 'Voided – refunded'
};

/**
 * Editable copy of a team's result. `dq` is the disqualified switch;
 * `reason` is only typed (and sent) when disqualifying a team that isn't
 * disqualified yet.
 */
export const draftOf = (team) => ({
  rank: team.rank ? String(team.rank) : '',
  kills: Object.fromEntries((team.players ?? []).map((p) => [p.id, String(p.kills ?? 0)])),
  dq: Boolean(team.isDisqualified),
  reason: ''
});

/** The draft disqualifies a team that isn't disqualified yet (needs a reason). */
export const isDisqualifying = (team, draft) => Boolean(draft?.dq) && !team.isDisqualified;
/** The draft reinstates a disqualified team. */
export const isReinstating = (team, draft) => Boolean(draft) && !draft.dq && Boolean(team.isDisqualified);

const toInt = (v) => (/^\d+$/.test(String(v).trim()) ? Number(v) : NaN);

/** Values the row would save: from the draft when edited, else the saved team. A disqualified team has no rank. */
export function effective(team, draft) {
  const d = draft ?? draftOf(team);
  const rank = toInt(d.rank);
  const kills = (team.players ?? []).map((p) => toInt(d.kills[p.id] ?? p.kills ?? 0));
  return {
    dq: d.dq,
    rank: !d.dq && Number.isInteger(rank) && rank > 0 ? rank : null,
    kills,
    totalKills: kills.reduce((s, k) => s + (Number.isInteger(k) ? k : 0), 0)
  };
}

export function isDirty(team, draft) {
  if (!draft) return false;
  const base = draftOf(team);
  if (draft.dq !== base.dq) return true;
  if (!draft.dq && draft.rank.trim() !== base.rank) return true;
  return Object.keys(base.kills).some((id) => String(draft.kills[id]).trim() !== base.kills[id]);
}

/**
 * Expected winnings in paise for a rank + kill count:
 * the placement prize for that rank plus (per-kill amount × kills), split by
 * cash / bonus. "item" rewards are not paid into wallets.
 */
export function previewWinnings(rewards = [], rank, totalKills) {
  let cash = 0;
  let bonus = 0;
  let kills = 0;
  for (const r of rewards) {
    let amount = 0;
    if (r.basis === 'placement' && rank && r.rank === rank) amount = r.amount;
    if (r.basis === 'kill') {
      amount = r.amount * totalKills;
      kills += amount;
    }
    if (r.rewardType === 'cash') cash += amount;
    else if (r.rewardType === 'bonus') bonus += amount;
  }
  return { cash, bonus, kills, total: cash + bonus };
}

/** Ranked teams first (1, 2, 3…), then unranked by team name, disqualified teams last. */
export function sortTeams(teams) {
  return [...teams].sort((a, b) => {
    if (Boolean(a.isDisqualified) !== Boolean(b.isDisqualified)) return a.isDisqualified ? 1 : -1;
    if (a.rank && b.rank) return a.rank - b.rank;
    if (a.rank) return -1;
    if (b.rank) return 1;
    return (a.teamName || '').localeCompare(b.teamName || '');
  });
}

export const teamLabel = (team) => team.teamName || team.players?.[0]?.name || 'Unnamed team';

/**
 * Problems that would make the server reject this row, or null.
 * `others` are the other teams with their effective ranks.
 */
export function rowError(team, draft, { teamCount, others }) {
  const d = draft ?? draftOf(team);
  const rankText = d.dq ? '' : d.rank.trim();
  if (isDisqualifying(team, d)) {
    const reason = d.reason.trim();
    if (reason.length < DISQUALIFY_REASON_MIN) return 'Give a reason for disqualifying this team (at least 3 characters).';
    if (reason.length > DISQUALIFY_REASON_MAX) return `Keep the reason under ${DISQUALIFY_REASON_MAX} characters.`;
  }
  if (d.dq) {
    // A disqualified team has no rank; only its kills are checked below.
  } else if (rankText) {
    const rank = toInt(rankText);
    if (!Number.isInteger(rank) || rank < 1) return 'Rank must be a whole number from 1.';
    if (rank > teamCount) return `Rank can't be higher than ${teamCount} (teams on the board).`;
    const clash = others.find((o) => o.rank === rank);
    if (clash) return `Rank ${rank} is already ${teamLabel(clash.team)}. Move them to a free rank first.`;
  } else if (team.rank) {
    return 'A saved rank can be changed but not cleared.';
  }
  for (const p of team.players ?? []) {
    const k = toInt(d.kills[p.id] ?? '0');
    if (!Number.isInteger(k) || k < 0) return `Kills for ${p.name} must be a whole number.`;
    if (k > MAX_KILLS_PER_PLAYER) return `Kills for ${p.name} can't exceed ${MAX_KILLS_PER_PLAYER}.`;
  }
  return null;
}

/** Saved winnings of a team, in paise. */
export const payoutOf = (team) => (team.cashWin ?? 0) + (team.bonusWin ?? 0);

/**
 * Teams the server still has to pay before the match can be completed
 * (LeaderboardRepository.existsUnsettledWinner): winnings saved, not paid,
 * not disqualified.
 */
export const unpaidWinnersOf = (teams = []) =>
  teams.filter((t) => !t.isDisqualified && !t.isSettlementGenerated && payoutOf(t) > 0);

/**
 * Body for PUT /app/leaderboard. Disqualifying sends `isDisqualified: true`
 * with the reason and no rank; reinstating sends `isDisqualified: false`
 * (never a reason) and the rank, if one was typed. Kills always go along.
 */
export function toUpdatePayload(team, draft) {
  const e = effective(team, draft);
  const d = draft ?? draftOf(team);
  return {
    id: team._id,
    ...(isDisqualifying(team, d) ? { isDisqualified: true, reason: d.reason.trim() } : {}),
    ...(isReinstating(team, d) ? { isDisqualified: false } : {}),
    ...(e.rank ? { rank: e.rank } : {}),
    players: (team.players ?? []).map((p, i) => ({ id: p.id, kills: e.kills[i] }))
  };
}
