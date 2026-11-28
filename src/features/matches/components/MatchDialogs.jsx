import { Ban, CheckCheck, Hourglass, KeyRound, Loader2, Pencil, Play, Send } from 'lucide-react';
import { useState } from 'react';

import { Field } from '@/features/admin/components/form';
import { controlCls, describedBy } from '@/features/admin/utils/formStyles';
import Modal from '@/features/admin/components/Modal';
import FormAlert from '@/features/auth/components/FormAlert';
import Button from '@/shared/components/ui/Button';

import {
  useCancelMatchMutation,
  useCompleteMatchMutation,
  useProcessMatchMutation,
  useResendRoomDetailsMutation,
  useStartMatchMutation,
  useUpdateMatchMutation
} from '../api/matchesApi';
import { TITLE_MAX } from '../config/match.config';
import { formatINR, fromLocalInput, toLocalInput } from '../utils/format';

const ROOM_MAX = 40;
const Spinner = () => <Loader2 size={18} className="animate-spin" />;

function useAction(hook, onDone) {
  const [run, state] = hook();
  const submit = async (arg, message) => {
    try {
      const res = await run(arg).unwrap();
      onDone(message, res);
    } catch {
      /* shown via state.error */
    }
  };
  return [submit, state];
}

/* ---------------------------------------------------------------- start */

export function StartMatchDialog({ match, open, onClose, onDone }) {
  const [roomId, setRoomId] = useState('');
  const [roomPassword, setRoomPassword] = useState('');
  const [touched, setTouched] = useState(false);
  const [submit, { isLoading, error }] = useAction(useStartMatchMutation, (msg, res) =>
    onDone(res?.prizeFunding > 0 ? `${msg} ${formatINR(res.prizeFunding)} moved into the prize escrow.` : msg)
  );

  const full = match.filledSlots >= match.requiredSlot;
  const errs = {
    roomId: !roomId.trim() ? 'Enter the custom room ID.' : roomId.trim().length > ROOM_MAX ? 'Too long.' : null,
    roomPassword: !roomPassword.trim() ? 'Enter the room password.' : roomPassword.trim().length > ROOM_MAX ? 'Too long.' : null
  };
  const show = (k) => (touched ? errs[k] : null);

  const onSubmit = (e) => {
    e.preventDefault();
    setTouched(true);
    if (errs.roomId || errs.roomPassword || !full) return;
    submit(
      { id: match._id, roomId: roomId.trim(), roomPassword: roomPassword.trim() },
      'Match is live. Room details are being sent to every registered team.'
    );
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
            Cancel
          </Button>
          <Button type="submit" form="start-match" disabled={isLoading || !full}>
            {isLoading ? <Spinner /> : <Play size={18} />} Go live
          </Button>
        </>
      }
    >
      <form id="start-match" onSubmit={onSubmit} noValidate className="space-y-4">
        {!full && (
          <FormAlert tone="warn" title="Lobby isn't full">
            {match.filledSlots}/{match.requiredSlot} slots are filled. The server only starts a match once every slot is taken.
          </FormAlert>
        )}
        {error && <FormAlert title="Couldn't start the match">{error.message}</FormAlert>}
        <p className="text-sm text-muted">
          Create the custom room in-game first. Once you go live, the room ID and password are sent to every registered team on
          Telegram, and registration closes.
        </p>
        <Field id="roomId" label="Room ID" error={show('roomId')}>
          <input
            id="roomId"
            autoComplete="off"
            maxLength={ROOM_MAX}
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
            maxLength={ROOM_MAX}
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

/* --------------------------------------------------- simple confirmations */

const CONFIRM = {
  processing: {
    hook: useProcessMatchMutation,
    title: 'Mark as processing',
    icon: Hourglass,
    cta: 'Mark processing',
    text: 'Use this once the match has ended in-game and you are checking results. Next, enter the standings in Results & payouts.',
    done: 'Match moved to processing. Enter results next.'
  },
  complete: {
    hook: useCompleteMatchMutation,
    title: 'Complete match',
    icon: CheckCheck,
    cta: 'Mark completed',
    text: 'Only complete the match after the results are final. This cannot be undone.',
    done: 'Match completed.'
  },
  cancel: {
    hook: useCancelMatchMutation,
    title: 'Cancel match',
    icon: Ban,
    cta: 'Yes, cancel match',
    danger: true,
    text: 'The lobby closes and nobody else can register. This cannot be undone.',
    note: 'Entry fees are not refunded automatically — issue refunds for each registration from Results & payouts.',
    done: 'Match cancelled.'
  }
};

export function ConfirmActionDialog({ action, match, open, onClose, onDone }) {
  const cfg = CONFIRM[action] ?? CONFIRM.processing;
  const [submit, { isLoading, error }] = useAction(cfg.hook, onDone);
  const Icon = cfg.icon;
  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={isLoading}
      title={cfg.title}
      icon={Icon}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isLoading}>
            Keep as is
          </Button>
          <Button onClick={() => submit(match._id, cfg.done)} disabled={isLoading}>
            {isLoading ? <Spinner /> : <Icon size={18} />} {cfg.cta}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <FormAlert title="That didn't work">{error.message}</FormAlert>}
        <p className="font-display text-xl leading-tight font-bold tracking-wide uppercase">{match.title}</p>
        <p className="text-sm text-muted">{cfg.text}</p>
        {cfg.note && match.filledSlots > 0 && (
          <FormAlert tone="warn" title={`${match.filledSlots} registered`}>
            {cfg.note}
          </FormAlert>
        )}
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ edit */

/**
 * Only the name and schedule are editable. Fee, format and prizes stay fixed
 * once players can pay into the lobby, and the backend doesn't recompute the
 * prize pool on update.
 */
export function EditMatchDialog({ match, open, onClose, onDone }) {
  const [title, setTitle] = useState(match.title ?? '');
  const [close, setClose] = useState(toLocalInput(match.registrationClose));
  const [start, setStart] = useState(toLocalInput(match.matchStart));
  const [touched, setTouched] = useState(false);
  const [submit, { isLoading, error }] = useAction(useUpdateMatchMutation, onDone);

  const closeIso = fromLocalInput(close);
  const startIso = fromLocalInput(start);
  const errs = {
    title: !title.trim() ? 'Enter a name.' : title.trim().length > TITLE_MAX ? `Keep it under ${TITLE_MAX} characters.` : null,
    close: !closeIso ? 'Set when registration closes.' : null,
    start: !startIso ? 'Set the start time.' : closeIso && new Date(startIso) <= new Date(closeIso) ? 'Must be after registration closes.' : null
  };
  const show = (k) => (touched ? errs[k] : null);

  const onSubmit = (e) => {
    e.preventDefault();
    setTouched(true);
    if (errs.title || errs.close || errs.start) return;
    submit({ id: match._id, title: title.trim(), registrationClose: closeIso, matchStart: startIso }, 'Match details saved.');
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={isLoading}
      title="Edit match"
      icon={Pencil}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isLoading}>
            Discard
          </Button>
          <Button type="submit" form="edit-match" disabled={isLoading}>
            {isLoading ? <Spinner /> : <Pencil size={18} />} Save changes
          </Button>
        </>
      }
    >
      <form id="edit-match" onSubmit={onSubmit} noValidate className="space-y-4">
        {error && <FormAlert title="Couldn't save">{error.message}</FormAlert>}
        <Field id="edit-title" label="Match name" error={show('title')}>
          <input
            id="edit-title"
            maxLength={TITLE_MAX}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={controlCls(show('title'))}
            {...describedBy('edit-title', show('title'))}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="edit-close" label="Registration closes" error={show('close')}>
            <input
              id="edit-close"
              type="datetime-local"
              value={close}
              onChange={(e) => setClose(e.target.value)}
              className={controlCls(show('close'))}
              {...describedBy('edit-close', show('close'))}
            />
          </Field>
          <Field id="edit-start" label="Match starts" error={show('start')}>
            <input
              id="edit-start"
              type="datetime-local"
              min={close || undefined}
              value={start}
              onChange={(e) => setStart(e.target.value)}
              className={controlCls(show('start'))}
              {...describedBy('edit-start', show('start'))}
            />
          </Field>
        </div>
        <p className="text-xs text-muted">Entry fee, format and prizes are locked once a match is created.</p>
      </form>
    </Modal>
  );
}

/* ---------------------------------------------------------------- resend */

export function ResendRoomDialog({ match, registrationIds, open, onClose, onDone }) {
  const [submit, { isLoading, error }] = useAction(useResendRoomDetailsMutation, (msg, res) =>
    onDone(`Room details queued for ${res?.notifiedCount ?? registrationIds.length} team(s).`)
  );
  const count = registrationIds.length;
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
          <Button onClick={() => submit({ id: match._id, registrationIds }, '')} disabled={isLoading || count === 0}>
            {isLoading ? <Spinner /> : <Send size={18} />} Send to {count}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <FormAlert title="Couldn't send">{error.message}</FormAlert>}
        <p className="text-sm text-muted">
          The current room ID and password go out again on Telegram to the {count} selected team{count === 1 ? '' : 's'}. Use it
          when a player says they never got the message.
        </p>
      </div>
    </Modal>
  );
}
