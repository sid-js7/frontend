import {
  ArrowUpFromLine,
  BadgeCheck,
  Ban,
  Gamepad2,
  Gift,
  History,
  Loader2,
  MessageSquare,
  ReceiptText,
  RefreshCw,
  ShieldCheck,
  User,
  UserX,
  Wallet
} from 'lucide-react';
import { useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';

import Pagination from '@/features/admin/components/Pagination';
import Panel from '@/features/admin/components/Panel';
import { EmptyState, ErrorState, LoadingState } from '@/features/admin/components/States';
import { selectIsSuperAdmin } from '@/features/auth/authSlice';
import PlayerMessageDialog from '@/features/broadcasts/components/PlayerMessageDialog';
import { formatDateTime, formatShort } from '@/features/matches/utils/format';
import { CopyText } from '@/features/payments/components/PaymentParts';
import ReferralStatus from '@/features/referrals/components/ReferralStatus';
import { money, walletName } from '@/features/wallets/utils/wallet.util';

import { useGetPlayerActivityQuery, useGetPlayerQuery } from '../api/playersApi';
import {
  ACTION_LABEL,
  ACTION_OPTIONS,
  ACTION_TONE,
  ACTOR_LABEL,
  changeValue,
  playerHandle,
  playerInitials,
  playerName
} from '../utils/player.util';
import { BanDialog, UnbanDialog } from './BanDialogs';

const GAME_LABEL = { bgmi: 'BGMI', free_fire: 'Free Fire' };
const WALLET_ORDER = ['user_cash', 'user_bonus'];

/**
 * One player (GET /app/user/:id): who they are, their wallets, referrals,
 * game profiles and everything that happened to their account, plus ban /
 * unban and, for super admins, a Telegram message. The body scrolls inside
 * the panel.
 */
export default function PlayerDetail({ playerId, onFlash, className = '' }) {
  const { data: p, error, isLoading, isFetching, refetch } = useGetPlayerQuery(playerId, { skip: !playerId });
  const [dialog, setDialog] = useState(null);
  // The backend refuses messages from other admins.
  const canMessage = useSelector(selectIsSuperAdmin);

  if (!playerId) {
    return (
      <section className={`hud flex items-center justify-center border border-line bg-surface ${className}`}>
        <EmptyState icon={User} title="Pick a player" text="Select a player to see their wallets, referrals and account history." />
      </section>
    );
  }

  const done = (flash) => {
    setDialog(null);
    onFlash(flash);
  };

  return (
    <Panel
      title="Player"
      icon={User}
      className={className}
      bodyClassName="thin-scroll min-h-0 overscroll-contain overflow-y-auto"
      right={
        <button
          type="button"
          onClick={refetch}
          disabled={isFetching}
          aria-label="Reload player"
          className="grid h-8 w-8 place-items-center border border-line text-muted hover:border-brand hover:text-brand disabled:opacity-40"
        >
          <RefreshCw size={14} className={isFetching ? 'animate-spin' : ''} />
        </button>
      }
    >
      {isLoading ? (
        <LoadingState label="Loading player" className="py-10" />
      ) : error ? (
        <ErrorState error={error} onRetry={refetch} className="py-8" />
      ) : p ? (
        <div className="divide-y divide-line text-[0.8125rem]">
          {/* Identity */}
          <div className="space-y-3 p-4">
            <div className="flex flex-wrap items-start gap-3">
              <span
                className={`grid h-12 w-12 shrink-0 place-items-center font-display text-lg font-bold ${
                  p.isBanned ? 'bg-brand/15 text-brand' : 'brand-gradient text-white'
                }`}
              >
                {playerInitials(p)}
              </span>
              <div className="min-w-40 flex-1">
                <p className="truncate font-display text-2xl leading-none font-bold tracking-wide uppercase">{playerName(p) ?? 'Player'}</p>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-muted">
                  {playerHandle(p) && <span>{playerHandle(p)}</span>}
                  <span className="inline-flex items-center gap-1">
                    TG <CopyText value={p.telegramId} label="Telegram id" />
                  </span>
                </p>
              </div>
              {canMessage && (
                <button
                  type="button"
                  onClick={() => setDialog('message')}
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 border border-line px-3 font-display text-xs font-bold tracking-wide uppercase hover:border-brand hover:text-brand"
                >
                  <MessageSquare size={15} /> Message
                </button>
              )}
              {p.isBanned ? (
                <button
                  type="button"
                  onClick={() => setDialog('unban')}
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 border border-line px-3 font-display text-xs font-bold tracking-wide uppercase hover:border-up hover:text-up"
                >
                  <ShieldCheck size={15} /> Unban
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setDialog('ban')}
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 border border-line px-3 font-display text-xs font-bold tracking-wide uppercase hover:border-brand hover:text-brand"
                >
                  <UserX size={15} /> Ban
                </button>
              )}
            </div>

            {p.isBanned && (
              <p className="flex items-start gap-2 border-l-2 border-brand bg-brand/10 px-3 py-2">
                <Ban size={15} className="mt-0.5 shrink-0 text-brand" />
                <span className="min-w-0 break-words">
                  <b>Banned {formatDateTime(p.bannedAt)}.</b> {p.banReason}
                </span>
              </p>
            )}

            <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
              <Fact label="Joined" value={formatDateTime(p.createdAt)} />
              <Fact
                label="Email"
                value={
                  p.email ? (
                    <span className="inline-flex min-w-0 items-center gap-1">
                      <span className="truncate" title={p.email}>
                        {p.email}
                      </span>
                      {p.isVerified ? (
                        <BadgeCheck size={13} className="shrink-0 text-up" aria-label="Verified" />
                      ) : (
                        <span className="shrink-0 text-[0.6875rem] text-warn">unverified</span>
                      )}
                    </span>
                  ) : (
                    '—'
                  )
                }
              />
              <Fact label="UPI" value={p.profile?.upi ? <CopyText value={p.profile.upi} label="UPI id" /> : '—'} />
              {p.profile?.upi && <Fact label="Name on UPI" value={p.profile.upiName ?? <span className="text-warn">not given</span>} />}
              <Fact label="Player id" value={<CopyText value={p._id} label="player id" />} />
            </dl>
          </div>

          {/* Wallets */}
          <Section icon={Wallet} title="Wallets" right={
              <span className="flex items-center gap-3">
                <SmallLink to={`/admin/withdrawals?status=all&user=${p._id}`} icon={ArrowUpFromLine} label="Withdrawals" />
                <SmallLink to={`/admin/transactions?user=${p._id}`} icon={ReceiptText} label="Ledger" />
              </span>
            }>
            {(p.wallets ?? []).length === 0 ? (
              <p className="text-muted">No wallets yet.</p>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {[...p.wallets]
                  .sort((a, b) => WALLET_ORDER.indexOf(a.walletType) - WALLET_ORDER.indexOf(b.walletType))
                  .map((w) => (
                    <Link
                      key={w._id}
                      to={`/admin/wallets?wallet=${w._id}`}
                      className="group border border-line bg-bg px-3 py-2 transition-colors hover:border-brand"
                    >
                      <span className="flex items-center justify-between text-[0.6875rem] text-muted">
                        {walletName(w)}
                      </span>
                      <span className="block font-display text-xl font-bold tabular-nums group-hover:text-brand">{money(w.balance)}</span>
                    </Link>
                  ))}
              </div>
            )}
          </Section>

          {/* Referrals */}
          <Section
            icon={Gift}
            title="Referrals"
            right={<SmallLink to={`/admin/referrals?referrer=${p._id}`} icon={Gift} label="Their invites" />}
          >
            <ReferralSummary player={p} />
          </Section>

          {/* Game profiles */}
          <Section icon={Gamepad2} title="Game profiles">
            {(p.profile?.gameProfiles ?? []).length === 0 ? (
              <p className="text-muted">None added.</p>
            ) : (
              <ul className="grid gap-1.5 sm:grid-cols-2">
                {p.profile.gameProfiles.map((g) => (
                  <li key={`${g.game}:${g.id}`} className="flex items-center justify-between gap-2 border border-line bg-bg px-3 py-1.5">
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{g.name}</span>
                      <span className="block font-mono text-[0.6875rem] text-muted">{g.id}</span>
                    </span>
                    <span className="shrink-0 bg-surface-2 px-1.5 py-px font-display text-[0.6875rem] font-bold tracking-widest text-muted uppercase">
                      {GAME_LABEL[g.game] ?? g.game}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          {/* Activity */}
          <Activity key={p._id} playerId={p._id} />

          {dialog === 'ban' && <BanDialog player={p} open onClose={() => setDialog(null)} onDone={done} />}
          {dialog === 'unban' && <UnbanDialog player={p} open onClose={() => setDialog(null)} onDone={done} />}
          {dialog === 'message' && <PlayerMessageDialog player={p} open onClose={() => setDialog(null)} onDone={done} />}
        </div>
      ) : null}
    </Panel>
  );
}

/** Who invited them, and how their own invites went. */
function ReferralSummary({ player: p }) {
  const by = p.referral?.referredBy;
  const inviter = p.profile?.referral?.referredBy;
  const mine = p.referral?.referrals ?? {};
  const code = p.profile?.referral?.code;

  return (
    <div className="space-y-3">
      <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
        <Fact label="Their code" value={code ? <CopyText value={code} label="referral code" /> : 'Not made yet'} />
        <Fact
          label="Invited by"
          value={
            by ? (
              <Link to={`/admin/referrals?id=${by._id}`} className="inline-flex items-center gap-1.5 hover:text-brand">
                <span className="font-mono">{inviter?.telegramId ? `TG ${inviter.telegramId}` : by.referralCode}</span>
                <ReferralStatus status={by.status} />
              </Link>
            ) : (
              'Nobody'
            )
          }
        />
      </dl>
      <div className="grid grid-cols-5 gap-1.5 text-center">
        {[
          ['Invited', mine.total],
          ['Pending', mine.pending],
          ['Paid', mine.paid],
          ['Expired', mine.expired],
          ['Rejected', mine.rejected]
        ].map(([label, n]) => (
          <div key={label} className="border border-line bg-bg px-1 py-1.5">
            <span className="block font-display text-lg leading-none font-bold tabular-nums">{n ?? 0}</span>
            <span className="text-[0.625rem] tracking-wide text-muted uppercase">{label}</span>
          </div>
        ))}
      </div>
      <p className="text-xs text-muted">
        Earned from referrals: <b className="text-fg tabular-nums">{money(mine.earned ?? 0)}</b> (bonus wallet)
      </p>
    </div>
  );
}

/** GET /app/user/:id/activity — their audit log, filterable by action. */
function Activity({ playerId }) {
  const [action, setAction] = useState('');
  const [page, setPage] = useState(1);
  const { data, error, isLoading, isFetching, refetch } = useGetPlayerActivityQuery({ id: playerId, action, page, limit: 15 });
  const items = data?.items ?? [];

  return (
    <Section
      icon={History}
      title="Activity"
      right={
        <span className="flex items-center gap-2">
          {isFetching && <Loader2 size={13} className="animate-spin text-muted" />}
          <label htmlFor="activity-action" className="sr-only">
            Activity type
          </label>
          <select
            id="activity-action"
            value={action}
            onChange={(e) => {
              setAction(e.target.value);
              setPage(1);
            }}
            className="h-7 border border-line bg-bg px-1.5 text-xs focus:border-brand focus:outline-none"
          >
            {ACTION_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </span>
      }
    >
      {isLoading ? (
        <LoadingState label="Loading activity" className="py-6" />
      ) : error ? (
        <ErrorState error={error} onRetry={refetch} className="py-6" />
      ) : items.length === 0 ? (
        <p className="py-2 text-muted">{action ? 'Nothing of this kind.' : 'No activity recorded.'}</p>
      ) : (
        <ol className="relative space-y-2.5 border-l border-line pl-4">
          {items.map((a) => (
            <li key={a._id} className="relative">
              <span className="absolute top-1.5 -left-[1.3rem] h-2 w-2 rotate-45 bg-line" />
              <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className={`font-semibold ${ACTION_TONE[a.action] ?? ''}`}>{ACTION_LABEL[a.action] ?? a.action}</span>
                <span className="text-[0.6875rem] text-muted tabular-nums">{formatShort(a.createdAt)}</span>
              </p>
              <p className="text-[0.6875rem] text-muted">
                by {ACTOR_LABEL[a.actor?.type] ?? a.actor?.type ?? 'unknown'}
                {a.context?.source && ` · via ${a.context.source}`}
              </p>
              {(a.changes ?? []).slice(0, 3).map((c) => (
                <p key={c.field} className="truncate text-xs">
                  <span className="text-muted">{c.field}:</span> {changeValue(c.oldValue)} → {changeValue(c.newValue)}
                </p>
              ))}
              {a.action === 'user.messaged' && a.metadata?.title && <p className="truncate text-xs text-muted">“{String(a.metadata.title)}”</p>}
              {a.metadata?.reason && <p className="truncate text-xs text-muted">“{String(a.metadata.reason)}”</p>}
            </li>
          ))}
        </ol>
      )}
      {(data?.pagination?.totalPages ?? 1) > 1 && (
        <div className="mt-3">
          <Pagination pagination={data.pagination} onPage={setPage} disabled={isFetching} noun="entries" />
        </div>
      )}
    </Section>
  );
}

function Section({ icon: Icon, title, right, children }) {
  return (
    <section className="p-4">
      <div className="mb-2.5 flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-1.5 font-display text-sm font-bold tracking-[0.15em] text-muted uppercase">
          <Icon size={14} className="text-brand" /> {title}
        </h3>
        {right}
      </div>
      {children}
    </section>
  );
}

function SmallLink({ to, icon: Icon, label }) {
  return (
    <Link to={to} className="inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-brand">
      <Icon size={13} /> {label}
    </Link>
  );
}

function Fact({ label, value }) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-3 border-b border-line/60 py-1">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd className="flex min-w-0 justify-end text-right">{value}</dd>
    </div>
  );
}
