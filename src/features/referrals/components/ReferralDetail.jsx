import { ArrowRight, Ban, Banknote, Gift, Loader2, ReceiptText, RefreshCw, Scale, User } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

import { Field } from '@/features/admin/components/form';
import Modal from '@/features/admin/components/Modal';
import Panel from '@/features/admin/components/Panel';
import { EmptyState, ErrorState, LoadingState } from '@/features/admin/components/States';
import { controlCls, describedBy } from '@/features/admin/utils/formStyles';
import FormAlert from '@/features/auth/components/FormAlert';
import { formatDateTime } from '@/features/matches/utils/format';
import { CopyText } from '@/features/payments/components/PaymentParts';
import { playerHandle, playerName } from '@/features/players/utils/player.util';
import { money } from '@/features/wallets/utils/wallet.util';
import Button from '@/shared/components/ui/Button';

import { useGetReferralQuery, useRejectReferralMutation, useSettleReferralMutation } from '../api/referralsApi';
import { REJECT_REASON_MAX, REJECT_REASON_MIN, SETTLE_TONE } from '../config/referral.config';
import ReferralStatus from './ReferralStatus';

const STATUS_TEXT = {
  pending: 'Waiting for the invited player to deposit ₹50 or more. It is paid, expired or rejected automatically; you can also settle it now.',
  paid: 'The invited player deposited in time; the reward went to the inviter’s bonus wallet.',
  expired: 'No deposit before the deadline, so no reward.',
  rejected: 'No reward will be paid.'
};

/**
 * One referral (GET /app/referral/:id): both players, the reward, its
 * timeline and, while pending, "Settle now" and "Reject".
 */
export default function ReferralDetail({ referralId, onFlash, className = '' }) {
  const { data: r, error, isLoading, isFetching, refetch } = useGetReferralQuery(referralId, { skip: !referralId });
  const [settle, settleState] = useSettleReferralMutation();
  const [rejecting, setRejecting] = useState(false);

  if (!referralId) {
    return (
      <section className={`hud flex items-center justify-center border border-line bg-surface ${className}`}>
        <EmptyState icon={Gift} title="Pick a referral" text="See who invited whom, the reward and its deadline, and settle or reject it." />
      </section>
    );
  }

  const onSettle = async () => {
    try {
      const res = await settle(referralId).unwrap();
      onFlash({ tone: SETTLE_TONE[res.outcome] ?? 'ok', text: res.message ?? 'Referral checked.' });
    } catch (e) {
      onFlash({ tone: 'warn', text: e?.message ?? 'Couldn’t settle the referral. Try again.' });
    }
  };

  const timeline = r
    ? [
        ['Invited player joined', r.createdAt],
        [r.status === 'pending' ? 'Deposit due by' : 'Deadline', r.expiresAt],
        ['Reward paid', r.creditedAt],
        ['Expired', r.expiredAt],
        ['Rejected', r.rejectedAt]
      ].filter(([, at]) => at)
    : [];

  return (
    <Panel
      title="Referral"
      icon={Gift}
      className={className}
      bodyClassName="thin-scroll min-h-0 overscroll-contain overflow-y-auto p-4"
      right={
        <button
          type="button"
          onClick={refetch}
          disabled={isFetching}
          aria-label="Reload referral"
          className="grid h-8 w-8 place-items-center border border-line text-muted hover:border-brand hover:text-brand disabled:opacity-40"
        >
          <RefreshCw size={14} className={isFetching ? 'animate-spin' : ''} />
        </button>
      }
    >
      {isLoading ? (
        <LoadingState label="Loading referral" className="py-10" />
      ) : error ? (
        <ErrorState error={error} onRetry={refetch} className="py-8" />
      ) : r ? (
        <div className="space-y-4 text-[0.8125rem]">
          {/* Reward + status */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-display text-4xl leading-none font-extrabold tabular-nums">{money(r.rewardAmount)}</p>
              <p className="mt-1 text-xs text-muted">
                Bonus reward · code <span className="font-mono text-fg">{r.referralCode}</span>
              </p>
            </div>
            <ReferralStatus status={r.status} />
          </div>
          <p className="text-xs text-muted">{STATUS_TEXT[r.status]}</p>

          {r.status === 'rejected' && r.rejectReason && (
            <p className="flex items-start gap-2 border-l-2 border-brand bg-brand/10 px-3 py-2">
              <Ban size={15} className="mt-0.5 shrink-0 text-brand" />
              <span className="break-words">{r.rejectReason}</span>
            </p>
          )}

          {/* Players */}
          <div className="grid items-stretch gap-2 sm:grid-cols-[1fr_auto_1fr]">
            <PlayerCard label="Invited by" user={r.referrer} />
            <ArrowRight size={16} className="hidden self-center text-muted sm:block" />
            <PlayerCard label="Invited" user={r.referee} />
          </div>

          {/* Actions */}
          {r.status === 'pending' && (
            <div className="space-y-2 border border-line bg-surface-2/40 p-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onSettle}
                  disabled={settleState.isLoading}
                  className="brand-gradient inline-flex h-10 flex-1 items-center justify-center gap-2 font-display text-sm font-bold tracking-wide text-white uppercase disabled:opacity-50"
                >
                  {settleState.isLoading ? <Loader2 size={16} className="animate-spin" /> : <Scale size={16} />} Settle now
                </button>
                <button
                  type="button"
                  onClick={() => setRejecting(true)}
                  className="inline-flex h-10 items-center justify-center gap-1.5 border border-line px-4 font-display text-sm font-bold tracking-wide uppercase hover:border-brand hover:text-brand"
                >
                  <Ban size={15} /> Reject
                </button>
              </div>
              <p className="text-xs text-muted">
                Settle applies the usual rules now: pays if they deposited in time, expires it if the deadline passed, rejects it if
                either player is banned, otherwise leaves it pending. It never pays twice.
              </p>
            </div>
          )}

          {/* Timeline */}
          <ol className="relative space-y-2 border-l border-line pl-4">
            {timeline.map(([label, at]) => (
              <li key={label} className="relative">
                <span className="absolute top-1.5 -left-[1.3rem] h-2 w-2 rotate-45 bg-brand" />
                <p className="flex justify-between gap-3">
                  <span className="font-semibold">{label}</span>
                  <span className="text-right text-muted tabular-nums">{formatDateTime(at)}</span>
                </p>
              </li>
            ))}
          </ol>

          {/* Links */}
          <dl className="space-y-1">
            <div className="flex items-center justify-between gap-3">
              <dt className="shrink-0 text-muted">Referral id</dt>
              <dd className="min-w-0 text-xs">
                <CopyText value={r._id} label="referral id" />
              </dd>
            </div>
            {r.qualifyingPaymentId && (
              <LinkLine label="Qualifying deposit" to={`/admin/payments?id=${r.qualifyingPaymentId}`} icon={Banknote} text="Open deposit" />
            )}
            {r.transactionId && (
              <LinkLine label="Reward entry" to={`/admin/transactions?tx=${r.transactionId}`} icon={ReceiptText} text="Open in ledger" />
            )}
          </dl>

          {rejecting && (
            <RejectDialog
              referral={r}
              onClose={() => setRejecting(false)}
              onDone={(flash) => {
                setRejecting(false);
                onFlash(flash);
              }}
            />
          )}
        </div>
      ) : null}
    </Panel>
  );
}

function PlayerCard({ label, user }) {
  const u = user && typeof user === 'object' ? user : null;
  const body = (
    <>
      <span className="block text-[0.6875rem] tracking-wide text-muted uppercase">{label}</span>
      <span className="flex items-center gap-1.5">
        <User size={13} className="shrink-0 text-muted" />
        <span className="truncate font-semibold">{u ? (playerName(u) ?? 'Player') : 'Unknown'}</span>
        {u?.isBanned && <span className="shrink-0 text-[0.625rem] font-bold text-brand uppercase">banned</span>}
      </span>
      <span className="block truncate text-[0.6875rem] text-muted">{u ? [playerHandle(u), `TG ${u.telegramId}`].filter(Boolean).join(' · ') : '—'}</span>
    </>
  );
  return u ? (
    <Link to={`/admin/players?id=${u._id}`} className="min-w-0 border border-line bg-bg px-3 py-2 transition-colors hover:border-brand">
      {body}
    </Link>
  ) : (
    <div className="min-w-0 border border-line bg-bg px-3 py-2">{body}</div>
  );
}

function LinkLine({ label, to, icon: Icon, text }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd>
        <Link to={to} className="inline-flex items-center gap-1 text-xs font-semibold hover:text-brand">
          <Icon size={13} /> {text}
        </Link>
      </dd>
    </div>
  );
}

/** POST /app/referral/:id/reject — reason 3–300 chars; only while pending. */
function RejectDialog({ referral, onClose, onDone }) {
  const [reason, setReason] = useState('');
  const [reject, { isLoading, error }] = useRejectReferralMutation();
  const text = reason.trim();
  const problem =
    text.length > REJECT_REASON_MAX
      ? `Keep it under ${REJECT_REASON_MAX} characters.`
      : text.length > 0 && text.length < REJECT_REASON_MIN
        ? `At least ${REJECT_REASON_MIN} characters.`
        : null;

  const submit = async () => {
    try {
      await reject({ id: referral._id, reason: text }).unwrap();
      onDone({ tone: 'ok', text: `Referral rejected. ${playerName(referral.referrer) ?? 'The inviter'} won’t get the reward.` });
    } catch {
      /* shown below */
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      busy={isLoading}
      title="Reject referral"
      icon={Ban}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isLoading}>
            Keep pending
          </Button>
          <Button onClick={submit} disabled={isLoading || Boolean(problem) || text.length < REJECT_REASON_MIN}>
            {isLoading ? <Loader2 size={18} className="animate-spin" /> : <Ban size={18} />} Reject
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <FormAlert title="Couldn’t reject the referral">{error.message}</FormAlert>}
        <p className="text-sm">
          <b>{playerName(referral.referrer) ?? 'The inviter'}</b> invited <b>{playerName(referral.referee) ?? 'a player'}</b> for a{' '}
          <b>{money(referral.rewardAmount)}</b> bonus.
        </p>
        <p className="text-sm text-muted">
          The reward is never paid, even if they deposit later. This cannot be undone. Use it for abuse, such as someone inviting
          their own second account.
        </p>
        <Field id="reject-reason" label="Reason" error={problem} hint="Saved with the referral and in the audit log.">
          <textarea
            id="reject-reason"
            rows={3}
            value={reason}
            maxLength={REJECT_REASON_MAX + 50}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Same device and UPI as the inviter"
            className={`resize-y ${controlCls(problem)}`}
            {...describedBy('reject-reason', problem, true)}
          />
        </Field>
      </div>
    </Modal>
  );
}
