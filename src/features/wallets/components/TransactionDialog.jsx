import { ArrowDownLeft, ArrowUpRight, ExternalLink, ReceiptText, Undo2 } from 'lucide-react';
import { Link } from 'react-router-dom';

import Modal from '@/features/admin/components/Modal';
import { ErrorState, LoadingState } from '@/features/admin/components/States';
import { formatDateTime } from '@/features/matches/utils/format';
import Button from '@/shared/components/ui/Button';

import { useGetTransactionQuery } from '../api/walletsApi';
import { ACCOUNT_LABEL, entryChange, EVENT_LABEL, money, ownerLabel, signedMoney, walletName } from '../utils/wallet.util';

const REF_LABEL = { Payment: 'Deposit', Withdrawal: 'Withdrawal', Match: 'Match', Registration: 'Registration', Leaderboard: 'Leaderboard team', Referral: 'Referral', User: 'Player', Settlement: 'Razorpay settlement' };

/**
 * One ledger transaction (GET /app/transaction/:id): every entry with its
 * wallet, debit / credit and what it did to that wallet's balance.
 */
export default function TransactionDialog({ id, onClose, onOpenWallet }) {
  return (
    <Modal
      open={Boolean(id)}
      onClose={onClose}
      title="Ledger transaction"
      icon={ReceiptText}
      size="max-w-2xl"
      footer={
        <Button variant="ghost" onClick={onClose}>
          Close
        </Button>
      }
    >
      <TransactionView id={id} onOpenWallet={onOpenWallet} />
    </Modal>
  );
}

/** Where a transaction's reference can be opened in the admin panel. */
const refLink = (tx) =>
  tx.refType === 'Match'
    ? { to: `/admin/matches/${tx.refId}`, label: 'Open match' }
    : tx.refType === 'Payment'
      ? { to: `/admin/payments?id=${tx.refId}`, label: 'Open deposit' }
      : tx.refType === 'Withdrawal'
        ? { to: `/admin/withdrawals?status=all&id=${tx.refId}`, label: 'Open withdrawal' }
        : tx.refType === 'Settlement'
          ? { to: '/admin/settlements', label: 'Open settlements' }
          : null;

/** The transaction itself (loading / error / body), for a dialog or a side panel. */
export function TransactionView({ id, onOpenWallet }) {
  const { data: tx, error, isLoading, refetch } = useGetTransactionQuery(id, { skip: !id });
  const link = tx ? refLink(tx) : null;

  return (
    <>
      {isLoading ? (
        <LoadingState label="Loading" className="py-10" />
      ) : error ? (
        <ErrorState error={error} onRetry={refetch} className="py-8" />
      ) : tx ? (
        <div className="space-y-4 text-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-display text-xs font-bold tracking-[0.2em] text-brand uppercase">
                {EVENT_LABEL[tx.transactionEvent] ?? tx.transactionEvent}
              </p>
              <p className="mt-0.5 break-words text-fg">{tx.description}</p>
              <p className="mt-1 text-xs text-muted">{formatDateTime(tx.createdAt)}</p>
            </div>
            <p className="font-display text-3xl leading-none font-extrabold tabular-nums">{money(tx.amount)}</p>
          </div>

          {(tx.reversalOf || tx.reversedBy) && (
            <p className="flex items-start gap-2 border-l-2 border-warn bg-warn/10 px-3 py-2 text-[0.8125rem]">
              <Undo2 size={15} className="mt-0.5 shrink-0 text-warn" />
              {tx.reversalOf
                ? 'This transaction reverses an earlier one.'
                : `Reversed on ${formatDateTime(tx.reversedBy.createdAt)}: ${tx.reversedBy.description}`}
            </p>
          )}

          <div className="overflow-hidden border border-line">
            <table className="w-full text-left text-[0.8125rem]">
              <thead className="bg-surface-2 font-display text-[0.6875rem] tracking-widest text-muted uppercase">
                <tr>
                  <th className="px-3 py-2 font-bold">Wallet</th>
                  <th className="px-3 py-2 font-bold">Side</th>
                  <th className="px-3 py-2 text-right font-bold">Amount</th>
                  <th className="px-3 py-2 text-right font-bold">Balance effect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line tabular-nums">
                {(tx.entries ?? []).map((e, i) => {
                  const w = typeof e.walletId === 'object' && e.walletId ? e.walletId : null;
                  const change = w ? entryChange(e, w.accountType) : null;
                  return (
                    <tr key={i}>
                      <td className="px-3 py-2">
                        {w && onOpenWallet ? (
                          <button type="button" onClick={() => onOpenWallet(w._id)} className="text-left font-semibold hover:text-brand">
                            {walletName(w)}
                          </button>
                        ) : (
                          <span className="font-semibold">{w ? walletName(w) : 'Wallet'}</span>
                        )}
                        <span className="block text-[0.6875rem] text-muted">
                          {w ? `${ownerLabel(w)} · ${ACCOUNT_LABEL[w.accountType] ?? w.accountType}` : String(e.walletId)}
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        <span className={`inline-flex items-center gap-1 text-xs font-semibold uppercase ${e.type === 'debit' ? 'text-muted' : 'text-fg'}`}>
                          {e.type === 'debit' ? <ArrowUpRight size={13} /> : <ArrowDownLeft size={13} />} {e.type}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right">{money(e.amount)}</td>
                      <td className={`px-3 py-2 text-right font-semibold ${change > 0 ? 'text-up' : change < 0 ? 'text-brand' : ''}`}>
                        {change === null ? '—' : signedMoney(change)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <dl className="grid gap-x-6 gap-y-1 text-xs sm:grid-cols-2">
            <Meta label="Linked to" value={`${REF_LABEL[tx.refType] ?? tx.refType} · ${tx.refId}`} />
            <Meta label="Transaction id" value={tx._id} />
            {Object.entries(tx.meta ?? {})
              .filter(([, v]) => v !== null && typeof v !== 'object')
              .slice(0, 8)
              .map(([k, v]) => (
                <Meta key={k} label={k} value={String(v)} />
              ))}
          </dl>
          {link && (
            <Link to={link.to} className="inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-brand">
              {link.label} <ExternalLink size={12} />
            </Link>
          )}
        </div>
      ) : null}
    </>
  );
}

function Meta({ label, value }) {
  return (
    <div className="flex min-w-0 justify-between gap-3 border-b border-line/60 py-1">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd className="min-w-0 truncate font-mono" title={value}>
        {value}
      </dd>
    </div>
  );
}
