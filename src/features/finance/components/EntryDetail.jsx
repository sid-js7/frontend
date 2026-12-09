import { Ban, Loader2 } from 'lucide-react';
import { useState } from 'react';

import { Field } from '@/features/admin/components/form';
import Modal from '@/features/admin/components/Modal';
import { ErrorState, LoadingState } from '@/features/admin/components/States';
import { controlCls, describedBy } from '@/features/admin/utils/formStyles';
import FormAlert from '@/features/auth/components/FormAlert';
import { formatDateTime } from '@/features/matches/utils/format';
import { money } from '@/features/wallets/utils/wallet.util';
import Button from '@/shared/components/ui/Button';

import { useGetFinanceEntryQuery, useVoidFinanceEntryMutation } from '../api/financeApi';
import { ENTRY_TYPE, EXPENSE_CATEGORY, FINANCE_LIMITS, PAID_FROM, staffName } from '../config/finance.config';
import { EntryStatus } from './FinanceParts';

/** One entry, and voiding it (posts its ledger legs swapped). */
export default function EntryDetail({ id, open, onClose, onVoided }) {
  const { data: e, error, isLoading, refetch } = useGetFinanceEntryQuery(id);
  const [voiding, setVoiding] = useState(false);
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);
  const [voidEntry, voidState] = useVoidFinanceEntryMutation();

  const reasonErr =
    reason.trim().length < 3
      ? 'Say why it is voided (at least 3 characters).'
      : reason.trim().length > FINANCE_LIMITS.voidReasonMax
        ? `Keep it under ${FINANCE_LIMITS.voidReasonMax} characters.`
        : null;

  const submitVoid = async () => {
    setTouched(true);
    if (reasonErr) return;
    try {
      await voidEntry({ id, reason: reason.trim() }).unwrap();
      onVoided(e);
    } catch {
      /* shown below */
    }
  };

  const cfg = e ? ENTRY_TYPE[e.type] : null;
  const posted = e?.status === 'posted';

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={voidState.isLoading}
      title={cfg ? cfg.long : 'Finance entry'}
      icon={cfg?.icon}
      footer={
        e && posted ? (
          voiding ? (
            <>
              <Button variant="ghost" onClick={() => setVoiding(false)} disabled={voidState.isLoading}>
                Keep it
              </Button>
              <Button onClick={submitVoid} disabled={voidState.isLoading}>
                {voidState.isLoading ? <Loader2 size={18} className="animate-spin" /> : <Ban size={18} />} Void entry
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" onClick={onClose}>
                Close
              </Button>
              <Button variant="outline" onClick={() => setVoiding(true)}>
                <Ban size={16} /> Void…
              </Button>
            </>
          )
        ) : (
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        )
      }
    >
      {isLoading ? (
        <LoadingState label="Loading entry" />
      ) : error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : e ? (
        <div className="space-y-4 text-sm">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <p className={`font-display text-4xl leading-none font-extrabold tabular-nums ${posted ? cfg.tone : 'text-muted line-through'}`}>
              {cfg.sign > 0 ? '+' : '−'}
              {money(e.amount)}
            </p>
            <EntryStatus status={e.status} />
          </div>

          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5">
            <dt className="text-muted">Money moved</dt>
            <dd>{formatDateTime(e.occurredOn)}</dd>
            {e.type === 'expense' && (
              <>
                <dt className="text-muted">Category</dt>
                <dd>{EXPENSE_CATEGORY[e.category] ?? e.category}</dd>
                <dt className="text-muted">Paid from</dt>
                <dd>{PAID_FROM[e.paidFrom]?.label ?? e.paidFrom}</dd>
              </>
            )}
            <dt className="text-muted">Reference</dt>
            <dd className="font-mono break-all">{e.reference || '—'}</dd>
            {e.note && (
              <>
                <dt className="text-muted">Note</dt>
                <dd className="break-words">{e.note}</dd>
              </>
            )}
            <dt className="text-muted">Recorded</dt>
            <dd>
              {formatDateTime(e.createdAt)} by {staffName(e.createdBy)}
            </dd>
            {e.shortfallAcknowledged && (
              <>
                <dt className="text-muted">Above free cash</dt>
                <dd className="text-warn">Recorded on purpose above the free cash</dd>
              </>
            )}
            <dt className="text-muted">Ledger</dt>
            <dd className="font-mono text-xs break-all text-muted">{e.transactionId || '—'}</dd>
          </dl>

          {!posted && (
            <div className="border-l-2 border-line bg-surface-2 px-3 py-2">
              <p className="font-semibold">
                Voided {formatDateTime(e.voidedAt)} by {staffName(e.voidedBy)}
              </p>
              {e.voidReason && <p className="mt-0.5 break-words text-muted">{e.voidReason}</p>}
              {e.reversalTransactionId && <p className="mt-1 font-mono text-xs break-all text-muted">Reversal {e.reversalTransactionId}</p>}
            </div>
          )}

          {posted && voiding && (
            <div className="space-y-3 border-t border-line pt-4">
              {voidState.error && <FormAlert title="Couldn’t void it">{voidState.error.message}</FormAlert>}
              <FormAlert tone="warn" title="Voiding reverses the money">
                Its ledger transaction is reversed and the entry stays in the list as voided. If it was only entered wrongly, record
                it again correctly afterwards.
              </FormAlert>
              <Field id="void-reason" label="Reason" error={touched ? reasonErr : null}>
                <textarea
                  id="void-reason"
                  rows={2}
                  autoFocus
                  value={reason}
                  maxLength={FINANCE_LIMITS.voidReasonMax + 20}
                  onChange={(ev) => setReason(ev.target.value)}
                  placeholder="e.g. Wrong amount, typed 50,000 instead of 5,000"
                  className={`resize-y ${controlCls(touched && reasonErr)}`}
                  {...describedBy('void-reason', touched ? reasonErr : null)}
                />
              </Field>
            </div>
          )}
        </div>
      ) : null}
    </Modal>
  );
}
