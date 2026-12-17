import {
  AlertTriangle,
  ArrowUpFromLine,
  Ban,
  CheckCheck,
  Hand,
  Loader2,
  ReceiptText,
  RefreshCw,
  ShieldAlert,
  Undo2,
  User
} from 'lucide-react';
import { useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';

import Panel from '@/features/admin/components/Panel';
import { EmptyState, ErrorState, LoadingState } from '@/features/admin/components/States';
import { selectAdmin, selectIsSuperAdmin } from '@/features/auth/authSlice';
import { formatDateTime } from '@/features/matches/utils/format';
import { CopyText } from '@/features/payments/components/PaymentParts';
import { playerHandle, playerName } from '@/features/players/utils/player.util';
import { money } from '@/features/wallets/utils/wallet.util';

import { useClaimWithdrawalMutation, useGetWithdrawalQuery, useReleaseWithdrawalMutation } from '../api/withdrawalsApi';
import { age, isLate, RISK_FLAG, STATUS, staffName } from '../config/withdrawal.config';
import { MarkPaidDialog, RejectWithdrawalDialog } from './WithdrawalDialogs';
import WithdrawalStatus from './WithdrawalStatus';

const CLAIM_HINT = {
  PLATFORM_CASH_LOW: 'Deposits stay in gateway cash until Razorpay settles them to the bank. Wait for the next settlement (check Settlements), or record money you added to the business account as owner capital, then try again.',
  PLAYER_BANNED: 'Reject it, or unban the player first.'
};

/**
 * One withdrawal (GET /app/withdrawal/:id) and what you can do with it:
 * claim it, send the money by UPI, mark it paid with the UTR, or release /
 * reject it. Only the claimer or a super admin can finish a claimed one.
 */
export default function WithdrawalDetail({ withdrawalId, now, onFlash, className = '' }) {
  const { data: w, error, isLoading, isFetching, refetch } = useGetWithdrawalQuery(withdrawalId, { skip: !withdrawalId });
  const admin = useSelector(selectAdmin);
  const isSuper = useSelector(selectIsSuperAdmin);
  const [claim, claimState] = useClaimWithdrawalMutation();
  const [release, releaseState] = useReleaseWithdrawalMutation();
  const [dialog, setDialog] = useState(null);
  const [actionError, setActionError] = useState(null);

  if (!withdrawalId) {
    return (
      <section className={`hud flex items-center justify-center border border-line bg-surface ${className}`}>
        <EmptyState
          icon={ArrowUpFromLine}
          title="Pick a withdrawal"
          text="Claim one from the queue, send the money by UPI, then mark it paid with the bank reference."
        />
      </section>
    );
  }

  const run = async (fn, text) => {
    setActionError(null);
    try {
      await fn(withdrawalId).unwrap();
      onFlash({ tone: 'ok', text });
    } catch (e) {
      setActionError(e);
    }
  };
  const done = (flash) => {
    setDialog(null);
    onFlash(flash);
  };

  const user = w?.userId && typeof w.userId === 'object' ? w.userId : null;
  const myId = String(admin?._id ?? admin?.id ?? '');
  const claimerId = String(w?.claimedBy?._id ?? w?.claimedBy ?? '');
  const mine = Boolean(myId) && claimerId === myId;
  const canFinish = w?.status === 'processing' && (mine || isSuper);
  const late = w ? isLate(w, now) : false;
  const busy = claimState.isLoading || releaseState.isLoading;

  return (
    <Panel
      title="Withdrawal"
      icon={ArrowUpFromLine}
      className={className}
      bodyClassName="thin-scroll min-h-0 overscroll-contain overflow-y-auto p-4"
      right={
        <button
          type="button"
          onClick={refetch}
          disabled={isFetching}
          aria-label="Reload withdrawal"
          className="grid h-8 w-8 place-items-center border border-line text-muted hover:border-brand hover:text-brand disabled:opacity-40"
        >
          <RefreshCw size={14} className={isFetching ? 'animate-spin' : ''} />
        </button>
      }
    >
      {isLoading ? (
        <LoadingState label="Loading withdrawal" className="py-10" />
      ) : error ? (
        <ErrorState error={error} onRetry={refetch} className="py-8" />
      ) : w ? (
        <div className="space-y-4 text-[0.8125rem]">
          {/* Amount + status */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-display text-4xl leading-none font-extrabold tabular-nums">{money(w.amount)}</p>
              <p className={`mt-1 text-xs ${late ? 'font-semibold text-warn' : 'text-muted'}`}>
                Requested {formatDateTime(w.createdAt)}
                {['requested', 'processing'].includes(w.status) && ` · ${age(w.createdAt, now)} ago`}
                {late && ' · late'}
              </p>
            </div>
            <WithdrawalStatus status={w.status} />
          </div>
          <p className="text-xs text-muted">{STATUS[w.status]?.text}</p>

          {/* Pay to */}
          <div className="border border-line bg-bg px-3 py-2.5">
            <p className="text-[0.6875rem] tracking-wide text-muted uppercase">Pay to UPI</p>
            <p className="mt-0.5 font-display text-xl font-bold break-all">
              <CopyText value={w.upi} label="UPI id" wrap />
            </p>
            {/* Saved by the player with the UPI ID; compare with the payee name the UPI app shows. */}
            <p className="mt-2 text-[0.6875rem] tracking-wide text-muted uppercase">Name on UPI</p>
            {w.upiName ? (
              <p className="mt-0.5 font-semibold break-words">{w.upiName}</p>
            ) : (
              <p className="mt-0.5 text-xs text-warn">Not given. The player saved this UPI ID before names were asked for.</p>
            )}
            {w.upiChangedSinceRequest && (
              <p className="mt-1.5 flex items-start gap-1.5 text-xs text-warn">
                <AlertTriangle size={13} className="mt-0.5 shrink-0" />
                <span>
                  The player has changed their UPI since requesting
                  {user?.profile?.upi ? <> (now <span className="font-mono">{user.profile.upi}</span>)</> : ''}. This withdrawal still
                  goes to the UPI above.
                </span>
              </p>
            )}
          </div>

          {/* Risk flags */}
          {(w.riskFlags ?? []).length > 0 && (
            <div className="space-y-1 border-l-2 border-warn bg-warn/10 px-3 py-2">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-warn">
                <ShieldAlert size={14} /> Check before paying
              </p>
              <ul className="space-y-0.5 text-xs">
                {w.riskFlags.map((f) => (
                  <li key={f}>
                    <b>{RISK_FLAG[f]?.label ?? f}.</b> <span className="text-muted">{RISK_FLAG[f]?.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Player */}
          {user && (
            <Link
              to={`/admin/players?id=${user._id}`}
              className="flex items-center gap-3 border border-line bg-bg px-3 py-2 transition-colors hover:border-brand"
            >
              <User size={16} className="shrink-0 text-muted" />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className="truncate font-semibold">{playerName(user) ?? user.name ?? 'Player'}</span>
                  {user.isBanned && <span className="shrink-0 text-[0.625rem] font-bold text-brand uppercase">banned</span>}
                </span>
                <span className="block truncate text-[0.6875rem] text-muted">
                  {[playerHandle(user), `TG ${user.telegramId}`].filter(Boolean).join(' · ')}
                </span>
              </span>
              <span className="shrink-0 text-xs font-semibold text-muted">Open player</span>
            </Link>
          )}

          {/* Actions */}
          {actionError && (
            <p role="alert" className="flex items-start gap-2 border-l-2 border-brand bg-brand/10 px-3 py-2">
              <AlertTriangle size={15} className="mt-0.5 shrink-0 text-brand" />
              <span>
                {actionError.message} {actionError.details?.map((d) => CLAIM_HINT[d?.reason]).find(Boolean)}
              </span>
            </p>
          )}

          {w.status === 'requested' && (
            <Actions>
              <PrimaryBtn
                onClick={() => run(claim, 'Claimed, and the amount set aside from platform cash. Send the money by UPI, then mark it paid with the reference.')}
                disabled={busy}
                icon={claimState.isLoading ? Loader2 : Hand}
                spin={claimState.isLoading}
              >
                Claim to pay
              </PrimaryBtn>
              <SecondaryBtn onClick={() => setDialog('reject')} disabled={busy} icon={Ban} danger>
                Reject
              </SecondaryBtn>
              <Help>
                Claiming makes it yours so no one else pays it too, and sets the amount aside from platform cash. It is refused if the
                player is banned or platform cash can’t cover it.
              </Help>
            </Actions>
          )}

          {w.status === 'processing' &&
            (canFinish ? (
              <Actions>
                <ol className="w-full list-decimal space-y-0.5 pl-4 text-xs">
                  <li>
                    Send <b>{money(w.amount)}</b> to <span className="font-mono">{w.upi}</span> from the business account.
                  </li>
                  <li>
                    {w.upiName ? (
                      <>
                        Before you pay, check the payee name your UPI app shows matches <b>{w.upiName}</b>. If it does not, release
                        or reject it.
                      </>
                    ) : (
                      <>The player gave no name for this UPI ID: check the payee name your UPI app shows is theirs.</>
                    )}
                  </li>
                  <li>Copy the UPI reference (RRN) or UTR from the bank app.</li>
                  <li>Mark it paid with that reference.</li>
                </ol>
                <PrimaryBtn onClick={() => setDialog('paid')} disabled={busy} icon={CheckCheck}>
                  Mark paid
                </PrimaryBtn>
                <SecondaryBtn
                  onClick={() => run(release, 'Released back to the queue, unpaid. The set-aside cash went back to platform cash.')}
                  disabled={busy}
                  icon={releaseState.isLoading ? Loader2 : Undo2}
                  spin={releaseState.isLoading}
                >
                  Release
                </SecondaryBtn>
                <SecondaryBtn onClick={() => setDialog('reject')} disabled={busy} icon={Ban} danger>
                  Reject
                </SecondaryBtn>
                {!mine && <Help>Claimed by {staffName(w.claimedBy)}. As a super admin you can still finish or release it.</Help>}
              </Actions>
            ) : (
              <p className="flex items-start gap-2 border-l-2 border-[var(--series-1)] bg-[var(--series-1)]/10 px-3 py-2">
                <Hand size={15} className="mt-0.5 shrink-0" />
                <span>
                  <b>{staffName(w.claimedBy)}</b> is paying this (claimed {age(w.claimedAt, now)} ago). Only they or a super admin can
                  change it.
                </span>
              </p>
            ))}

          {w.status === 'rejected' && w.rejectionReason && (
            <p className="flex items-start gap-2 border-l-2 border-brand bg-brand/10 px-3 py-2">
              <Ban size={15} className="mt-0.5 shrink-0 text-brand" />
              <span className="break-words">{w.rejectionReason}</span>
            </p>
          )}

          {/* Details */}
          <dl className="space-y-1">
            <Row label="Withdrawal id" value={<CopyText value={w._id} label="withdrawal id" />} />
            {w.utr && <Row label="UTR" value={<CopyText value={w.utr} label="UTR" />} />}
            {w.note && <Row label="Note" value={<span className="break-words">{w.note}</span>} />}
            <Row label="Channel" value={w.channel === 'manual' ? 'Manual UPI' : w.channel} />
          </dl>

          {/* Timeline */}
          <ol className="relative space-y-2 border-l border-line pl-4">
            {[
              ['Requested', w.createdAt],
              ['Claimed', w.claimedAt, staffName(w.claimedBy)],
              ['Sent', w.paidAt, staffName(w.paidBy)],
              ['Rejected', w.rejectedAt, staffName(w.rejectedBy)],
              ['Cancelled by player', w.cancelledAt]
            ]
              .filter(([, at]) => at)
              .map(([label, at, by]) => (
                <li key={label} className="relative">
                  <span className="absolute top-1.5 -left-[1.3rem] h-2 w-2 rotate-45 bg-brand" />
                  <p className="flex justify-between gap-3">
                    <span className="font-semibold">{label}</span>
                    <span className="text-right text-muted tabular-nums">{formatDateTime(at)}</span>
                  </p>
                  {by && <p className="text-xs text-muted">by {by}</p>}
                </li>
              ))}
          </ol>

          {/* Ledger */}
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {[
              ['Hold', w.holdTransactionId],
              ['Cash set aside', w.reserveTransactionId],
              ['Payout', w.payoutTransactionId],
              ['Cash released', w.unreserveTransactionId],
              ['Refund', w.refundTransactionId]
            ]
              .filter(([, id]) => id)
              .map(([label, id]) => (
                <Link
                  key={label}
                  to={`/admin/transactions?tx=${id?._id ?? id}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-brand"
                >
                  <ReceiptText size={13} /> {label} entry
                </Link>
              ))}
          </div>

          {dialog === 'paid' && <MarkPaidDialog withdrawal={w} onClose={() => setDialog(null)} onDone={done} />}
          {dialog === 'reject' && <RejectWithdrawalDialog withdrawal={w} onClose={() => setDialog(null)} onDone={done} />}
        </div>
      ) : null}
    </Panel>
  );
}

const Actions = ({ children }) => <div className="flex flex-wrap gap-2 border border-line bg-surface-2/40 p-3">{children}</div>;
const Help = ({ children }) => <p className="w-full text-xs text-muted">{children}</p>;

function PrimaryBtn({ onClick, disabled, icon: Icon, spin = false, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="brand-gradient inline-flex h-10 flex-1 items-center justify-center gap-2 px-4 font-display text-sm font-bold tracking-wide text-white uppercase disabled:opacity-50"
    >
      <Icon size={16} className={spin ? 'animate-spin' : ''} /> {children}
    </button>
  );
}

function SecondaryBtn({ onClick, disabled, icon: Icon, spin = false, danger = false, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex h-10 items-center justify-center gap-1.5 border border-line px-4 font-display text-sm font-bold tracking-wide uppercase disabled:opacity-50 ${
        danger ? 'hover:border-brand hover:text-brand' : 'hover:border-fg'
      }`}
    >
      <Icon size={15} className={spin ? 'animate-spin' : ''} /> {children}
    </button>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd className="min-w-0 text-right text-xs">{value}</dd>
    </div>
  );
}
