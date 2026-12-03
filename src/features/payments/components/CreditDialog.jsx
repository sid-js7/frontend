import { Loader2, WalletCards } from 'lucide-react';

import Modal from '@/features/admin/components/Modal';
import FormAlert from '@/features/auth/components/FormAlert';
import { formatINR } from '@/features/matches/utils/format';
import Button from '@/shared/components/ui/Button';

import { useCreditPaymentLinkMutation } from '../api/paymentsApi';

/**
 * Confirms a manual credit of a paid Razorpay link. The server re-checks the
 * link with Razorpay and refuses anything that doesn't match our own pending
 * deposit, so this can't credit more than the player paid.
 */
export default function CreditDialog({ link, open, onClose, onDone }) {
  const [credit, { isLoading, error }] = useCreditPaymentLinkMutation();
  const telegramId = link.notes?.telegramId;

  const submit = async () => {
    const startedAt = Date.now();
    try {
      const res = await credit(link.id).unwrap();
      onDone(res, startedAt);
    } catch {
      /* shown below */
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={isLoading}
      title="Credit deposit"
      icon={WalletCards}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={isLoading}>
            {isLoading ? <Loader2 size={18} className="animate-spin" /> : <WalletCards size={18} />} Credit {formatINR(link.amount)}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <FormAlert title="Couldn't credit this payment">{error.message}</FormAlert>}
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm">
          <dt className="text-muted">Amount</dt>
          <dd className="font-semibold tabular-nums">{formatINR(link.amount)}</dd>
          <dt className="text-muted">Player (Telegram)</dt>
          <dd className="font-mono break-all">{telegramId || '—'}</dd>
          <dt className="text-muted">Our reference</dt>
          <dd className="font-mono break-all">{link.reference_id || '—'}</dd>
        </dl>
        <p className="text-sm text-muted">
          The server checks the link with Razorpay again, matches it to the player&apos;s pending deposit and then credits their cash
          wallet, records the gateway fee, and sends them a Telegram message. A first deposit also releases their referrer&apos;s
          reward.
        </p>
        <FormAlert tone="info" title="Safe to repeat">
          If this deposit was already credited (for example the webhook arrived late), nothing is credited twice — you&apos;ll see
          when it was credited instead.
        </FormAlert>
      </div>
    </Modal>
  );
}
