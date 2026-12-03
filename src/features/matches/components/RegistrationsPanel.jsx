import { Send, Users, UserX } from 'lucide-react';
import { useState } from 'react';

import Pagination from '@/features/admin/components/Pagination';
import Panel from '@/features/admin/components/Panel';
import { EmptyState, ErrorState, LoadingState } from '@/features/admin/components/States';

import { useListRegistrationsQuery } from '../api/matchesApi';
import { formatINR, formatShort } from '../utils/format';

const PAGE_SIZE = 25;
const isActive = (r) => r.status === 'paid' && !r.isRefund;
const paidOf = (r) => r.totalAmount || (r.cashAmount ?? 0) + (r.bonusAmount ?? 0);

const badge = 'border px-1.5 py-px font-display text-[11px] font-bold tracking-widest uppercase';

/**
 * Teams registered for a match. When room details exist, rows can be
 * selected to resend them (`onResend(registrationIds)`). `matchStatus`
 * decides the per-team action: on an open match a team can be cancelled
 * (and refunded); on a cancelled match a team the old cancel left active can
 * be refunded (`onCancelTeam(registration)` for both).
 */
export default function RegistrationsPanel({ matchId, matchStatus, canResend, onResend, canCancelTeam = false, onCancelTeam }) {
  const leftoverMode = matchStatus === 'cancelled';
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(() => new Set());
  const { data, error, isLoading, isFetching, refetch } = useListRegistrationsQuery({ matchId, page, limit: PAGE_SIZE });
  const items = data?.items ?? [];
  const selectable = canResend ? items.filter(isActive) : [];
  const allOnPage = selectable.length > 0 && selectable.every((r) => selected.has(r._id));

  const toggle = (id) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const toggleAll = () =>
    setSelected((s) => {
      const n = new Set(s);
      selectable.forEach((r) => (allOnPage ? n.delete(r._id) : n.add(r._id)));
      return n;
    });
  const changePage = (p) => {
    setSelected(new Set()); // selection is per page; avoids sending to rows you can't see
    setPage(p);
  };

  const total = data?.pagination?.totalDocs ?? 0;

  return (
    <Panel
      title="Registrations"
      icon={Users}
      bodyClassName=""
      right={
        canResend && (
          <button
            type="button"
            disabled={selected.size === 0}
            onClick={() => onResend([...selected], () => setSelected(new Set()))}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 border border-line px-3 font-display text-sm font-bold tracking-wide uppercase transition-colors hover:border-brand hover:text-brand disabled:pointer-events-none disabled:opacity-40"
          >
            <Send size={14} /> Resend{selected.size ? ` (${selected.size})` : ''}
          </button>
        )
      }
    >
      {isLoading ? (
        <LoadingState label="Loading teams" />
      ) : error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : items.length === 0 ? (
        <EmptyState icon={Users} title="No teams yet" text="Registrations from the Telegram bot appear here." />
      ) : (
        <div aria-busy={isFetching}>
          {canResend && (
            <label className="flex items-center gap-3 border-b border-line bg-surface-2 px-4 py-2.5 text-sm sm:px-5">
              <input
                type="checkbox"
                checked={allOnPage}
                onChange={toggleAll}
                disabled={selectable.length === 0}
                className="h-4 w-4 accent-[var(--brand)]"
              />
              <span className="text-muted">Select every active team on this page to resend room details</span>
            </label>
          )}

          <ul className="divide-y divide-line">
            {items.map((r) => {
              const active = isActive(r);
              const players = r.gameProfile?.players ?? [];
              return (
                <li key={r._id} className="flex gap-3 px-4 py-3.5 sm:px-5">
                  {canResend && (
                    <input
                      type="checkbox"
                      aria-label={`Select slot ${r.slot}`}
                      checked={selected.has(r._id)}
                      onChange={() => toggle(r._id)}
                      disabled={!active}
                      className="mt-1 h-4 w-4 shrink-0 accent-[var(--brand)]"
                    />
                  )}
                  <span className="grid h-9 w-9 shrink-0 -skew-x-6 place-items-center bg-surface-2 font-display text-lg font-bold">
                    {r.slot}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <p className="font-display text-lg leading-none font-bold tracking-wide uppercase">
                        {r.gameProfile?.teamName || `Slot ${r.slot}`}
                      </p>
                      {active && leftoverMode ? (
                        <span className={`${badge} border-warn/50 bg-warn/10 text-warn`}>
                          {paidOf(r) > 0 ? 'Not refunded' : 'Still active'}
                        </span>
                      ) : active ? (
                        <span className={`${badge} border-up/40 bg-up/10 text-up`}>{paidOf(r) > 0 ? 'Paid' : 'Joined'}</span>
                      ) : (
                        <span className={`${badge} border-line bg-surface-2 text-muted`}>{paidOf(r) > 0 ? 'Refunded' : 'Cancelled'}</span>
                      )}
                    </div>
                    <ul className="mt-1.5 flex flex-wrap gap-1.5">
                      {players.map((p) => (
                        <li key={p.id} className="max-w-full truncate border border-line bg-bg px-2 py-0.5 text-xs">
                          <span className="font-semibold text-fg">{p.name}</span>{' '}
                          <span className="font-mono text-muted">{p.id}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-1.5 text-xs break-all text-muted">
                      Telegram <span className="font-mono">{r.telegramId}</span> · joined {formatShort(r.createdAt)}
                      {r.refundAt && (
                        <>
                          {' '}
                          · {paidOf(r) > 0 ? 'refunded' : 'cancelled'} {formatShort(r.refundAt)}
                        </>
                      )}
                    </p>
                    {!active && r.cancelReason && (
                      <p className="mt-1 text-xs break-words text-fg/80">
                        <span className="text-muted">Reason:</span> {r.cancelReason}
                      </p>
                    )}
                    {active && canCancelTeam && (
                      <button
                        type="button"
                        onClick={() => onCancelTeam?.(r)}
                        className="mt-2 inline-flex h-8 items-center gap-1.5 border border-line px-2.5 font-display text-xs font-bold tracking-wide uppercase transition-colors hover:border-brand hover:text-brand"
                      >
                        <UserX size={13} />
                        {leftoverMode && paidOf(r) > 0 ? `Refund ${formatINR(paidOf(r))}` : 'Cancel team'}
                      </button>
                    )}
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="font-semibold tabular-nums">{paidOf(r) ? formatINR(paidOf(r)) : 'Free'}</p>
                    {r.bonusAmount > 0 && <p className="text-xs text-muted">{formatINR(r.bonusAmount)} bonus</p>}
                  </div>
                </li>
              );
            })}
          </ul>

          {total > PAGE_SIZE && (
            <div className="border-t border-line px-4 py-3 sm:px-5">
              <Pagination pagination={data?.pagination} onPage={changePage} disabled={isFetching} noun="teams" />
            </div>
          )}
        </div>
      )}
    </Panel>
  );
}
