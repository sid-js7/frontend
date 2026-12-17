import { BadgeCheck, Banknote, Loader2, XCircle } from 'lucide-react';
import { useState } from 'react';

import Modal from '@/features/admin/components/Modal';
import FormAlert from '@/features/auth/components/FormAlert';
import { formatINR } from '@/features/matches/utils/format';
import Button from '@/shared/components/ui/Button';

import { useSettleTeamMutation } from '../api/leaderboardApi';
import { payoutOf, teamLabel } from '../utils/leaderboard.util';

/**
 * Confirms and pays one or more teams. The API settles one team per call, so
 * "pay all" runs them in rank order and stops at the first failure — the
 * teams already paid stay paid, and the error says which one failed.
 */
export default function PayDialog({ matchId, teams, open, onClose, onDone }) {
  const [settle] = useSettleTeamMutation();
  const [state, setState] = useState({ running: false, paid: [], failed: null });
  const total = teams.reduce((s, t) => s + payoutOf(t), 0);
  const cash = teams.reduce((s, t) => s + (t.cashWin ?? 0), 0);
  const bonus = teams.reduce((s, t) => s + (t.bonusWin ?? 0), 0);
  const single = teams.length === 1;
  const finished = !state.running && (state.paid.length > 0 || state.failed);

  // Teams whose winnings message couldn't be queued (the money is paid either way).
  const [unnotified, setUnnotified] = useState([]);
  const notice = (names) =>
    names.length ? ` The Telegram winnings message couldn’t be queued for ${names.join(', ')} — let them know yourself.` : '';

  const run = async () => {
    const paid = [];
    const quiet = [];
    setState({ running: true, paid, failed: null });
    for (const team of teams) {
      try {
        const res = await settle({ id: team._id, matchId }).unwrap();
        paid.push(team._id);
        if (res?.notificationSent === false) quiet.push(teamLabel(team));
        setUnnotified([...quiet]);
        setState({ running: true, paid: [...paid], failed: null });
      } catch (err) {
        setState({ running: false, paid: [...paid], failed: { team, message: err?.message ?? 'Payment failed.' } });
        return;
      }
    }
    setState({ running: false, paid, failed: null });
    const amount = teams.reduce((s, t) => s + payoutOf(t), 0);
    const text = single ? `Paid ${formatINR(amount)} to ${teamLabel(teams[0])}.` : `Paid ${paid.length} teams ${formatINR(amount)} in total.`;
    onDone({ tone: quiet.length ? 'warn' : 'ok', text: text + notice(quiet) });
  };

  const closeAfterFailure = () => {
    const paidTotal = teams.filter((t) => state.paid.includes(t._id)).reduce((s, t) => s + payoutOf(t), 0);
    if (state.paid.length)
      onDone({
        tone: 'warn',
        text: `Paid ${state.paid.length} team(s) ${formatINR(paidTotal)}, then stopped: ${state.failed.message}${notice(unnotified)}`
      });
    else onClose();
  };

  return (
    <Modal
      open={open}
      onClose={state.failed ? closeAfterFailure : onClose}
      busy={state.running}
      dismissible={!state.running}
      title={single ? 'Pay winnings' : `Pay ${teams.length} winners`}
      icon={Banknote}
      footer={
        state.failed ? (
          <Button onClick={closeAfterFailure}>Close</Button>
        ) : (
          <>
            <Button variant="ghost" onClick={onClose} disabled={state.running}>
              Not now
            </Button>
            <Button onClick={run} disabled={state.running || finished || teams.length === 0}>
              {state.running ? <Loader2 size={18} className="animate-spin" /> : <Banknote size={18} />}
              {state.running ? `Paying ${state.paid.length + 1} of ${teams.length}…` : `Pay ${formatINR(total)}`}
            </Button>
          </>
        )
      }
    >
      <div className="space-y-4">
        {state.failed && (
          <FormAlert title={`Stopped at ${teamLabel(state.failed.team)}`}>
            {state.failed.message}
            {state.paid.length > 0 && ` The ${state.paid.length} team(s) before it were paid.`}
          </FormAlert>
        )}

        <ul className="max-h-72 divide-y divide-line overflow-y-auto border border-line">
          {teams.map((t) => {
            const paid = state.paid.includes(t._id);
            const failed = state.failed?.team._id === t._id;
            return (
              <li key={t._id} className="flex items-center gap-3 px-3 py-2.5">
                <span className="grid h-8 w-8 shrink-0 -skew-x-6 place-items-center bg-surface-2 font-display text-base font-bold">
                  {t.rank}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-display text-base leading-tight font-bold tracking-wide uppercase">{teamLabel(t)}</span>
                  <span className="block text-xs text-muted">
                    {[t.cashWin > 0 && `${formatINR(t.cashWin)} cash`, t.bonusWin > 0 && `${formatINR(t.bonusWin)} bonus`]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </span>
                {paid ? (
                  <BadgeCheck size={18} className="shrink-0 text-up" aria-label="Paid" />
                ) : failed ? (
                  <XCircle size={18} className="shrink-0 text-brand" aria-label="Failed" />
                ) : (
                  <span className="shrink-0 font-semibold text-gold tabular-nums">{formatINR(payoutOf(t))}</span>
                )}
              </li>
            );
          })}
        </ul>

        {!state.failed && (
          <>
            <p className="text-sm text-muted">
              {formatINR(cash)} goes to cash wallets{bonus > 0 && ` and ${formatINR(bonus)} to bonus wallets`}, from this
              match&apos;s prize pool. Each winner gets a Telegram message with their rank and winnings.
            </p>
            <FormAlert tone="warn" title="Results lock once paid">
              A paid team&apos;s rank and kills can&apos;t be changed afterwards, and the payment can&apos;t be undone here. Once
              any team is paid, the match can no longer be voided: disqualify any cheating team first.
            </FormAlert>
          </>
        )}
      </div>
    </Modal>
  );
}
