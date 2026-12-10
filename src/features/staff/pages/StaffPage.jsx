import { AlertTriangle, CheckCircle2, KeyRound, Lock, ShieldCheck, UserCheck, UserCog, UserPlus, UserX, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, useSearchParams } from 'react-router-dom';

import Pagination from '@/features/admin/components/Pagination';
import { EmptyState, ErrorState, LoadingState } from '@/features/admin/components/States';
import { selectAdmin } from '@/features/auth/authSlice';
import { formatShort } from '@/features/matches/utils/format';
import Button from '@/shared/components/ui/Button';
import { SITE } from '@/shared/config/site.config';

import { useListStaffQuery } from '../api/staffApi';
import { AddStaffDialog, DisableDialog, EnableDialog } from '../components/StaffDialogs';
import { initials, ROLE_LABEL, staffStatus } from '../utils/staff.util';

const STATUS_TABS = [
  { value: '', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'disabled', label: 'Disabled' }
];
const ROLE_FILTERS = [{ value: '', label: 'Any role' }, ...Object.entries(ROLE_LABEL).map(([value, label]) => ({ value, label }))];
const PAGE_SIZE = 20;

const STATUS_BADGE = {
  active: { label: 'Active', cls: 'border-up/40 bg-up/10 text-up' },
  pending: { label: 'Awaiting first sign-in', cls: 'border-warn/40 bg-warn/10 text-warn' },
  disabled: { label: 'Disabled', cls: 'border-line bg-surface-2 text-muted' }
};

export default function StaffPage() {
  const me = useSelector(selectAdmin);
  const [params, setParams] = useSearchParams();
  const status = STATUS_TABS.some((t) => t.value === params.get('status')) ? params.get('status') : '';
  const role = ROLE_LABEL[params.get('role')] ? params.get('role') : '';
  const page = Math.max(1, Number.parseInt(params.get('page'), 10) || 1);

  const { data, error, isLoading, isFetching, refetch } = useListStaffQuery({ page, limit: PAGE_SIZE, role, status });
  const items = data?.items ?? [];

  // { type: 'add' | 'disable' | 'enable', staff? }
  const [dialog, setDialog] = useState(null);
  const [flash, setFlash] = useState(null);

  useEffect(() => {
    document.title = `Staff — ${SITE.name} Admin`;
  }, []);

  const go = (next) => {
    const p = new URLSearchParams();
    const s = next.status ?? status;
    const r = next.role ?? role;
    const pg = next.page ?? 1;
    if (s) p.set('status', s);
    if (r) p.set('role', r);
    if (pg > 1) p.set('page', String(pg));
    setParams(p);
  };

  const close = () => setDialog(null);
  const finish = (text, tone = 'success') => {
    setDialog(null);
    setFlash({ text, tone });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="font-display text-sm font-bold tracking-[0.25em] text-brand uppercase">Administration</p>
          <h1 className="text-5xl leading-[0.9] sm:text-6xl">Staff</h1>
          <p className="mt-2 text-sm text-muted">Add admins and disable or enable their accounts. Every change is audited. Staff who lose their password use “Forgot password” on the sign-in page.</p>
        </div>
        <Button onClick={() => setDialog({ type: 'add' })}>
          <UserPlus size={18} /> Add admin
        </Button>
      </div>

      {flash && (
        <div
          role={flash.tone === 'warn' ? 'alert' : 'status'}
          className={`flex items-start gap-3 border px-4 py-3 text-sm ${
            flash.tone === 'warn' ? 'border-warn/50 bg-warn/10' : 'border-up/40 bg-up/10'
          }`}
        >
          {flash.tone === 'warn' ? (
            <AlertTriangle size={18} className="mt-0.5 shrink-0 text-warn" />
          ) : (
            <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-up" />
          )}
          <p className="min-w-0 flex-1">{flash.text}</p>
          <button type="button" onClick={() => setFlash(null)} aria-label="Dismiss" className="shrink-0 text-muted hover:text-fg">
            <X size={16} />
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-end justify-between gap-3 shadow-[inset_0_-1px_0_var(--border)]">
        <div role="tablist" aria-label="Filter by status" className="flex gap-1">
          {STATUS_TABS.map((t) => (
            <button
              key={t.value || 'all'}
              type="button"
              role="tab"
              aria-selected={t.value === status}
              onClick={() => go({ status: t.value })}
              className={`shrink-0 border-b-2 px-3 py-2 font-display text-base font-bold tracking-wide uppercase transition-colors ${
                t.value === status ? 'border-brand text-brand' : 'border-transparent text-muted hover:text-fg'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <label className="mb-2 flex items-center gap-2 text-sm text-muted">
          <span className="sr-only">Filter by role</span>
          <select
            value={role}
            onChange={(e) => go({ role: e.target.value })}
            className="h-9 border border-line bg-bg px-2.5 text-sm text-fg focus:border-brand focus:outline-none"
          >
            {ROLE_FILTERS.map((r) => (
              <option key={r.value || 'any'} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <section className="hud border border-line bg-surface" aria-busy={isFetching}>
        {isLoading ? (
          <LoadingState label="Loading staff" />
        ) : error ? (
          <ErrorState error={error} onRetry={refetch} />
        ) : items.length === 0 ? (
          <EmptyState icon={UserCog} title="No staff here" text="Nobody matches these filters." />
        ) : (
          <ul className="divide-y divide-line">
            {items.map((s) => {
              const self = String(s._id) === String(me?.id);
              const st = STATUS_BADGE[staffStatus(s)];
              return (
                <li key={s._id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4 sm:px-5">
                  <span
                    aria-hidden="true"
                    className={`grid h-11 w-11 shrink-0 -skew-x-6 place-items-center font-display text-lg font-bold ${
                      s.isBanned ? 'bg-surface-2 text-muted' : 'brand-gradient text-white'
                    }`}
                  >
                    {initials(s)}
                  </span>

                  <div className="min-w-0 flex-1 basis-48">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className={`font-display text-xl leading-none font-bold tracking-wide break-words uppercase ${s.isBanned ? 'text-muted' : ''}`}>
                        {s.name || 'No name'}
                      </p>
                      {self && (
                        <span className="bg-fg px-1.5 py-px font-display text-[0.6875rem] font-bold tracking-widest text-bg uppercase">You</span>
                      )}
                    </div>
                    <p className="mt-0.5 text-sm break-all text-muted">{s.email}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 border px-1.5 py-px font-display text-[0.6875rem] font-bold tracking-widest uppercase ${
                          s.role === 'super_admin' ? 'border-brand/40 bg-brand/10 text-brand' : 'border-line bg-surface-2 text-fg'
                        }`}
                      >
                        {s.role === 'super_admin' && <ShieldCheck size={11} />}
                        {ROLE_LABEL[s.role] ?? s.role}
                      </span>
                      <span className={`border px-1.5 py-px font-display text-[0.6875rem] font-bold tracking-widest uppercase ${st.cls}`}>
                        {st.label}
                      </span>
                    </div>
                    {s.isBanned && s.banReason && <p className="mt-1.5 text-xs break-words text-muted">Reason: {s.banReason}</p>}
                  </div>

                  <dl className="grid shrink-0 grid-cols-2 gap-x-5 text-xs sm:text-right">
                    <div>
                      <dt className="text-muted">Last sign-in</dt>
                      <dd className="font-semibold">{s.lastLoginAt ? formatShort(s.lastLoginAt) : 'Never'}</dd>
                    </div>
                    <div>
                      <dt className="text-muted">{s.isBanned ? 'Disabled' : 'Added'}</dt>
                      <dd className="font-semibold">{formatShort(s.isBanned ? s.bannedAt : s.createdAt)}</dd>
                    </div>
                  </dl>

                  {/* Always its own line, aligned with the name (avatar 44px + 16px gap). */}
                  <div className="flex w-full flex-wrap gap-1.5 sm:pl-15">
                    {/* The API only manages admin accounts: never yourself, never a super admin. */}
                    {self ? (
                      <Link
                        to="/admin/security"
                        className="inline-flex h-9 items-center gap-1.5 border border-line px-3 text-sm text-muted transition-colors hover:border-brand hover:text-brand"
                      >
                        <KeyRound size={14} /> Manage in Security
                      </Link>
                    ) : s.role !== 'admin' ? (
                      <p className="inline-flex items-center gap-1.5 text-xs text-muted">
                        <Lock size={13} /> Super admin accounts can&apos;t be changed here.
                      </p>
                    ) : s.isBanned ? (
                      <Action icon={UserCheck} onClick={() => setDialog({ type: 'enable', staff: s })}>
                        Enable
                      </Action>
                    ) : (
                      <Action icon={UserX} danger onClick={() => setDialog({ type: 'disable', staff: s })}>
                        Disable
                      </Action>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <Pagination pagination={data?.pagination} onPage={(p) => go({ page: p })} disabled={isFetching} noun="accounts" />

      {/* Dialogs mount only while open, so each starts fresh. */}
      {dialog?.type === 'add' && <AddStaffDialog open onClose={close} onDone={finish} />}
      {dialog?.type === 'disable' && <DisableDialog open staff={dialog.staff} onClose={close} onDone={finish} />}
      {dialog?.type === 'enable' && <EnableDialog open staff={dialog.staff} onClose={close} onDone={finish} />}
    </div>
  );
}

function Action({ icon: Icon, danger = false, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex h-9 items-center gap-1.5 border border-line px-3 text-sm transition-colors ${
        danger ? 'text-brand hover:border-brand hover:bg-brand hover:text-white' : 'text-fg hover:border-brand hover:text-brand'
      }`}
    >
      <Icon size={14} /> {children}
    </button>
  );
}
