import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  DownloadCloud,
  ExternalLink,
  Info,
  ListOrdered,
  Loader2,
  Save,
  X
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useBlocker, useParams } from 'react-router-dom';

import Modal from '@/features/admin/components/Modal';
import Panel from '@/features/admin/components/Panel';
import { EmptyState, ErrorState, LoadingState } from '@/features/admin/components/States';
import { isObjectId, useGetMatchQuery } from '@/features/matches/api/matchesApi';
import StatusBadge from '@/features/matches/components/StatusBadge';
import { formatINR, matchSummary } from '@/features/matches/utils/format';
import Button from '@/shared/components/ui/Button';
import { SITE } from '@/shared/config/site.config';

import { useGenerateLeaderboardMutation, useGetLeaderboardQuery, useUpdateLeaderboardTeamMutation } from '../api/leaderboardApi';
import TeamRow from '../components/TeamRow';
import { draftOf, effective, isDirty, previewWinnings, rowError, sortTeams, toUpdatePayload } from '../utils/leaderboard.util';

const STAGE = {
  open: { tone: 'info', text: 'The leaderboard opens once the match goes live. Start the match from its page first.' },
  live: {
    tone: 'info',
    text: 'Import the registered teams now. Ranks and kills can be entered after you mark the match as processing.'
  },
  processing: { tone: 'info', text: 'Enter each team’s final rank and kills, then save. Winnings are calculated from the match prizes.' },
  completed: { tone: 'done', text: 'This match is completed. The leaderboard is read-only.' },
  cancelled: { tone: 'warn', text: 'This match was cancelled. There is no leaderboard to enter.' }
};

export default function LeaderboardPage() {
  const { matchId } = useParams();
  const valid = isObjectId(matchId);
  const matchQ = useGetMatchQuery(matchId, { skip: !valid });
  const match = matchQ.data;
  const boardQ = useGetLeaderboardQuery(matchId, { skip: !valid || !match || match.status === 'open' });
  const [generate, genState] = useGenerateLeaderboardMutation();
  const [updateTeam] = useUpdateLeaderboardTeamMutation();

  const [drafts, setDrafts] = useState({});
  const [serverErrors, setServerErrors] = useState({});
  const [saving, setSaving] = useState(null); // team id | 'all' | null
  const [flash, setFlash] = useState(null);

  useEffect(() => {
    document.title = `Leaderboard${match?.title ? ` · ${match.title}` : ''} — ${SITE.name} Admin`;
  }, [match?.title]);

  const editable = match?.status === 'processing';
  // Order by the *saved* rank so rows don't jump while typing.
  const teams = useMemo(() => sortTeams(boardQ.data ?? []), [boardQ.data]);

  const rows = useMemo(() => {
    const effs = teams.map((t) => ({ team: t, draft: drafts[t._id] ?? draftOf(t) }));
    const withEff = effs.map((r) => ({ ...r, eff: effective(r.team, r.draft) }));
    return withEff.map((r) => {
      const others = withEff.filter((o) => o.team._id !== r.team._id).map((o) => ({ team: o.team, rank: o.eff.rank }));
      const dirty = isDirty(r.team, drafts[r.team._id]);
      return {
        ...r,
        dirty,
        // Edited rows show a preview; saved rows show what the server stored.
        winnings: dirty
          ? previewWinnings(match?.reward, r.eff.rank, r.eff.totalKills)
          : {
              cash: r.team.cashWin ?? 0,
              bonus: r.team.bonusWin ?? 0,
              total: (r.team.cashWin ?? 0) + (r.team.bonusWin ?? 0)
            },
        error: serverErrors[r.team._id] ?? (dirty ? rowError(r.team, r.draft, { teamCount: teams.length, others }) : null)
      };
    });
  }, [teams, drafts, serverErrors, match?.reward]);

  const dirtyRows = rows.filter((r) => r.dirty);
  const totals = rows.reduce(
    (a, r) => ({
      kills: a.kills + r.eff.totalKills,
      players: a.players + (r.team.players?.length ?? 0),
      payout: a.payout + r.winnings.total,
      ranked: a.ranked + (r.eff.rank ? 1 : 0)
    }),
    { kills: 0, players: 0, payout: 0, ranked: 0 }
  );
  const budget = match?.wallet?.balance ?? 0;
  const overBudget = totals.payout > budget;
  const tooManyKills = match?.mode === 'classic' && totals.kills > totals.players;

  // Don't lose typed results by navigating away.
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirtyRows.length > 0 && currentLocation.pathname !== nextLocation.pathname);
  useEffect(() => {
    if (!dirtyRows.length) return undefined;
    const warn = (e) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirtyRows.length]);

  const setDraft = (id, draft) => {
    setDrafts((d) => ({ ...d, [id]: draft }));
    setServerErrors((e) => (e[id] ? { ...e, [id]: undefined } : e));
  };
  const resetDraft = (id) => {
    setDrafts(({ [id]: _drop, ...rest }) => rest);
    setServerErrors(({ [id]: _drop, ...rest }) => rest);
  };

  /** Saves one row; returns true on success. */
  const saveRow = async (row) => {
    try {
      await updateTeam({ matchId, ...toUpdatePayload(row.team, row.draft) }).unwrap();
      resetDraft(row.team._id);
      return true;
    } catch (err) {
      setServerErrors((e) => ({ ...e, [row.team._id]: err?.message ?? 'Could not save this team.' }));
      return false;
    }
  };

  const onSaveOne = async (row) => {
    setSaving(row.team._id);
    if (await saveRow(row)) setFlash(`Saved ${row.team.teamName || 'team'}.`);
    setSaving(null);
  };

  // One request per team (that's the API). Stops at the first failure so
  // later rows aren't saved against a wrong state.
  const onSaveAll = async () => {
    setSaving('all');
    let saved = 0;
    for (const row of dirtyRows) {
      if (row.error) break;
      if (!(await saveRow(row))) break;
      saved += 1;
    }
    setSaving(null);
    setFlash(saved ? `Saved ${saved} team${saved === 1 ? '' : 's'}.` : null);
  };

  const onGenerate = async () => {
    try {
      const res = await generate(matchId).unwrap();
      setFlash(
        `Imported ${res?.count ?? 0} team${res?.count === 1 ? '' : 's'}${res?.skipped ? ` (${res.skipped} already on the board)` : ''}.`
      );
    } catch {
      /* shown below */
    }
  };

  if (!valid || matchQ.error?.status === 404 || matchQ.error?.status === 400) {
    return (
      <div className="hud border border-line bg-surface">
        <EmptyState
          title="Match not found"
          text="Pick a match from the leaderboard list."
          action={
            <Button to="/admin/leaderboard" size="sm" variant="outline">
              <ArrowLeft size={16} /> Leaderboards
            </Button>
          }
        />
      </div>
    );
  }
  if (matchQ.isLoading) return <LoadingState label="Loading match" />;
  if (matchQ.error || !match) return <ErrorState error={matchQ.error} onRetry={matchQ.refetch} className="hud border border-line bg-surface" />;

  const stage = STAGE[match.status] ?? STAGE.open;
  const canImport = match.status === 'live';
  const showBoard = match.status !== 'open' && match.status !== 'cancelled';

  return (
    <div className="space-y-5 pb-20">
      <Link to="/admin/leaderboard" className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-brand">
        <ArrowLeft size={15} /> Leaderboards
      </Link>

      {flash && (
        <div role="status" className="flex items-start gap-3 border border-up/40 bg-up/10 px-4 py-3 text-sm">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-up" />
          <p className="min-w-0 flex-1">{flash}</p>
          <button type="button" onClick={() => setFlash(null)} aria-label="Dismiss" className="shrink-0 text-muted hover:text-fg">
            <X size={16} />
          </button>
        </div>
      )}

      <section className="hud border border-line bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={match.status} />
              <span className="font-mono text-xs break-all text-muted">{match.matchId}</span>
            </div>
            <h1 className="mt-2 text-4xl leading-[0.9] break-words sm:text-5xl">{match.title}</h1>
            <p className="mt-2 text-sm text-muted">{matchSummary(match)}</p>
          </div>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            {canImport && (
              <Button onClick={onGenerate} disabled={genState.isLoading}>
                {genState.isLoading ? <Loader2 size={18} className="animate-spin" /> : <DownloadCloud size={18} />}
                {teams.length ? 'Import missing teams' : 'Import teams'}
              </Button>
            )}
            <Button to={`/admin/matches/${match._id}`} variant="outline">
              <ExternalLink size={16} /> Match page
            </Button>
          </div>
        </div>

        <p
          className={`mt-5 flex items-start gap-2 border-l-2 px-3 py-2 text-sm ${
            stage.tone === 'warn' ? 'border-warn bg-warn/10' : stage.tone === 'done' ? 'border-up bg-up/10' : 'border-brand bg-brand/5'
          }`}
        >
          <Info size={16} className="mt-0.5 shrink-0 text-muted" />
          <span className="text-fg/85">{stage.text}</span>
        </p>

        {genState.error && (
          <p role="alert" className="mt-3 flex items-start gap-2 text-sm text-brand">
            <AlertTriangle size={16} className="mt-0.5 shrink-0" /> {genState.error.message}
          </p>
        )}

        {showBoard && teams.length > 0 && (
          <dl className="mt-5 grid grid-cols-2 gap-px border border-line bg-line lg:grid-cols-4">
            <Tile label="Teams on board">
              {teams.length}
              <span className="text-sm text-muted"> / {match.filledSlots}</span>
            </Tile>
            <Tile label="Ranked">
              {totals.ranked}
              <span className="text-sm text-muted"> / {teams.length}</span>
            </Tile>
            <Tile label="Kills" warn={tooManyKills}>
              {totals.kills}
              <span className="text-sm text-muted"> / {totals.players} players</span>
            </Tile>
            <Tile label="Payout vs escrow" warn={overBudget}>
              <span className={overBudget ? 'text-brand' : 'text-gold'}>{formatINR(totals.payout)}</span>
              <span className="text-sm text-muted"> / {formatINR(budget)}</span>
              <span className="mt-1.5 block h-1.5 bg-surface-2">
                <span
                  className={`block h-full ${overBudget ? 'bg-brand' : 'bg-gold'}`}
                  style={{ width: `${budget ? Math.min(100, (totals.payout / budget) * 100) : totals.payout ? 100 : 0}%` }}
                />
              </span>
            </Tile>
          </dl>
        )}
        {editable &&
          [
            overBudget && 'Winnings add up to more than the match escrow holds — the server will refuse the save that crosses it.',
            tooManyKills && 'More kills than players in the lobby — the server will refuse that save.'
          ]
            .filter(Boolean)
            .map((msg) => (
              <p key={msg} role="alert" className="mt-3 flex items-start gap-2 text-sm text-brand">
                <AlertTriangle size={16} className="mt-0.5 shrink-0" /> {msg}
              </p>
            ))}
      </section>

      {showBoard && (
        <Panel title="Standings" icon={ListOrdered} bodyClassName="">
          {boardQ.isLoading ? (
            <LoadingState label="Loading leaderboard" />
          ) : boardQ.error ? (
            <ErrorState error={boardQ.error} onRetry={boardQ.refetch} />
          ) : teams.length === 0 ? (
            <EmptyState
              icon={ListOrdered}
              title="No teams on the board"
              text={
                canImport
                  ? 'Import the registered teams to start the leaderboard.'
                  : 'Teams can only be imported while the match is live.'
              }
            />
          ) : (
            <ul className="divide-y divide-line">
              {rows.map((r) => (
                <TeamRow
                  key={r.team._id}
                  team={r.team}
                  draft={r.draft}
                  eff={r.eff}
                  winnings={r.winnings}
                  editable={editable}
                  dirty={r.dirty}
                  error={r.error}
                  saving={saving === r.team._id || saving === 'all'}
                  onChange={(d) => setDraft(r.team._id, d)}
                  onReset={() => resetDraft(r.team._id)}
                  onSave={() => onSaveOne(r)}
                />
              ))}
            </ul>
          )}
        </Panel>
      )}

      {/* Sticky save bar while there are unsaved rows. */}
      {editable && dirtyRows.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur lg:left-64">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <p className="text-sm">
              <span className="font-semibold">{dirtyRows.length}</span> unsaved team{dirtyRows.length === 1 ? '' : 's'}
            </p>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={() => (setDrafts({}), setServerErrors({}))} disabled={Boolean(saving)}>
                Discard
              </Button>
              <Button size="sm" onClick={onSaveAll} disabled={Boolean(saving) || dirtyRows.some((r) => r.error)}>
                {saving === 'all' ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} Save all
              </Button>
            </div>
          </div>
        </div>
      )}

      {blocker.state === 'blocked' && (
        <Modal
          open
          onClose={() => blocker.reset()}
          title="Unsaved results"
          icon={AlertTriangle}
          footer={
            <>
              <Button variant="ghost" onClick={() => blocker.reset()}>
                Keep editing
              </Button>
              <Button onClick={() => blocker.proceed()}>Discard and leave</Button>
            </>
          }
        >
          <p className="text-sm text-muted">
            {dirtyRows.length} team{dirtyRows.length === 1 ? ' has' : 's have'} changes that aren&apos;t saved yet.
          </p>
        </Modal>
      )}
    </div>
  );
}

function Tile({ label, warn = false, children }) {
  return (
    <div className="min-w-0 bg-surface px-4 py-3">
      <dt className={`text-[11px] font-medium tracking-wide uppercase ${warn ? 'text-brand' : 'text-muted'}`}>{label}</dt>
      <dd className="mt-0.5 font-display text-2xl leading-none font-bold tabular-nums">{children}</dd>
    </div>
  );
}
