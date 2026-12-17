import {
  AlertTriangle,
  ArrowLeft,
  Banknote,
  CheckCheck,
  ExternalLink,
  Info,
  ListOrdered,
  Loader2,
  Save
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useBlocker, useParams } from 'react-router-dom';

import Flash from '@/features/admin/components/Flash';
import Modal from '@/features/admin/components/Modal';
import Panel from '@/features/admin/components/Panel';
import { EmptyState, ErrorState, LoadingState } from '@/features/admin/components/States';
import { isObjectId, useGetMatchQuery } from '@/features/matches/api/matchesApi';
import { CompleteDialog } from '@/features/matches/components/MatchDialogs';
import { LeaderboardImageCard } from '@/features/matches/components/MatchImages';
import StatusBadge from '@/features/matches/components/StatusBadge';
import { cancelledFromOf } from '@/features/matches/config/match.config';
import { formatINR, matchSummary } from '@/features/matches/utils/format';
import Button from '@/shared/components/ui/Button';
import { SITE } from '@/shared/config/site.config';

import { useGetLeaderboardQuery, useUpdateLeaderboardTeamMutation } from '../api/leaderboardApi';
import PayDialog from '../components/PayDialog';
import TeamRow from '../components/TeamRow';
import {
  draftOf,
  effective,
  isDirty,
  isDisqualifying,
  isReinstating,
  payoutOf,
  previewWinnings,
  rowError,
  sortTeams,
  teamLabel,
  toUpdatePayload,
  unpaidWinnersOf
} from '../utils/leaderboard.util';

const STAGE = {
  open: { tone: 'info', text: 'The match hasn’t started yet. Its leaderboard is created when it moves to processing.' },
  live: {
    tone: 'info',
    text: 'The match is being played. When it ends, mark it as processing on the match page — every registered team is put on this leaderboard in the same step.'
  },
  processing: {
    tone: 'info',
    text: 'Upload the final standings screenshot, enter each team’s rank and kills and save, then pay the winners (a paid team’s result is locked). Disqualify a cheating team from its row with a reason: it gets no rank or winnings and no refund. Complete the match once every winner is paid.'
  },
  completed: { tone: 'done', text: 'This match is completed. Every winner was paid and the leaderboard is read-only.' },
  cancelled: { tone: 'warn', text: 'This match was cancelled before results were entered and every team was refunded. There is no leaderboard.' },
  voided: {
    tone: 'warn',
    text: 'This match was voided after play. Disqualified teams forfeited their entry fee; every other team was refunded and its result is marked void. Nothing here can change.'
  }
};

export default function LeaderboardPage() {
  const { matchId } = useParams();
  const valid = isObjectId(matchId);
  const matchQ = useGetMatchQuery(matchId, { skip: !valid });
  const match = matchQ.data;
  // The board exists only from processing on (the backend builds it then);
  // a match voided from processing keeps it, with refunded teams marked void.
  const voidedBoard = cancelledFromOf(match) === 'processing';
  const hasBoard = match?.status === 'processing' || match?.status === 'completed' || voidedBoard;
  const boardQ = useGetLeaderboardQuery(matchId, { skip: !valid || !hasBoard });
  const [updateTeam] = useUpdateLeaderboardTeamMutation();

  const [drafts, setDrafts] = useState({});
  const [serverErrors, setServerErrors] = useState({});
  const [saving, setSaving] = useState(null); // team id | 'all' | null
  const [flash, setFlash] = useState(null); // { text, tone }
  const [dialog, setDialog] = useState(null); // { type: 'pay', teams } | { type: 'complete' }
  const ok = (text) => setFlash(text ? { text, tone: 'ok' } : null);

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
          ? r.eff.dq
            ? { cash: 0, bonus: 0, kills: 0, total: 0 }
            : previewWinnings(match?.reward, r.eff.rank, r.eff.totalKills)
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
  // Paid teams already left the prize pool; only unpaid winnings must still fit in it.
  const totals = rows.reduce(
    (a, r) => {
      const paid = r.team.isSettlementGenerated;
      const counts = !paid && !r.eff.dq;
      return {
        kills: a.kills + r.eff.totalKills,
        players: a.players + (r.team.players?.length ?? 0),
        unpaid: a.unpaid + (counts ? r.winnings.total : 0),
        paid: a.paid + (paid ? payoutOf(r.team) : 0),
        ranked: a.ranked + (r.eff.rank ? 1 : 0),
        dq: a.dq + (r.eff.dq ? 1 : 0)
      };
    },
    { kills: 0, players: 0, unpaid: 0, paid: 0, ranked: 0, dq: 0 }
  );
  const budget = match?.wallet?.balance ?? 0;
  const overBudget = totals.unpaid > budget;
  // Winners ready to pay: saved (not being edited), ranked, with winnings.
  const payable = editable ? sortTeams(unpaidWinnersOf(teams)).filter((t) => t.rank && !drafts[t._id]) : [];
  const unpaidCount = editable ? unpaidWinnersOf(teams).length : 0;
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

  /** What a successful save of this row did, for the flash. */
  const savedText = (row) =>
    isDisqualifying(row.team, row.draft)
      ? `Disqualified ${teamLabel(row.team)}. They get the reason on Telegram when the match is completed.`
      : isReinstating(row.team, row.draft)
        ? `Reinstated ${teamLabel(row.team)}.`
        : `Saved ${teamLabel(row.team)}.`;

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
    const text = savedText(row);
    if (await saveRow(row)) ok(text);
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
    ok(saved ? `Saved ${saved} team${saved === 1 ? '' : 's'}.` : null);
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

  const stage = voidedBoard ? STAGE.voided : (STAGE[match.status] ?? STAGE.open);
  const showBoard = hasBoard;

  return (
    <div className="space-y-5 pb-20">
      <Link to="/admin/leaderboard" className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-brand">
        <ArrowLeft size={15} /> Leaderboards
      </Link>

      <Flash flash={flash} onDismiss={() => setFlash(null)} />

      <section className="hud border border-line bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={match.status} match={match} />
              <span className="font-mono text-xs break-all text-muted">{match.matchId}</span>
            </div>
            <h1 className="mt-2 text-4xl leading-[0.9] break-words sm:text-5xl">{match.title}</h1>
            <p className="mt-2 text-sm text-muted">{matchSummary(match)}</p>
          </div>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            {editable && payable.length > 0 && (
              <Button onClick={() => setDialog({ type: 'pay', teams: payable })} disabled={dirtyRows.length > 0 || Boolean(saving)}>
                <Banknote size={18} /> Pay {payable.length === 1 ? 'winner' : `${payable.length} winners`}
              </Button>
            )}
            {editable && teams.length > 0 && unpaidCount === 0 && (
              <Button onClick={() => setDialog({ type: 'complete' })} disabled={dirtyRows.length > 0 || Boolean(saving)}>
                <CheckCheck size={18} /> Complete match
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

        <LeaderboardImageCard match={match} onFlash={setFlash} className="mt-5" />

        {showBoard && teams.length > 0 && (
          <dl className="mt-5 grid grid-cols-2 gap-px border border-line bg-line lg:grid-cols-4">
            <Tile label="Teams on board">
              {teams.length}
              {!voidedBoard && <span className="text-sm text-muted"> / {match.filledSlots}</span>}
            </Tile>
            <Tile label="Ranked">
              {totals.ranked}
              <span className="text-sm text-muted"> / {teams.length - totals.dq}</span>
              {totals.dq > 0 && <span className="mt-1 block text-xs font-normal text-brand">{totals.dq} disqualified</span>}
            </Tile>
            <Tile label="Kills" warn={tooManyKills}>
              {totals.kills}
              <span className="text-sm text-muted"> / {totals.players} players</span>
            </Tile>
            <Tile label="Unpaid vs prize left" warn={overBudget}>
              <span className={overBudget ? 'text-brand' : 'text-gold'}>{formatINR(totals.unpaid)}</span>
              <span className="text-sm text-muted"> / {formatINR(budget)}</span>
              <span className="mt-1.5 block h-1.5 bg-surface-2">
                <span
                  className={`block h-full ${overBudget ? 'bg-brand' : 'bg-gold'}`}
                  style={{ width: `${budget ? Math.min(100, (totals.unpaid / budget) * 100) : totals.unpaid ? 100 : 0}%` }}
                />
              </span>
              {totals.paid > 0 && <span className="mt-1 block text-xs font-normal text-muted">{formatINR(totals.paid)} already paid</span>}
            </Tile>
          </dl>
        )}
        {editable &&
          [
            overBudget && 'Unpaid winnings add up to more than this match still holds — the server will refuse the save that crosses it.',
            tooManyKills && 'More kills than players in the lobby — the server will refuse that save.',
            unpaidCount > payable.length &&
              dirtyRows.length === 0 &&
              'Some teams have winnings but no rank. Give every winning team a rank — only ranked teams can be paid, and the match can’t be completed until they are.'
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
              text={voidedBoard ? 'Nobody was on the board when this match was voided.' : 'Nobody was registered when this match moved to processing.'}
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
                  onPay={
                    payable.some((t) => t._id === r.team._id) ? () => setDialog({ type: 'pay', teams: [r.team] }) : undefined
                  }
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

      {dialog?.type === 'pay' && (
        <PayDialog
          open
          matchId={match._id}
          teams={dialog.teams}
          onClose={() => setDialog(null)}
          onDone={(next) => {
            setDialog(null);
            setFlash(next);
          }}
        />
      )}
      {dialog?.type === 'complete' && (
        <CompleteDialog
          open
          match={match}
          unpaidWinners={unpaidCount}
          disqualified={teams.filter((t) => t.isDisqualified).length}
          onClose={() => setDialog(null)}
          onDone={(next) => {
            setDialog(null);
            setFlash(next);
          }}
        />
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
      <dt className={`text-[0.6875rem] font-medium tracking-wide uppercase ${warn ? 'text-brand' : 'text-muted'}`}>{label}</dt>
      <dd className="mt-0.5 font-display text-2xl leading-none font-bold tabular-nums">{children}</dd>
    </div>
  );
}
