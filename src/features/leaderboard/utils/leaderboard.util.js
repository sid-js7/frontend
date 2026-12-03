/** Leaderboard helpers. Mirrors the backend's leaderboard model / service rules. */

export const MAX_KILLS_PER_PLAYER = 96; // leaderboard.model.js → players.kills.max

export const draftOf = (team) => ({
  rank: team.rank ? String(team.rank) : '',
  kills: Object.fromEntries((team.players ?? []).map((p) => [p.id, String(p.kills ?? 0)]))
});

const toInt = (v) => (/^\d+$/.test(String(v).trim()) ? Number(v) : NaN);

/** Values the row would save: from the draft when edited, else the saved team. */
export function effective(team, draft) {
  const d = draft ?? draftOf(team);
  const rank = toInt(d.rank);
  const kills = (team.players ?? []).map((p) => toInt(d.kills[p.id] ?? p.kills ?? 0));
  return {
    rank: Number.isInteger(rank) && rank > 0 ? rank : null,
    kills,
    totalKills: kills.reduce((s, k) => s + (Number.isInteger(k) ? k : 0), 0)
  };
}

export function isDirty(team, draft) {
  if (!draft) return false;
  const base = draftOf(team);
  if (draft.rank.trim() !== base.rank) return true;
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

/** Ranked teams first (1, 2, 3…), then unranked by team name. */
export function sortTeams(teams) {
  return [...teams].sort((a, b) => {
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
  const rankText = d.rank.trim();
  if (rankText) {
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

/** Body for PUT /app/leaderboard. */
export function toUpdatePayload(team, draft) {
  const e = effective(team, draft);
  return {
    id: team._id,
    ...(e.rank ? { rank: e.rank } : {}),
    players: (team.players ?? []).map((p, i) => ({ id: p.id, kills: e.kills[i] }))
  };
}
