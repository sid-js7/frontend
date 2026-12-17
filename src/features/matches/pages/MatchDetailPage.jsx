import {
  ArrowLeft,
  ArrowRightLeft,
  Ban,
  Check,
  CheckCheck,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Gift,
  History,
  Hourglass,
  Info,
  KeyRound,
  ListOrdered,
  OctagonX,
  Pencil,
  Play,
  Trash2,
  Trophy,
  Vault,
  XCircle
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';

import Flash from '@/features/admin/components/Flash';
import { EmptyState, ErrorState, LoadingState } from '@/features/admin/components/States';
import { toFlash } from '@/features/admin/utils/flash';
import { useGetLeaderboardQuery } from '@/features/leaderboard/api/leaderboardApi';
import { unpaidWinnersOf } from '@/features/leaderboard/utils/leaderboard.util';
import Button from '@/shared/components/ui/Button';
import { SITE } from '@/shared/config/site.config';

import { isObjectId, useGetMatchQuery, useListRegistrationsQuery } from '../api/matchesApi';
import {
  CancelMatchDialog,
  CancelTeamDialog,
  CompleteDialog,
  DeleteMatchDialog,
  ProcessingDialog,
  ResendRoomDialog,
  StartMatchDialog,
  TransferBalanceDialog,
  VoidMatchDialog
} from '../components/MatchDialogs';
import { LeaderboardImageCard, MatchImageCard } from '../components/MatchImages';
import RegistrationsPanel from '../components/RegistrationsPanel';
import StatusBadge, { SlotsBar } from '../components/StatusBadge';
import {
  CANCELLABLE_STATUSES,
  CANCELLED_FROM,
  cancelledFromOf,
  isVoided,
  DELETABLE_STATUSES,
  escrowHeld,
  LIFECYCLE,
  needsTransfer,
  nextStep,
  REWARD_TYPES,
  ROOM_STATUSES,
  TEAM_CANCELLABLE_STATUSES,
  VOIDABLE_STATUSES
} from '../config/match.config';
import { formatDateTime, formatINR, formatShort, matchSummary, relative } from '../utils/format';

const TYPE_LABEL = Object.fromEntries(REWARD_TYPES.map((t) => [t.value, t.label]));
const HINT_TONE = {
  brand: 'border-brand bg-brand/10',
  warn: 'border-warn bg-warn/10',
  muted: 'border-line bg-surface-2/60'
};
const get = (obj, path) => path.split('.').reduce((o, k) => o?.[k], obj);

/**
 * One match: its banner and lifecycle, what to do next, the teams, and the
 * money. On desktop the page fits the screen; the teams list and the side
 * column scroll inside their own boxes.
 */
export default function MatchDetailPage() {
  const { matchId } = useParams();
  const valid = isObjectId(matchId);
  const location = useLocation();
  const navigate = useNavigate();
  const { data: match, error, isLoading, refetch } = useGetMatchQuery(matchId, { skip: !valid });
  const s = match?.status;

  // Completing needs every result in and every winner paid: read the board while processing.
  const boardQ = useGetLeaderboardQuery(matchId, { skip: !valid || s !== 'processing' });
  const unpaidWinners = s === 'processing' && boardQ.data ? unpaidWinnersOf(boardQ.data).length : null;
  const pendingResults =
    s === 'processing' && boardQ.data ? boardQ.data.filter((t) => (t.result ?? 'pending') === 'pending').length : null;
  const disqualifiedTeams = s === 'processing' && boardQ.data ? boardQ.data.filter((t) => t.isDisqualified).length : null;

  // Delete is only possible if nobody ever registered (refunded entries count).
  const mayDelete = DELETABLE_STATUSES.includes(s) && match?.filledSlots === 0;
  const regsQ = useListRegistrationsQuery({ matchId, page: 1, limit: 1 }, { skip: !valid || !mayDelete });
  const canDelete = mayDelete && regsQ.isSuccess && (regsQ.data?.pagination?.totalDocs ?? 0) === 0;

  // Dialog in view: { type, registrationIds?, registration?, clear? }
  const [dialog, setDialog] = useState(null);
  const [flash, setFlash] = useState(() => toFlash(location.state?.flash));
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);

  // Consume the one-time flash so a refresh doesn't show it again.
  useEffect(() => {
    if (location.state?.flash) navigate(location.pathname, { replace: true, state: null });
  }, [location, navigate]);

  useEffect(() => {
    document.title = `${match?.title || 'Match'} — ${SITE.name} Admin`;
  }, [match?.title]);

  const close = () => setDialog(null);
  const done = (next) => {
    dialog?.clear?.(); // clears the selection after a resend
    setDialog(null);
    if (next) setFlash(next);
  };

  if (!valid || error?.status === 404 || error?.status === 400) {
    return (
      <div className="hud border border-line bg-surface">
        <EmptyState
          title="Match not found"
          text="It may have been deleted, or the link is wrong."
          action={
            <Button to="/admin/matches" size="sm" variant="outline">
              <ArrowLeft size={16} /> All matches
            </Button>
          }
        />
      </div>
    );
  }
  if (isLoading) return <LoadingState label="Loading match" />;
  if (error || !match) return <ErrorState error={error} onRetry={refetch} className="hud border border-line bg-surface" />;

  const hasRoom = ROOM_STATUSES.includes(s);
  const step = nextStep(match, now);
  // Blockers the backend checks on complete, spelled out before the click.
  const completeBlock =
    s !== 'processing'
      ? null
      : !match.leaderboardImage?.url
        ? 'Upload the standings screenshot first.'
        : pendingResults > 0
          ? `${pendingResults} team${pendingResults === 1 ? '' : 's'} still without a result.`
          : unpaidWinners > 0
            ? `${unpaidWinners} winner${unpaidWinners === 1 ? '' : 's'} still to be paid.`
            : null;

  return (
    <div className="flex flex-col gap-3 lg:h-[calc(100dvh-7rem)] lg:min-h-[28rem]">
      {/* Header */}
      <section className="hud shrink-0 border border-line bg-surface">
        <div className="flex flex-wrap items-start gap-4 p-4">
          <MatchImageCard match={match} onFlash={setFlash} className="aspect-[3/1] w-full shrink-0 sm:aspect-[16/9] sm:w-44" />
          <div className="min-w-0 flex-1">
            <Link to="/admin/matches" className="inline-flex items-center gap-1 text-xs text-muted transition-colors hover:text-brand">
              <ArrowLeft size={13} /> All matches
            </Link>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <h1 className="min-w-0 font-display text-3xl leading-none font-bold tracking-wide break-words uppercase">{match.title}</h1>
              <StatusBadge status={s} match={match} />
            </div>
            <p className="mt-1 truncate text-xs text-muted">
              {matchSummary(match)} · <span className="font-mono">{match.matchId}</span>
            </p>
            <Stepper match={match} />
          </div>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto sm:max-w-[22rem] sm:justify-end">
            {s === 'open' && (
              <>
                <Button size="sm" onClick={() => setDialog({ type: 'start' })}>
                  <Play size={16} /> Start match
                </Button>
                <Button size="sm" to={`/admin/matches/${match._id}/edit`} variant="outline">
                  <Pencil size={15} /> Edit
                </Button>
              </>
            )}
            {s === 'live' && (
              <Button size="sm" onClick={() => setDialog({ type: 'processing' })}>
                <Hourglass size={16} /> Mark processing
              </Button>
            )}
            {s === 'processing' && (
              <>
                <Button size="sm" to={`/admin/leaderboard/${match._id}`}>
                  <Trophy size={16} /> Results & payouts
                </Button>
                <Button size="sm" variant="outline" onClick={() => setDialog({ type: 'complete' })} title={completeBlock ?? undefined}>
                  <CheckCheck size={15} /> Complete
                </Button>
              </>
            )}
            {needsTransfer(match) && (
              <Button size="sm" onClick={() => setDialog({ type: 'transfer' })}>
                <ArrowRightLeft size={16} /> Transfer {formatINR(escrowHeld(match))}
              </Button>
            )}
            {(s === 'live' || s === 'completed' || cancelledFromOf(match) === 'processing') && (
              <Button size="sm" to={`/admin/leaderboard/${match._id}`} variant="outline">
                <ListOrdered size={15} /> Leaderboard
              </Button>
            )}
            {CANCELLABLE_STATUSES.includes(s) && (
              <Button size="sm" variant="outline" onClick={() => setDialog({ type: 'cancel' })}>
                <Ban size={15} /> Cancel
              </Button>
            )}
            {VOIDABLE_STATUSES.includes(s) && (
              <Button size="sm" variant="outline" onClick={() => setDialog({ type: 'void' })}>
                <OctagonX size={15} /> Void match
              </Button>
            )}
            {canDelete && (
              <Button size="sm" variant="outline" onClick={() => setDialog({ type: 'delete' })}>
                <Trash2 size={15} /> Delete
              </Button>
            )}
          </div>
        </div>

        {/* Next step */}
        {step && (
          <p className={`flex items-start gap-2 border-t border-l-2 border-t-line px-4 py-2 text-sm ${HINT_TONE[step.tone]}`}>
            <Info size={15} className={`mt-0.5 shrink-0 ${step.tone === 'warn' ? 'text-warn' : step.tone === 'brand' ? 'text-brand' : 'text-muted'}`} />
            <span className="min-w-0">
              <b>{step.label}.</b> {step.text}
              {completeBlock && step.tone !== 'warn' && <span className="text-muted"> Before completing: {completeBlock}</span>}
              {s === 'cancelled' && match.cancelReason && <span className="text-muted"> Reason: {match.cancelReason}</span>}
            </span>
          </p>
        )}

        {/* Figures */}
        <dl className="grid grid-cols-2 gap-px border-t border-line bg-line sm:grid-cols-4 xl:grid-cols-7">
          <Tile label="Slots" className="col-span-2 sm:col-span-1">
            <SlotsBar filled={match.filledSlots} total={match.totalSlots} className="mt-0.5" />
          </Tile>
          <Tile label="Needed to start" sub={s === 'open' ? `${Math.max(0, match.requiredSlot - match.filledSlots)} more` : null}>
            {match.requiredSlot}
          </Tile>
          <Tile label="Entry fee" sub={match.entryFee ? `bonus up to ${match.maxBonusPercent ?? 0}%` : null}>
            {match.entryFee ? formatINR(match.entryFee) : 'Free'}
          </Tile>
          <Tile label="Prize pool" tone="text-gold">
            {formatINR(match.prizePool)}
          </Tile>
          <Tile label="In escrow" sub={match.balanceTransfer ? 'transferred out' : null}>
            {formatINR(match.wallet?.balance)}
          </Tile>
          <Tile label="Registration closes" sub={s === 'open' ? relative(match.registrationClose, now) : null}>
            {formatShort(match.registrationClose)}
          </Tile>
          <Tile label="Starts" sub={s === 'open' ? relative(match.matchStart, now) : null}>
            {formatShort(match.matchStart)}
          </Tile>
        </dl>
      </section>

      {flash && (
        <div className="shrink-0">
          <Flash flash={flash} onDismiss={() => setFlash(null)} />
        </div>
      )}

      {/* Body */}
      <div className="grid gap-3 lg:min-h-0 lg:flex-1 lg:grid-cols-12 lg:grid-rows-1">
        <RegistrationsPanel
          key={match._id}
          matchId={match._id}
          canResend={hasRoom && Boolean(match.roomDetails?.id)}
          onResend={(registrationIds, clear) => setDialog({ type: 'resend', registrationIds, clear })}
          onResendByTelegram={() => setDialog({ type: 'resend', registrationIds: [] })}
          className="max-h-[40rem] min-h-0 lg:col-span-7 lg:max-h-none"
          matchStatus={s}
          canCancelTeam={TEAM_CANCELLABLE_STATUSES.includes(s)}
          onCancelTeam={(registration) => setDialog({ type: 'cancel-team', registration })}
        />

        <div className="thin-scroll min-h-0 space-y-3 overflow-y-auto overscroll-contain lg:col-span-5 lg:pr-1">
          <LeaderboardImageCard match={match} onFlash={setFlash} />
          {hasRoom && <RoomCard room={match.roomDetails} />}
          <PrizesCard match={match} />
          <EscrowCard match={match} />
          <HistoryCard match={match} />
        </div>
      </div>

      {/* Dialogs mount only while open, so each opens with fresh state. */}
      {dialog?.type === 'start' && <StartMatchDialog open match={match} onClose={close} onDone={done} />}
      {dialog?.type === 'processing' && <ProcessingDialog open match={match} onClose={close} onDone={done} />}
      {dialog?.type === 'complete' && (
        <CompleteDialog
          open
          match={match}
          pendingResults={pendingResults}
          unpaidWinners={unpaidWinners}
          disqualified={disqualifiedTeams}
          onClose={close}
          onDone={done}
        />
      )}
      {dialog?.type === 'transfer' && <TransferBalanceDialog open match={match} onClose={close} onDone={done} />}
      {dialog?.type === 'cancel' && <CancelMatchDialog open match={match} onClose={close} onDone={done} />}
      {dialog?.type === 'void' && <VoidMatchDialog open match={match} board={boardQ.data ?? null} onClose={close} onDone={done} />}
      {dialog?.type === 'delete' && (
        <DeleteMatchDialog
          open
          match={match}
          onClose={close}
          onDone={(next) => navigate('/admin/matches', { replace: true, state: { flash: next } })}
        />
      )}
      {dialog?.type === 'cancel-team' && (
        <CancelTeamDialog open match={match} registration={dialog.registration} onClose={close} onDone={done} />
      )}
      {dialog?.type === 'resend' && (
        <ResendRoomDialog open match={match} registrationIds={dialog.registrationIds} onClose={close} onDone={done} />
      )}
    </div>
  );
}

/** open → live → results → completed → escrow cleared, or cancelled. */
function Stepper({ match }) {
  if (match.status === 'cancelled') {
    const from = cancelledFromOf(match);
    return (
      <p className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-brand">
        <XCircle size={14} />
        {isVoided(match) ? `${CANCELLED_FROM[from].label} · ${formatShort(match.cancelledAt)}` : `Cancelled ${formatShort(match.cancelledAt)} ${CANCELLED_FROM[from]?.short ?? ''}`}
      </p>
    );
  }
  const order = ['open', 'live', 'processing', 'completed'];
  const settled = match.status === 'completed' && (match.balanceTransfer || escrowHeld(match) === 0);
  const current = settled ? LIFECYCLE.length - 1 : order.indexOf(match.status);

  return (
    <ol className="mt-2.5 flex flex-wrap items-center gap-y-1 text-[0.6875rem]" aria-label="Match progress">
      {LIFECYCLE.map((st, i) => {
        const doneStep = i < current || (settled && i === current);
        const here = i === current && !settled;
        const at = get(match, st.at);
        return (
          <li key={st.status} className="flex items-center" aria-current={here ? 'step' : undefined}>
            <span
              title={at ? formatDateTime(at) : undefined}
              className={`inline-flex items-center gap-1 px-2 py-0.5 font-display font-bold tracking-widest uppercase ${
                doneStep ? 'text-up' : here ? 'bg-brand text-white' : 'text-muted'
              }`}
            >
              {doneStep && <Check size={11} />}
              {st.label}
            </span>
            {i < LIFECYCLE.length - 1 && <span className={`h-px w-4 ${i < current ? 'bg-up' : 'bg-line'}`} />}
          </li>
        );
      })}
    </ol>
  );
}

function Tile({ label, sub, tone = 'text-fg', className = '', children }) {
  return (
    <div className={`min-w-0 bg-surface px-3 py-2 ${className}`}>
      <dt className="truncate text-[0.625rem] font-medium tracking-wide text-muted uppercase">{label}</dt>
      <dd className={`truncate text-sm font-semibold tabular-nums ${tone}`}>{children}</dd>
      {sub && <dd className="truncate text-[0.6875rem] text-muted">{sub}</dd>}
    </div>
  );
}

function Card({ title, icon: Icon, right, children, bodyClassName = 'px-4 py-3' }) {
  return (
    <section className="hud border border-line bg-surface">
      <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-2">
        <h3 className="flex items-center gap-1.5 font-display text-sm font-bold tracking-[0.15em] text-muted uppercase">
          <Icon size={14} className="text-brand" /> {title}
        </h3>
        {right}
      </header>
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

function PrizesCard({ match }) {
  const placements = (match.reward ?? []).filter((r) => r.basis === 'placement').sort((a, b) => a.rank - b.rank);
  const kills = (match.reward ?? []).filter((r) => r.basis === 'kill');
  return (
    <Card
      title="Prizes"
      icon={Gift}
      right={<span className="font-display text-base font-bold text-gold tabular-nums">{formatINR(match.prizePool)}</span>}
      bodyClassName=""
    >
      {placements.length === 0 && kills.length === 0 ? (
        <p className="px-4 py-3 text-sm text-muted">No prizes were set for this match.</p>
      ) : (
        <ul className="divide-y divide-line text-sm">
          {placements.map((r) => (
            <li key={`${r.rank}:${r.rewardType}`} className="flex items-center gap-3 px-4 py-1.5">
              <span
                className={`grid h-6 w-6 shrink-0 -skew-x-6 place-items-center font-display text-sm font-bold ${
                  r.rank === 1 ? 'bg-gold text-black' : 'bg-surface-2 text-muted'
                }`}
              >
                {r.rank}
              </span>
              <span className="flex-1 text-xs text-muted">{TYPE_LABEL[r.rewardType] ?? r.rewardType}</span>
              <span className="font-semibold tabular-nums">{formatINR(r.amount)}</span>
            </li>
          ))}
          {kills.map((k) => (
            <li key={`kill:${k.rewardType}`} className="flex items-center gap-3 px-4 py-1.5">
              <span className="grid h-6 shrink-0 -skew-x-6 place-items-center bg-brand/10 px-1.5 font-display text-[0.625rem] font-bold tracking-wider text-brand uppercase">
                Kill
              </span>
              <span className="flex-1 text-xs text-muted">{TYPE_LABEL[k.rewardType] ?? k.rewardType} per kill</span>
              <span className="font-semibold tabular-nums">{formatINR(k.amount)}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function EscrowCard({ match }) {
  const t = match.balanceTransfer;
  return (
    <Card title="Match escrow" icon={Vault}>
      <dl className="space-y-1.5 text-sm">
        <Line label="Held now" value={formatINR(match.wallet?.balance)} strong />
        <Line label={match.entryFee ? 'Paid in (fees)' : 'Paid in (funding)'} value={formatINR(match.wallet?.credit)} />
        <Line label="Paid out (winnings, refunds)" value={formatINR(match.wallet?.debit)} />
        {t && <Line label={`Transferred ${formatShort(t.transferredAt)}`} value={formatINR(t.amount)} />}
      </dl>
      <p className="mt-2 text-xs text-muted">
        {match.entryFee ? 'Winnings can only be paid from what this match holds.' : 'Free match: funded by the platform when it starts.'}
      </p>
    </Card>
  );
}

function Line({ label, value, strong = false }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className={`tabular-nums ${strong ? 'font-display text-xl leading-none font-bold' : 'font-semibold'}`}>{value}</dd>
    </div>
  );
}

/** When each lifecycle step happened. */
function HistoryCard({ match }) {
  const steps = [
    { label: 'Created', at: match.createdAt },
    { label: 'Went live', at: match.startedAt },
    { label: 'Results started', at: match.processingAt },
    { label: 'Standings screenshot', at: match.leaderboardImage?.uploadedAt },
    { label: 'Completed', at: match.completedAt },
    { label: 'Balance transferred', at: match.balanceTransfer?.transferredAt },
    { label: CANCELLED_FROM[cancelledFromOf(match)]?.label ?? 'Cancelled', at: match.cancelledAt, bad: true }
  ].filter((x) => x.at);
  return (
    <Card title="History" icon={History}>
      <ol className="space-y-1.5 text-sm">
        {steps.map((x) => (
          <li key={x.label} className="flex items-baseline justify-between gap-3">
            <span className={`flex items-center gap-2 ${x.bad ? 'text-brand' : 'text-fg'}`}>
              <span className={`h-1.5 w-1.5 shrink-0 ${x.bad ? 'bg-brand' : 'bg-up'}`} />
              {x.label}
            </span>
            <span className="text-right text-xs text-muted tabular-nums">{formatDateTime(x.at)}</span>
          </li>
        ))}
      </ol>
    </Card>
  );
}

/** Room credentials: password hidden until revealed; both copyable. */
function RoomCard({ room }) {
  const [reveal, setReveal] = useState(false);
  return (
    <Card title="Room details" icon={KeyRound}>
      {room?.id ? (
        <div className="grid gap-2 sm:grid-cols-2">
          <Secret label="Room ID" value={room.id} />
          <Secret
            label="Password"
            value={room.password ?? ''}
            masked={!reveal}
            extra={
              <button
                type="button"
                onClick={() => setReveal((r) => !r)}
                aria-label={reveal ? 'Hide password' : 'Show password'}
                className="grid h-8 w-8 place-items-center text-muted transition-colors hover:text-brand"
              >
                {reveal ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            }
          />
        </div>
      ) : (
        <p className="text-sm text-muted">No room details were saved for this match.</p>
      )}
    </Card>
  );
}

function Secret({ label, value, masked = false, extra }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked: nothing to do */
    }
  };
  return (
    <div className="min-w-0">
      <p className="text-[0.625rem] font-medium tracking-wide text-muted uppercase">{label}</p>
      <div className="mt-0.5 flex items-center border border-line bg-bg">
        <span className="min-w-0 flex-1 truncate px-2.5 py-1.5 font-mono text-sm">{masked ? '•'.repeat(Math.min(value.length, 10)) : value}</span>
        {extra}
        <button
          type="button"
          onClick={copy}
          aria-label={`Copy ${label.toLowerCase()}`}
          className="grid h-8 w-8 place-items-center text-muted transition-colors hover:text-brand"
        >
          {copied ? <CheckCircle2 size={15} className="text-up" /> : <Copy size={15} />}
        </button>
      </div>
    </div>
  );
}
