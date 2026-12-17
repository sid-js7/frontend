import { Loader2, ShieldCheck, Snowflake, UserX } from 'lucide-react';
import { useState } from 'react';

import { Field } from '@/features/admin/components/form';
import Modal from '@/features/admin/components/Modal';
import { controlCls, describedBy } from '@/features/admin/utils/formStyles';
import FormAlert from '@/features/auth/components/FormAlert';
import { formatINR } from '@/features/matches/utils/format';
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

const plural = (n, word, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;

/** What the ban did to the player's money (the response's `freeze`), as lines and a one-line flash. */
function freezeSummary(freeze) {
  const entries = freeze?.refundedEntries ?? { count: 0, amount: 0 };
  const returned = freeze?.returnedWithdrawals ?? { count: 0, amount: 0 };
  const claimed = freeze?.claimedWithdrawals ?? 0;
  const lines = [
    entries.count > 0
      ? `${plural(entries.count, 'open-match entry', 'open-match entries')} refunded (${formatINR(entries.amount)}) to their wallets.`
      : 'No open-match entries to refund.',
    returned.count > 0
      ? `${plural(returned.count, 'withdrawal request')} returned (${formatINR(returned.amount)}) to their cash wallet.`
      : 'No unclaimed withdrawal requests to return.'
  ];
  const claimedText =
    claimed > 0
      ? `${plural(claimed, 'withdrawal was', 'withdrawals were')} already claimed by an admin and ${claimed === 1 ? 'stays' : 'stay'} with that admin: pay or reject ${claimed === 1 ? 'it' : 'them'} from Withdrawals.`
      : null;
  return { lines, claimed, claimedText };
}

/**
 * POST /app/user/:id/ban — reason required (3–255), sent to the player on
 * Telegram. The ban also freezes their money; the dialog then shows what was
 * refunded and returned before closing.
 */
export function BanDialog({ player, open, onClose, onDone }) {
  const [reason, setReason] = useState('');
  const [ban, { isLoading, error }] = useBanPlayerMutation();
  // The freeze summary once banned: the dialog stays open to show it.
  const [result, setResult] = useState(null);
  const text = reason.trim();
  const problem =
    text.length > BAN_REASON_MAX
      ? `Keep it under ${BAN_REASON_MAX} characters.`
      : text.length > 0 && text.length < BAN_REASON_MIN
        ? `At least ${BAN_REASON_MIN} characters.`
        : null;

  const submit = async () => {
    try {
      const res = await ban({ id: player._id, reason: text }).unwrap();
      setResult(freezeSummary(res?.freeze));
    } catch {
      /* shown below */
    }
  };

  if (result) {
    const finish = () =>
      onDone({
        tone: result.claimed > 0 ? 'warn' : 'ok',
        text: [`${playerName(player) ?? 'Player'} is banned and told on Telegram.`, ...result.lines, result.claimedText].filter(Boolean).join(' ')
      });
    return (
      <Modal
        open={open}
        onClose={finish}
        title="Player banned"
        icon={Snowflake}
        footer={<Button onClick={finish}>Done</Button>}
      >
        <div className="space-y-4">
          <Who player={player} />
          <p className="text-sm text-muted">The bot now refuses them. Their money is frozen:</p>
          <ul className="space-y-1.5 text-sm">
            {result.lines.map((line) => (
              <li key={line} className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rotate-45 bg-brand" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
          {result.claimedText && (
            <FormAlert tone="warn" title="Claimed withdrawals not returned">
              {result.claimedText}
            </FormAlert>
          )}
          <p className="text-xs text-muted">Their balance stays in their wallets; unbanning lets them use it again.</p>
        </div>
      </Modal>
    );
  }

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
          The bot refuses every request from them until they are unbanned: no new matches, no deposits. Their money is frozen in
          the same step:
        </p>
        <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
          <li>their teams in matches that haven’t started are cancelled and refunded;</li>
          <li>their withdrawal requests nobody has claimed yet go back to their cash wallet;</li>
          <li>teams in live or processing matches stay (disqualify them on the leaderboard if needed).</li>
        </ul>
        <FormAlert tone="warn" title="Claimed withdrawals stay claimed">
          A withdrawal an admin has already claimed is not returned: it stays with that admin to pay or reject.
        </FormAlert>
        <p className="text-sm text-muted">Their balance stays in their wallets, and you can unban them any time.</p>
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
