import { ArrowRightLeft, Ban, CheckCheck, Hourglass, KeyRound, Loader2, Play, Send, Trash2, UserX } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

import { Field } from '@/features/admin/components/form';
import Modal from '@/features/admin/components/Modal';
import { controlCls, describedBy } from '@/features/admin/utils/formStyles';
import FormAlert from '@/features/auth/components/FormAlert';
import Button from '@/shared/components/ui/Button';

import {
  useCancelMatchMutation,
  useCompleteMatchMutation,
  useDeleteMatchMutation,
  useCancelRegistrationMutation,
  useProcessMatchMutation,
  useResendRoomDetailsMutation,
  useStartMatchMutation,
  useTransferBalanceMutation
} from '../api/matchesApi';
import {
  CANCEL_REASON_MAX,
  escrowHeld,
  MAX_RESEND,
  ROOM_DETAIL_MAX,
  TELEGRAM_ID_MAX,
  transferTarget
} from '../config/match.config';
import { formatINR } from '../utils/format';

const Spinner = () => <Loader2 size={18} className="animate-spin" />;
const plural = (n, word, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;

/** Runs a mutation; on success hands `toFlash(result)` to `onDone`. Errors stay in `state.error`. */
function useAction(hook, onDone, toFlash) {
  const [run, state] = hook();
  const submit = async (arg) => {
    try {
      const res = await run(arg).unwrap();
      onDone(toFlash(res), res);
    } catch {
      /* shown via state.error */
    }
  };
  return [submit, state];
}

const MatchName = ({ match }) => (
  <p className="font-display text-xl leading-tight font-bold tracking-wide break-words uppercase">{match.title}</p>
);

/* ---------------------------------------------------------------- start */

export function StartMatchDialog({ match, open, onClose, onDone }) {
  const [roomId, setRoomId] = useState('');
  const [roomPassword, setRoomPassword] = useState('');
  const [touched, setTouched] = useState(false);
  const [submit, { isLoading, error }] = useAction(useStartMatchMutation, onDone, (res) => {
    const funded = res?.prizeFunding > 0 ? ` ${formatINR(res.prizeFunding)} moved from the platform into the prize pool.` : '';
    return res?.roomDetailsSent === false
      ? {
          tone: 'warn',
          text: `Match is live, but the room details couldn't be queued for Telegram. Use “Resend” in Registrations.${funded}`
        }
      : { tone: 'ok', text: `Match is live. Room details are on their way to every registered team.${funded}` };
  });

  const ready = match.filledSlots >= match.requiredSlot;
  const check = (v, label) => (!v.trim() ? `Enter the ${label}.` : v.trim().length > ROOM_DETAIL_MAX ? 'Too long.' : null);
  const errs = { roomId: check(roomId, 'custom room ID'), roomPassword: check(roomPassword, 'room password') };
  const show = (k) => (touched ? errs[k] : null);
  const free = !match.entryFee;

  const onSubmit = (e) => {
    e.preventDefault();
    setTouched(true);
    if (errs.roomId || errs.roomPassword || !ready) return;
    submit({ id: match._id, roomId: roomId.trim(), roomPassword: roomPassword.trim() });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={isLoading}
      title="Start match"
      icon={Play}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isLoading}>
            Not yet
          </Button>
          <Button type="submit" form="start-match" disabled={isLoading || !ready}>
            {isLoading ? <Spinner /> : <Play size={18} />} Go live
          </Button>
        </>
      }
    >
      <form id="start-match" onSubmit={onSubmit} noValidate className="space-y-4">
        {!ready && (
          <FormAlert tone="warn" title="Not enough teams yet">
            {match.filledSlots} of the {match.requiredSlot} teams needed have joined. Lower “Teams needed to start” in Edit, or wait
            for more registrations.
          </FormAlert>
        )}
        {error && <FormAlert title="Couldn't start the match">{error.message}</FormAlert>}
        <p className="text-sm text-muted">
          Create the custom room in-game first. Going live closes registration and sends the room ID and password to all{' '}
          {plural(match.filledSlots, 'registered team')} on Telegram.
          {free && match.prizePool > 0 && ` The platform funds the ${formatINR(match.prizePool)} prize pool at the same time.`}
        </p>
        <Field id="roomId" label="Room ID" error={show('roomId')}>
          <input
            id="roomId"
            autoComplete="off"
            maxLength={ROOM_DETAIL_MAX}
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
            className={`font-mono ${controlCls(show('roomId'))}`}
            {...describedBy('roomId', show('roomId'))}
          />
        </Field>
        <Field id="roomPassword" label="Room password" error={show('roomPassword')}>
          <input
            id="roomPassword"
            autoComplete="off"
            maxLength={ROOM_DETAIL_MAX}
            value={roomPassword}
            onChange={(e) => setRoomPassword(e.target.value)}
            className={`font-mono ${controlCls(show('roomPassword'))}`}
            {...describedBy('roomPassword', show('roomPassword'))}
          />
        </Field>
      </form>
    </Modal>
  );
}

/* --------------------------------------------- processing and complete */

export function ProcessingDialog({ match, open, onClose, onDone }) {
  const [submit, { isLoading, error }] = useAction(useProcessMatchMutation, onDone, (res) => {
    const teams = res?.leaderboard?.teams;
    return {
      tone: 'ok',
      text: `Match moved to processing.${teams != null ? ` The leaderboard is ready with ${plural(teams, 'team')}` : ''} — enter ranks and kills next.`
    };
  });
  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={isLoading}
      title="Mark as processing"
      icon={Hourglass}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isLoading}>
            Keep live
          </Button>
          <Button onClick={() => submit(match._id)} disabled={isLoading}>
            {isLoading ? <Spinner /> : <Hourglass size={18} />} Mark processing
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <FormAlert title="That didn't work">{error.message}</FormAlert>}
        <MatchName match={match} />
        <p className="text-sm text-muted">
          Do this once the game has ended in-game. Every registered team ({match.filledSlots}) is put on the leaderboard in the same
          step; then you enter ranks and kills and pay the winners.
        </p>
        <FormAlert tone="warn" title="No way back to live">
          A match in processing can no longer be cancelled, and no team can be removed or refunded from then on.
        </FormAlert>
      </div>
    </Modal>
  );
}

/**
 * The backend completes a match only when every team on the leaderboard has
 * a saved result and every winner is paid. `pendingResults` / `unpaidWinners`
 * come from the board (null while unknown).
 */
export function CompleteDialog({ match, pendingResults, unpaidWinners, open, onClose, onDone }) {
  const [submit, { isLoading, error }] = useAction(useCompleteMatchMutation, onDone, (res) => {
    const held = res?.wallet?.balance ?? 0;
    return {
      tone: 'ok',
      text: `Match completed. Results are final.${held > 0 ? ` ${formatINR(held)} is left in escrow — transfer it next.` : ''}`
    };
  });
  const noImage = !match.leaderboardImage?.url;
  const blocked = noImage || pendingResults > 0 || unpaidWinners > 0;
  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={isLoading}
      title="Complete match"
      icon={CheckCheck}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isLoading}>
            Not yet
          </Button>
          <Button onClick={() => submit(match._id)} disabled={isLoading || blocked}>
            {isLoading ? <Spinner /> : <CheckCheck size={18} />} Mark completed
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <FormAlert title="Couldn't complete the match">{error.message}</FormAlert>}
        <MatchName match={match} />
        {blocked ? (
          <FormAlert
            tone="warn"
            title={
              noImage
                ? 'Standings screenshot missing'
                : pendingResults > 0
                  ? `${plural(pendingResults, 'team')} without a result`
                  : `${plural(unpaidWinners, 'winner')} not paid yet`
            }
          >
            {noImage && 'Upload the final standings screenshot on the match or leaderboard page. '}
            {pendingResults > 0 && 'Save a rank (or disqualify) every team on the leaderboard. '}
            {unpaidWinners > 0 && 'Every team with winnings must be paid. '}
            <Link to={`/admin/leaderboard/${match._id}`} className="font-semibold underline underline-offset-2">
              Open results &amp; payouts
            </Link>
            .
          </FormAlert>
        ) : (
          <p className="text-sm text-muted">
            Every team has a result and every winner has been paid. Completing locks the results for good and publishes them to
            players — this cannot be undone. Whatever is left in escrow can then be transferred out.
          </p>
        )}
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------- transfer */

/**
 * Moves a completed match's leftover escrow out, once (MatchService.transferBalance):
 * a paid match's unspent entry fees become platform revenue; a free match's
 * unused prize funding goes back to platform expense.
 */
export function TransferBalanceDialog({ match, open, onClose, onDone }) {
  const held = escrowHeld(match);
  const target = transferTarget(match);
  const [submit, { isLoading, error }] = useAction(useTransferBalanceMutation, onDone, (res) => ({
    tone: 'ok',
    text: `${formatINR(res?.amount ?? held)} moved out of escrow to ${
      res?.walletType === 'platform_expense' ? 'platform expense (unused prize funding returned)' : 'platform revenue'
    }.`
  }));

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={isLoading}
      title="Transfer escrow balance"
      icon={ArrowRightLeft}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isLoading}>
            Not now
          </Button>
          <Button onClick={() => submit(match._id)} disabled={isLoading || held <= 0}>
            {isLoading ? <Spinner /> : <ArrowRightLeft size={18} />} Transfer {formatINR(held)}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <FormAlert title="Couldn't transfer the balance">{error.message}</FormAlert>}
        <MatchName match={match} />
        <dl className="divide-y divide-line border border-line text-sm">
          <div className="flex justify-between gap-3 px-3 py-2">
            <dt className="text-muted">{match.entryFee ? 'Collected (entry fees)' : 'Collected (prize funding)'}</dt>
            <dd className="font-semibold tabular-nums">{formatINR(match.wallet?.credit)}</dd>
          </div>
          <div className="flex justify-between gap-3 px-3 py-2">
            <dt className="text-muted">Paid out (winnings, refunds)</dt>
            <dd className="font-semibold tabular-nums">− {formatINR(match.wallet?.debit)}</dd>
          </div>
          <div className="flex justify-between gap-3 bg-surface-2 px-3 py-2">
            <dt className="font-semibold">Left in escrow</dt>
            <dd className="font-display text-lg leading-none font-bold tabular-nums">{formatINR(held)}</dd>
          </div>
        </dl>
        <p className="text-sm text-muted">
          It moves to <span className="font-semibold text-fg">{target.label}</span> in one ledger entry. This can only happen once
          per match and cannot be undone.
        </p>
      </div>
    </Modal>
  );
}

/* --------------------------------------------------------------- cancel */

export function CancelMatchDialog({ match, open, onClose, onDone }) {
  const [reason, setReason] = useState('');
  const [submit, { isLoading, error }] = useAction(useCancelMatchMutation, onDone, (res) => {
    const teams = res?.cancelledRegistrations ?? 0;
    const refunded = res?.refundedRegistrations ?? 0;
    const parts = ['Match cancelled.'];
    if (teams === 0) parts.push('No teams had joined.');
    else if (refunded > 0) {
      parts.push(`${plural(refunded, 'team')} refunded (${formatINR(res?.refundedAmount)}).`);
      if (teams > refunded) parts.push(`${plural(teams - refunded, 'free entry', 'free entries')} cancelled.`);
    } else parts.push(`${plural(teams, 'free entry', 'free entries')} cancelled — nothing to refund.`);
    if (res?.prizeFundingReturned > 0) parts.push(`${formatINR(res.prizeFundingReturned)} prize funding returned to the platform.`);
    if (res?.notificationsSent === false && teams > 0) {
      parts.push('The Telegram notices couldn’t be queued, so players weren’t told.');
      return { tone: 'warn', text: parts.join(' ') };
    }
    return { tone: 'ok', text: parts.join(' ') };
  });

  const tooLong = reason.trim().length > CANCEL_REASON_MAX;
  const live = match.status === 'live';
  const held = match.wallet?.balance ?? 0;
  const funded = live && !match.entryFee && held > 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={isLoading}
      title="Cancel match"
      icon={Ban}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isLoading}>
            Keep match
          </Button>
          <Button onClick={() => submit({ id: match._id, reason: reason.trim() || undefined })} disabled={isLoading || tooLong}>
            {isLoading ? <Spinner /> : <Ban size={18} />} Cancel & refund
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <FormAlert title="Couldn't cancel the match">{error.message}</FormAlert>}
        <MatchName match={match} />
        <p className="text-sm text-muted">
          {live ? 'The match stops and its room is no longer valid. ' : 'Registration closes and nobody else can join. '}
          This cannot be undone.
        </p>
        {match.filledSlots > 0 ? (
          <FormAlert
            tone="info"
            title={`${plural(match.filledSlots, 'team')} will be ${match.entryFee ? 'refunded' : 'cancelled'}`}
          >
            {match.entryFee
              ? 'Each entry fee goes straight back to the wallets it was paid from (cash to cash, bonus to bonus). '
              : 'Entry was free, so there is nothing to refund. '}
            Every team gets a Telegram message with your reason.
            {funded && ` The ${formatINR(held)} prize funding returns to the platform.`}
          </FormAlert>
        ) : (
          funded && (
            <FormAlert tone="info" title="Prize funding returns">
              The {formatINR(held)} prize funding goes back to the platform.
            </FormAlert>
          )
        )}
        <Field
          id="cancel-reason"
          label="Reason (optional)"
          error={tooLong ? `Keep it under ${CANCEL_REASON_MAX} characters.` : null}
          hint="Sent to players on Telegram and saved with the match."
        >
          <textarea
            id="cancel-reason"
            rows={3}
            value={reason}
            maxLength={CANCEL_REASON_MAX + 50}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Server issues in-game, not enough players"
            className={`resize-y ${controlCls(tooLong)}`}
            {...describedBy('cancel-reason', tooLong ? 'x' : null, true)}
          />
        </Field>
      </div>
    </Modal>
  );
}

/* --------------------------------------------------------------- delete */

export function DeleteMatchDialog({ match, open, onClose, onDone }) {
  const [submit, { isLoading, error }] = useAction(useDeleteMatchMutation, onDone, () => ({
    tone: 'ok',
    text: `“${match.title}” was deleted.`
  }));
  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={isLoading}
      title="Delete match"
      icon={Trash2}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isLoading}>
            Keep it
          </Button>
          <Button onClick={() => submit(match._id)} disabled={isLoading}>
            {isLoading ? <Spinner /> : <Trash2 size={18} />} Delete for good
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <FormAlert title="Couldn't delete the match">{error.message}</FormAlert>}
        <MatchName match={match} />
        <p className="text-sm text-muted">
          Nobody has registered, so the match can be removed completely. It disappears from the bot and this list, and cannot be
          brought back.
        </p>
      </div>
    </Modal>
  );
}

/* ---------------------------------------------------------- cancel team */

/**
 * Cancels one team and refunds its entry. On an open match the slot is
 * freed and the match stays open; on a cancelled match it clears a team the
 * old (pre-automatic) cancel left active.
 */
export function CancelTeamDialog({ match, registration, open, onClose, onDone }) {
  const [reason, setReason] = useState('');
  const paid = registration.totalAmount || (registration.cashAmount ?? 0) + (registration.bonusAmount ?? 0);
  const [submit, { isLoading, error }] = useAction(useCancelRegistrationMutation, onDone, (res) => {
    const refund = res?.amount > 0 ? `${formatINR(res.amount)} refunded` : 'free entry, nothing to refund';
    const slot = res?.match?.status === 'open' ? ` Slot ${res.slot} is free again.` : '';
    const text = `Team in slot ${res?.slot ?? registration.slot} cancelled — ${refund}.${slot}`;
    return res?.notificationSent === false
      ? { tone: 'warn', text: `${text} The Telegram notice couldn’t be queued, so the player wasn’t told.` }
      : { tone: 'ok', text };
  });
  const tooLong = reason.trim().length > CANCEL_REASON_MAX;
  const name = registration.gameProfile?.teamName || `Slot ${registration.slot}`;
  const leftover = match.status === 'cancelled';

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={isLoading}
      title={leftover ? 'Refund team' : 'Cancel team'}
      icon={UserX}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isLoading}>
            Keep team
          </Button>
          <Button
            onClick={() => submit({ registrationId: registration._id, matchId: match._id, reason: reason.trim() || undefined })}
            disabled={isLoading || tooLong}
          >
            {isLoading ? <Spinner /> : <UserX size={18} />}{' '}
            {paid > 0 ? `${leftover ? 'Refund' : 'Cancel & refund'} ${formatINR(paid)}` : 'Cancel team'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <FormAlert title="Couldn't cancel this team">{error.message}</FormAlert>}
        <p className="font-display text-xl leading-tight font-bold tracking-wide break-words uppercase">
          {name}
          {registration.gameProfile?.teamName && <span className="text-muted"> · slot {registration.slot}</span>}
        </p>
        <p className="text-sm text-muted">
          {leftover
            ? 'This team was left active when the match was cancelled. '
            : 'The team is removed from the match and its slot opens up for someone else. The match stays open. '}
          {paid > 0 ? (
            <>
              The entry fee goes back to the wallets it was paid from
              {registration.bonusAmount > 0 &&
                ` (${formatINR(registration.cashAmount)} cash, ${formatINR(registration.bonusAmount)} bonus)`}
              .{' '}
            </>
          ) : (
            'Entry was free, so nothing is refunded. '
          )}
          The player gets a Telegram message with your reason.
        </p>
        <Field
          id="team-cancel-reason"
          label="Reason (optional)"
          error={tooLong ? `Keep it under ${CANCEL_REASON_MAX} characters.` : null}
          hint="e.g. Wrong game ID, duplicate team, player asked to leave."
        >
          <textarea
            id="team-cancel-reason"
            rows={3}
            value={reason}
            maxLength={CANCEL_REASON_MAX + 50}
            onChange={(e) => setReason(e.target.value)}
            className={`resize-y ${controlCls(tooLong)}`}
            {...describedBy('team-cancel-reason', tooLong ? 'x' : null, true)}
          />
        </Field>
      </div>
    </Modal>
  );
}

/* --------------------------------------------------------------- resend */

/** "123, 456\n789" → unique trimmed ids. */
const parseTelegramIds = (text) => [...new Set(text.split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean))];

/**
 * Sends the room ID and password again. With `registrationIds` (rows picked
 * in Registrations) it sends to those; without, the admin types Telegram ids.
 */
export function ResendRoomDialog({ match, registrationIds = [], open, onClose, onDone }) {
  const byTeams = registrationIds.length > 0;
  const [text, setText] = useState('');
  const [touched, setTouched] = useState(false);
  const telegramIds = byTeams ? [] : parseTelegramIds(text);
  const count = byTeams ? registrationIds.length : telegramIds.length;
  const idError = byTeams
    ? null
    : telegramIds.length === 0
      ? 'Enter at least one Telegram ID.'
      : telegramIds.length > MAX_RESEND
        ? `Send to ${MAX_RESEND} or fewer at once.`
        : telegramIds.some((id) => id.length > TELEGRAM_ID_MAX)
          ? `A Telegram ID can't be longer than ${TELEGRAM_ID_MAX} characters.`
          : null;

  const [submit, { isLoading, error }] = useAction(useResendRoomDetailsMutation, onDone, (res) => ({
    tone: 'ok',
    text: `Room details queued for ${plural(res?.notifiedCount ?? count, 'team')} on Telegram.`
  }));

  const onSend = () => {
    setTouched(true);
    if (idError) return;
    submit({ id: match._id, registrationIds, telegramIds });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={isLoading}
      title="Resend room details"
      icon={KeyRound}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button onClick={onSend} disabled={isLoading || (touched && Boolean(idError))}>
            {isLoading ? <Spinner /> : <Send size={18} />} Send{count ? ` to ${count}` : ''}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <FormAlert title="Couldn't send">{error.message}</FormAlert>}
        {byTeams ? (
          <p className="text-sm text-muted">
            The current room ID and password go out again on Telegram to the {plural(count, 'selected team')}. Use it when a
            player says they never got the message.
          </p>
        ) : (
          <Field
            id="resend-telegram"
            label="Telegram IDs"
            error={touched ? idError : null}
            hint="One or more, separated by commas, spaces or new lines. Only players with an active team in this match get it."
          >
            <textarea
              id="resend-telegram"
              rows={4}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="e.g. 5839201744, 7710022001"
              className={`resize-y font-mono ${controlCls(touched && idError)}`}
              {...describedBy('resend-telegram', touched && idError, true)}
            />
          </Field>
        )}
      </div>
    </Modal>
  );
}
