import { Loader2, ShieldCheck, UserX } from 'lucide-react';
import { useState } from 'react';

import { Field } from '@/features/admin/components/form';
import Modal from '@/features/admin/components/Modal';
import { controlCls, describedBy } from '@/features/admin/utils/formStyles';
import FormAlert from '@/features/auth/components/FormAlert';
import Button from '@/shared/components/ui/Button';

import { useBanPlayerMutation, useUnbanPlayerMutation } from '../api/playersApi';
import { BAN_REASON_MAX, BAN_REASON_MIN, playerName } from '../utils/player.util';

const Spinner = () => <Loader2 size={18} className="animate-spin" />;

const Who = ({ player }) => (
  <p className="font-display text-xl leading-tight font-bold tracking-wide break-words uppercase">
    {playerName(player) ?? 'Player'}
    <span className="ml-2 font-mono text-sm font-normal tracking-normal text-muted normal-case">TG {player.telegramId}</span>
  </p>
);

/** POST /app/user/:id/ban — reason required (3–255), sent to the player on Telegram. */
export function BanDialog({ player, open, onClose, onDone }) {
  const [reason, setReason] = useState('');
  const [ban, { isLoading, error }] = useBanPlayerMutation();
  const text = reason.trim();
  const problem =
    text.length > BAN_REASON_MAX
      ? `Keep it under ${BAN_REASON_MAX} characters.`
      : text.length > 0 && text.length < BAN_REASON_MIN
        ? `At least ${BAN_REASON_MIN} characters.`
        : null;

  const submit = async () => {
    try {
      await ban({ id: player._id, reason: text }).unwrap();
      onDone({ tone: 'ok', text: `${playerName(player) ?? 'Player'} is banned. They were told on Telegram.` });
    } catch {
      /* shown below */
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={isLoading}
      title="Ban player"
      icon={UserX}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isLoading}>
            Keep access
          </Button>
          <Button onClick={submit} disabled={isLoading || Boolean(problem) || text.length < BAN_REASON_MIN}>
            {isLoading ? <Spinner /> : <UserX size={18} />} Ban player
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <FormAlert title="Couldn’t ban the player">{error.message}</FormAlert>}
        <Who player={player} />
        <p className="text-sm text-muted">
          The bot refuses every request from them until they are unbanned: no new matches, no deposits. Their balances and
          history stay as they are, and you can unban them any time.
        </p>
        <Field id="ban-reason" label="Reason" error={problem} hint="Sent to the player on Telegram and saved in their activity log.">
          <textarea
            id="ban-reason"
            rows={3}
            value={reason}
            maxLength={BAN_REASON_MAX + 50}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Teaming with another squad in match #214"
            className={`resize-y ${controlCls(problem)}`}
            {...describedBy('ban-reason', problem, true)}
          />
        </Field>
      </div>
    </Modal>
  );
}

/** POST /app/user/:id/unban */
export function UnbanDialog({ player, open, onClose, onDone }) {
  const [unban, { isLoading, error }] = useUnbanPlayerMutation();

  const submit = async () => {
    try {
      await unban({ id: player._id }).unwrap();
      onDone({ tone: 'ok', text: `${playerName(player) ?? 'Player'} can use the bot again. They were told on Telegram.` });
    } catch {
      /* shown below */
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={isLoading}
      title="Unban player"
      icon={ShieldCheck}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isLoading}>
            Keep banned
          </Button>
          <Button onClick={submit} disabled={isLoading}>
            {isLoading ? <Spinner /> : <ShieldCheck size={18} />} Unban
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <FormAlert title="Couldn’t unban the player">{error.message}</FormAlert>}
        <Who player={player} />
        {player.banReason && (
          <p className="border-l-2 border-brand bg-brand/5 px-3 py-2 text-sm">
            <span className="text-muted">Banned for:</span> {player.banReason}
          </p>
        )}
        <p className="text-sm text-muted">They can join matches and deposit again straight away.</p>
      </div>
    </Modal>
  );
}
