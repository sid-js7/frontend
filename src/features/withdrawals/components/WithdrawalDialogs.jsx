import { Ban, CheckCheck, Loader2 } from 'lucide-react';
import { useState } from 'react';

import { Field } from '@/features/admin/components/form';
import Modal from '@/features/admin/components/Modal';
import { controlCls, describedBy } from '@/features/admin/utils/formStyles';
import FormAlert from '@/features/auth/components/FormAlert';
import { money } from '@/features/wallets/utils/wallet.util';
import Button from '@/shared/components/ui/Button';

import { useMarkWithdrawalPaidMutation, useRejectWithdrawalMutation } from '../api/withdrawalsApi';
import { localInputValue, NOTE_MAX, REASON_MAX, REASON_MIN, UTR_REGEX } from '../config/withdrawal.config';

const Spinner = () => <Loader2 size={18} className="animate-spin" />;

/** Extra line for refusals the backend tags with a reason. */
const HINT = {
  DUPLICATE_UTR: 'Each bank transfer can settle only one withdrawal. Check you copied the reference of this transfer.',
  PLATFORM_CASH_LOW: 'Deposits stay in gateway cash until Razorpay settles them to the bank. Wait for the next settlement (check Settlements), or record money you added to the business account as owner capital, then try again.',
  PLAYER_BANNED: 'Reject it, or unban the player first.'
};
const hintOf = (error) => error?.details?.map((d) => HINT[d?.reason]).find(Boolean);

function Amount({ w }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border border-line bg-bg px-3 py-2">
      <span className="font-display text-3xl leading-none font-extrabold tabular-nums">{money(w.amount)}</span>
      <span className="min-w-0 text-right">
        <span className="block truncate font-mono text-sm" title={w.upi}>
          {w.upi}
        </span>
        {w.upiName && (
          <span className="block truncate text-xs text-muted" title={w.upiName}>
            {w.upiName}
          </span>
        )}
      </span>
    </div>
  );
}

/**
 * POST /app/withdrawal/:id/paid — after the money is sent. The amount
 * leaves payout hold, paid from the cash set aside at claim (platform cash
 * for one claimed before set-asides existed), and the player gets the UTR on
 * Telegram. Cannot be undone.
 */
export function MarkPaidDialog({ withdrawal: w, onClose, onDone }) {
  const [utr, setUtr] = useState('');
  const [paidAt, setPaidAt] = useState(() => localInputValue());
  const [note, setNote] = useState('');
  const [touched, setTouched] = useState(false);
  const [markPaid, { isLoading, error }] = useMarkWithdrawalPaidMutation();

  const code = utr.trim().toUpperCase();
  const utrError = code && !UTR_REGEX.test(code) ? 'The bank or UPI reference: 10 to 30 letters or digits, no spaces.' : null;
  const when = paidAt ? new Date(paidAt) : null;
  const [futureError, setFutureError] = useState(null);
  const whenError = !when || Number.isNaN(when.getTime())
    ? 'Pick when you sent it.'
    : when < new Date(w.createdAt)
      ? 'Can’t be before the request.'
      : futureError;
  const noteError = note.trim().length > NOTE_MAX ? `Keep it under ${NOTE_MAX} characters.` : null;
  const ok = UTR_REGEX.test(code) && !whenError && !noteError;

  const submit = async () => {
    setTouched(true);
    // The backend allows 5 minutes of clock skew.
    if (when && when.getTime() > Date.now() + 5 * 60_000) {
      setFutureError('Can’t be in the future.');
      return;
    }
    if (!ok) return;
    try {
      await markPaid({ id: w._id, utr: code, paidAt: when.toISOString(), note: note.trim() || undefined }).unwrap();
      onDone({ tone: 'ok', text: `${money(w.amount)} marked paid (UTR ${code}). The player was told on Telegram.` });
    } catch {
      /* shown below */
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      busy={isLoading}
      title="Mark withdrawal paid"
      icon={CheckCheck}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isLoading}>
            Not yet
          </Button>
          <Button onClick={submit} disabled={isLoading || (touched && !ok)}>
            {isLoading ? <Spinner /> : <CheckCheck size={18} />} Mark paid
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && (
          <FormAlert title="Couldn’t mark it paid">
            {error.message} {hintOf(error)}
          </FormAlert>
        )}
        <Amount w={w} />
        <p className="text-sm text-muted">
          Only do this after the money has left the business account. It is recorded in the ledger and the player is sent the
          reference. It cannot be undone.
        </p>
        <Field
          id="paid-utr"
          label="UTR / UPI reference"
          error={utrError ?? (touched && !code ? 'Paste the reference from your bank app.' : null)}
          hint="The 12-digit UPI RRN, or the IMPS / NEFT UTR."
        >
          <input
            id="paid-utr"
            value={utr}
            onChange={(e) => setUtr(e.target.value.replace(/\s+/g, ''))}
            maxLength={30}
            autoComplete="off"
            spellCheck={false}
            placeholder="e.g. 412345678901"
            className={`font-mono uppercase ${controlCls(utrError)}`}
            {...describedBy('paid-utr', utrError, true)}
          />
        </Field>
        <Field id="paid-at" label="Sent at" error={touched || paidAt ? whenError : null}>
          <input
            id="paid-at"
            type="datetime-local"
            value={paidAt}
            onChange={(e) => {
              setPaidAt(e.target.value);
              setFutureError(null);
            }}
            className={controlCls(whenError)}
            {...describedBy('paid-at', whenError)}
          />
        </Field>
        <Field id="paid-note" label="Note (optional)" error={noteError} hint="Only staff see this.">
          <textarea
            id="paid-note"
            rows={2}
            value={note}
            maxLength={NOTE_MAX + 50}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Paid from the HDFC account"
            className={`resize-y ${controlCls(noteError)}`}
            {...describedBy('paid-note', noteError, true)}
          />
        </Field>
      </div>
    </Modal>
  );
}

/** POST /app/withdrawal/:id/reject — the amount goes back to the player's cash; they see the reason. */
export function RejectWithdrawalDialog({ withdrawal: w, onClose, onDone }) {
  const [reason, setReason] = useState('');
  const [reject, { isLoading, error }] = useRejectWithdrawalMutation();
  const text = reason.trim();
  const problem =
    text.length > REASON_MAX
      ? `Keep it under ${REASON_MAX} characters.`
      : text.length > 0 && text.length < REASON_MIN
        ? `At least ${REASON_MIN} characters.`
        : null;

  const submit = async () => {
    try {
      await reject({ id: w._id, reason: text }).unwrap();
      onDone({ tone: 'ok', text: `Withdrawal rejected. ${money(w.amount)} is back in the player’s cash wallet and they were told why.` });
    } catch {
      /* shown below */
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      busy={isLoading}
      title="Reject withdrawal"
      icon={Ban}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isLoading}>
            Keep it
          </Button>
          <Button onClick={submit} disabled={isLoading || Boolean(problem) || text.length < REASON_MIN}>
            {isLoading ? <Spinner /> : <Ban size={18} />} Reject & refund
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && (
          <FormAlert title="Couldn’t reject it">
            {error.message} {hintOf(error)}
          </FormAlert>
        )}
        <Amount w={w} />
        <p className="text-sm text-muted">
          Nothing is sent. The amount goes straight back to the player’s cash wallet, and they can request again. Don’t reject one
          you have already paid: mark it paid instead.
        </p>
        <Field id="reject-reason" label="Reason" error={problem} hint="Sent to the player on Telegram.">
          <textarea
            id="reject-reason"
            rows={3}
            value={reason}
            maxLength={REASON_MAX + 50}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. The UPI ID is not in your name. Update it and request again."
            className={`resize-y ${controlCls(problem)}`}
            {...describedBy('reject-reason', problem, true)}
          />
        </Field>
      </div>
    </Modal>
  );
}
