import { BadgeCheck, Ban, Loader2 } from 'lucide-react';
import { useState } from 'react';

import { Field } from '@/features/admin/components/form';
import Modal from '@/features/admin/components/Modal';
import { controlCls, describedBy } from '@/features/admin/utils/formStyles';
import FormAlert from '@/features/auth/components/FormAlert';
import { formatINR } from '@/features/matches/utils/format';
import Button from '@/shared/components/ui/Button';

import { useResolveReviewMutation } from '../api/paymentsApi';
import { REVIEW_NOTE_MAX, REVIEW_NOTE_MIN, REVIEW_REFUSAL } from '../config/payment.config';

const COPY = {
  credit: {
    title: 'Credit deposit',
    icon: BadgeCheck,
    action: 'Credit',
    text: 'Razorpay is asked again first. The deposit is credited only if Razorpay now confirms a captured payment of the full amount; otherwise nothing changes.',
    placeholder: 'e.g. Payment was only authorised when flagged; captured now',
    hint: 'Saved on the deposit and in the audit log.',
    failed: 'Couldn’t credit the deposit'
  },
  reject: {
    title: 'Reject deposit',
    icon: Ban,
    action: 'Reject',
    text: 'Closes the deposit unpaid, for good: it can never be credited afterwards. Allowed only while Razorpay does not confirm the payment. If Razorpay took any money, refund it in Razorpay first.',
    placeholder: 'e.g. Only ₹50 of ₹100 was paid; refunded in Razorpay',
    hint: 'Sent to the player on Telegram as the reason, and saved on the deposit.',
    failed: 'Couldn’t reject the deposit'
  }
};

/**
 * POST /app/payment/:id/review — credit or reject a deposit held for manual
 * review. The note (3–300 characters) is required either way.
 */
export default function ReviewDialog({ payment, decision, open, onClose, onDone }) {
  const [note, setNote] = useState('');
  const [resolve, { isLoading, error }] = useResolveReviewMutation();
  const copy = COPY[decision];
  const text = note.trim();
  const fieldError = error?.details?.find((d) => d?.field === 'note')?.message;
  const problem =
    text.length > REVIEW_NOTE_MAX
      ? `Keep it under ${REVIEW_NOTE_MAX} characters.`
      : text.length > 0 && text.length < REVIEW_NOTE_MIN
        ? `At least ${REVIEW_NOTE_MIN} characters.`
        : (fieldError ?? null);
  const refusal = error?.details?.map((d) => REVIEW_REFUSAL[d?.reason]).find(Boolean);

  const submit = async () => {
    try {
      const res = await resolve({ id: payment._id, decision, note: text }).unwrap();
      const balance = res?.newBalance != null && res.outcome === 'credited' ? ` New cash balance: ${formatINR(res.newBalance)}.` : '';
      onDone({
        tone: 'ok',
        text: `${(res?.message ?? (decision === 'credit' ? 'Deposit credited' : 'Deposit rejected')).replace(/\.$/, '')}.${balance}`
      });
    } catch {
      /* shown below */
    }
  };

  const Icon = copy.icon;

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={isLoading}
      title={copy.title}
      icon={Icon}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isLoading}>
            Keep in review
          </Button>
          <Button onClick={submit} disabled={isLoading || Boolean(problem) || text.length < REVIEW_NOTE_MIN}>
            {isLoading ? <Loader2 size={18} className="animate-spin" /> : <Icon size={18} />} {copy.action}{' '}
            {formatINR(payment.amount)}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && !fieldError && (
          <FormAlert title={copy.failed}>
            {refusal && <p className="font-semibold text-fg">{refusal}</p>}
            <p className="mt-1 break-words">{error.message}</p>
          </FormAlert>
        )}
        <p className="font-display text-3xl leading-none font-extrabold tabular-nums">{formatINR(payment.amount)}</p>
        {payment.reviewReason && (
          <p className="border-l-2 border-warn bg-warn/10 px-3 py-2 text-sm">
            <span className="text-muted">Held because:</span> {payment.reviewReason}
          </p>
        )}
        <p className="text-sm text-muted">{copy.text}</p>
        <Field id="review-note" label="Note" error={problem} hint={copy.hint}>
          <textarea
            id="review-note"
            rows={3}
            value={note}
            maxLength={REVIEW_NOTE_MAX + 50}
            onChange={(e) => setNote(e.target.value)}
            placeholder={copy.placeholder}
            className={`resize-y ${controlCls(problem)}`}
            {...describedBy('review-note', problem, true)}
          />
        </Field>
      </div>
    </Modal>
  );
}
