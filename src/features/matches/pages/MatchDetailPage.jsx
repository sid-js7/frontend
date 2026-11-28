import {
  ArrowLeft,
  Ban,
  CheckCheck,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Gift,
  Hourglass,
  KeyRound,
  ListOrdered,
  Pencil,
  Play,
  Vault,
  X
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';

import Panel from '@/features/admin/components/Panel';
import { EmptyState, ErrorState, LoadingState } from '@/features/admin/components/States';
import Button from '@/shared/components/ui/Button';
import { SITE } from '@/shared/config/site.config';

import { isObjectId, useGetMatchQuery } from '../api/matchesApi';
import {
  ConfirmActionDialog,
  EditMatchDialog,
  ResendRoomDialog,
  StartMatchDialog
} from '../components/MatchDialogs';
import RegistrationsPanel from '../components/RegistrationsPanel';
import StatusBadge, { SlotsBar } from '../components/StatusBadge';
import { REWARD_TYPES, ROOM_STATUSES } from '../config/match.config';
import { formatDateTime, formatINR, matchSummary, relative } from '../utils/format';

const TYPE_LABEL = Object.fromEntries(REWARD_TYPES.map((t) => [t.value, t.label]));

export default function MatchDetailPage() {
  const { matchId } = useParams();
  const valid = isObjectId(matchId);
  const location = useLocation();
  const navigate = useNavigate();
  const { data: match, error, isLoading, refetch } = useGetMatchQuery(matchId, { skip: !valid });

  // Dialog in view: 'start' | 'edit' | 'processing' | 'complete' | 'cancel' | 'resend'
  const [dialog, setDialog] = useState(null);
  const [resendIds, setResendIds] = useState({ ids: [], done: null });
  const [flash, setFlash] = useState(() => location.state?.flash ?? null);

  // Consume the one-time flash so a refresh doesn't show it again.
  useEffect(() => {
    if (location.state?.flash) navigate(location.pathname, { replace: true, state: null });
  }, [location, navigate]);

  useEffect(() => {
    document.title = `${match?.title || 'Match'} — ${SITE.name} Admin`;
  }, [match?.title]);

  const close = () => setDialog(null);
  const done = (message) => {
    setDialog(null);
    resendIds.done?.(); // clears the selection after a resend
    setResendIds({ ids: [], done: null });
    if (message) setFlash(message);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!valid || error?.status === 404 || error?.status === 400) {
    return (
      <div className="hud border border-line bg-surface">
        <EmptyState
          title="Match not found"
          text="It may have been removed, or the link is wrong."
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

  const s = match.status;
  const hasRoom = ROOM_STATUSES.includes(s);
  const placements = (match.reward ?? []).filter((r) => r.basis === 'placement').sort((a, b) => a.rank - b.rank);
  const kill = (match.reward ?? []).find((r) => r.basis === 'kill');

  return (
    <div className="space-y-5">
      <Link to="/admin/matches" className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-brand">
        <ArrowLeft size={15} /> All matches
      </Link>

      {flash && (
        <div role="status" className="flex items-start gap-3 border border-up/40 bg-up/10 px-4 py-3 text-sm">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-up" />
          <p className="min-w-0 flex-1 text-fg">{flash}</p>
          <button type="button" onClick={() => setFlash(null)} aria-label="Dismiss" className="shrink-0 text-muted hover:text-fg">
            <X size={16} />
          </button>
        </div>
      )}

      {/* Header */}
      <section className="hud border border-line bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={s} />
              <span className="font-mono text-xs break-all text-muted">{match.matchId}</span>
            </div>
            <h1 className="mt-2 text-4xl leading-[0.9] break-words sm:text-5xl">{match.title}</h1>
            <p className="mt-2 text-sm text-muted">{matchSummary(match)}</p>
          </div>

          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap">
            {s === 'open' && (
              <>
                <Button onClick={() => setDialog('start')}>
                  <Play size={18} /> Start match
                </Button>
                <Button variant="outline" onClick={() => setDialog('edit')}>
                  <Pencil size={16} /> Edit
                </Button>
                <Button variant="outline" onClick={() => setDialog('cancel')}>
                  <Ban size={16} /> Cancel
                </Button>
              </>
            )}
            {s === 'live' && (
              <Button onClick={() => setDialog('processing')}>
                <Hourglass size={18} /> Mark processing
              </Button>
            )}
            {s === 'processing' && (
              <Button onClick={() => setDialog('complete')}>
                <CheckCheck size={18} /> Mark completed
              </Button>
            )}
            {hasRoom && (
              <Button to={`/admin/leaderboard/${match._id}`} variant="outline">
                <ListOrdered size={16} /> Leaderboard
              </Button>
            )}
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-3 xl:grid-cols-6">
          <Tile label="Slots" className="col-span-2 sm:col-span-1">
            <SlotsBar filled={match.filledSlots} total={match.totalSlots} className="mt-1" />
          </Tile>
          <Tile label="Entry fee">{match.entryFee ? formatINR(match.entryFee) : 'Free'}</Tile>
          <Tile label="Prize pool" tone="text-gold">
            {formatINR(match.prizePool)}
          </Tile>
          <Tile label="Bonus usable">{match.entryFee ? `${match.maxBonusPercent ?? 0}%` : '—'}</Tile>
          <Tile label="Registration closes" sub={s === 'open' ? relative(match.registrationClose) : null}>
            {formatDateTime(match.registrationClose)}
          </Tile>
          <Tile label="Starts" sub={s === 'open' ? relative(match.matchStart) : null} className="col-span-2 sm:col-span-1">
            {formatDateTime(match.matchStart)}
          </Tile>
        </dl>
      </section>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-5 xl:order-2">
          {hasRoom && <RoomPanel room={match.roomDetails} />}

          <Panel title="Prizes" icon={Gift} bodyClassName="">
            {placements.length === 0 && !kill ? (
              <p className="px-5 py-6 text-sm text-muted">No prizes were set for this match.</p>
            ) : (
              <ul className="divide-y divide-line">
                {placements.map((r) => (
                  <li key={r.rank} className="flex items-center gap-3 px-5 py-3">
                    <span
                      className={`grid h-8 w-8 shrink-0 -skew-x-6 place-items-center font-display text-base font-bold ${
                        r.rank === 1 ? 'bg-gold text-black' : 'bg-surface-2 text-muted'
                      }`}
                    >
                      {r.rank}
                    </span>
                    <span className="flex-1 text-sm text-muted">{TYPE_LABEL[r.rewardType] ?? r.rewardType}</span>
                    <span className="font-semibold tabular-nums">{formatINR(r.amount)}</span>
                  </li>
                ))}
                {kill && (
                  <li className="flex items-center gap-3 px-5 py-3">
                    <span className="grid h-8 shrink-0 -skew-x-6 place-items-center bg-brand/10 px-2 font-display text-xs font-bold tracking-wider text-brand uppercase">
                      Kill
                    </span>
                    <span className="flex-1 text-sm text-muted">{TYPE_LABEL[kill.rewardType] ?? kill.rewardType} per kill</span>
                    <span className="font-semibold tabular-nums">{formatINR(kill.amount)}</span>
                  </li>
                )}
              </ul>
            )}
          </Panel>

          <Panel title="Match escrow" icon={Vault}>
            <dl className="space-y-2 text-sm">
              <EscrowRow label="Balance" value={match.wallet?.balance} strong />
              <EscrowRow label="Paid in" value={match.wallet?.credit} />
              <EscrowRow label="Paid out" value={match.wallet?.debit} />
            </dl>
          </Panel>
        </div>

        <div className="min-w-0 xl:order-1">
          <RegistrationsPanel
            key={match._id}
            matchId={match._id}
            canResend={hasRoom && Boolean(match.roomDetails?.id)}
            onResend={(ids, clear) => {
              setResendIds({ ids, done: clear });
              setDialog('resend');
            }}
          />
        </div>
      </div>

      {/* Dialogs mount only while open, so each opens with fresh state. */}
      {dialog === 'start' && <StartMatchDialog open match={match} onClose={close} onDone={done} />}
      {dialog === 'edit' && <EditMatchDialog open match={match} onClose={close} onDone={done} />}
      {['processing', 'complete', 'cancel'].includes(dialog) && (
        <ConfirmActionDialog key={dialog} open action={dialog} match={match} onClose={close} onDone={done} />
      )}
      {dialog === 'resend' && (
        <ResendRoomDialog open match={match} registrationIds={resendIds.ids} onClose={close} onDone={done} />
      )}
    </div>
  );
}

function Tile({ label, sub, tone = 'text-fg', className = '', children }) {
  return (
    <div className={`min-w-0 bg-surface px-4 py-3 ${className}`}>
      <dt className="text-[11px] font-medium tracking-wide text-muted uppercase">{label}</dt>
      <dd className={`mt-0.5 font-semibold tabular-nums ${tone}`}>{children}</dd>
      {sub && <dd className="text-xs text-muted">{sub}</dd>}
    </div>
  );
}

function EscrowRow({ label, value, strong = false }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className={`tabular-nums ${strong ? 'font-display text-2xl leading-none font-bold text-fg' : 'font-semibold'}`}>
        {formatINR(value)}
      </dd>
    </div>
  );
}

/** Room credentials: password hidden until revealed; both copyable. */
function RoomPanel({ room }) {
  const [reveal, setReveal] = useState(false);
  return (
    <Panel title="Room details" icon={KeyRound}>
      {room?.id ? (
        <div className="space-y-3">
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
                className="grid h-9 w-9 place-items-center text-muted transition-colors hover:text-brand"
              >
                {reveal ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            }
          />
        </div>
      ) : (
        <p className="text-sm text-muted">No room details were saved for this match.</p>
      )}
    </Panel>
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
    <div>
      <p className="text-[11px] font-medium tracking-wide text-muted uppercase">{label}</p>
      <div className="mt-1 flex items-center border border-line bg-bg">
        <span className="min-w-0 flex-1 truncate px-3 py-2 font-mono text-base">{masked ? '•'.repeat(Math.min(value.length, 10)) : value}</span>
        {extra}
        <button
          type="button"
          onClick={copy}
          aria-label={`Copy ${label.toLowerCase()}`}
          className="grid h-9 w-9 place-items-center text-muted transition-colors hover:text-brand"
        >
          {copied ? <CheckCircle2 size={16} className="text-up" /> : <Copy size={16} />}
        </button>
      </div>
    </div>
  );
}
