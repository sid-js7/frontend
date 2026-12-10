import { ChevronRight, HandCoins, Landmark, Receipt, Scale } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import ButtonGroup from '@/features/admin/components/ButtonGroup';
import Flash from '@/features/admin/components/Flash';
import Pagination from '@/features/admin/components/Pagination';
import Panel from '@/features/admin/components/Panel';
import { EmptyState, ErrorState, LoadingState } from '@/features/admin/components/States';
import { BarList, Row, SubHead } from '@/features/dashboard/components/DashboardParts';
import { addDays, todayIST } from '@/features/dashboard/utils/dashboard.util';
import { formatShort } from '@/features/matches/utils/format';
import { money } from '@/features/wallets/utils/wallet.util';
import Button from '@/shared/components/ui/Button';
import { SITE } from '@/shared/config/site.config';

import { isObjectId, useGetExpenseSummaryQuery, useGetOwnerWithdrawalLimitQuery, useListFinanceEntriesQuery } from '../api/financeApi';
import EntryDetail from '../components/EntryDetail';
import EntryDialog from '../components/EntryDialog';
import { CashSplit, EntryStatus } from '../components/FinanceParts';
import { ENTRY_TYPE, EXPENSE_CATEGORY, PAID_FROM, STATUS_TABS, staffName, TYPE_TABS } from '../config/finance.config';

const PAGE_SIZE = 20;
const EXPENSE_RANGES = [
  { value: 'month', label: 'This month' },
  { value: '90d', label: '90 days' },
  { value: '365d', label: '1 year' },
  { value: 'all', label: 'All time' }
];
/** India-time ISO bounds for an expense range. */
function expenseRange(value) {
  const today = todayIST();
  const from =
    value === 'month' ? `${today.slice(0, 8)}01` : value === '90d' ? addDays(today, -89) : value === '365d' ? addDays(today, -364) : null;
  return from ? { from: `${from}T00:00:00+05:30`, to: `${today}T23:59:59.999+05:30` } : {};
}

/**
 * Platform finance (super admins): the business's own money — capital the
 * owner puts in, bills paid, and money the owner takes out. Each entry
 * posts a ledger transaction; wrong ones are voided, never edited. Filters
 * and the open entry live in the URL (?type=, ?status=, ?page=, ?id=).
 */
export default function FinancePage() {
  const [params, setParams] = useSearchParams();
  const get = (k) => params.get(k) ?? '';
  const type = TYPE_TABS.some((t) => t.value === get('type')) ? get('type') : '';
  const status = STATUS_TABS.some((t) => t.value === get('status')) ? get('status') : '';
  const page = Math.max(1, Number.parseInt(get('page'), 10) || 1);
  const selected = isObjectId(get('id')) ? get('id') : null;
  const expRange = EXPENSE_RANGES.some((r) => r.value === get('exp')) ? get('exp') : 'month';

  const [dialog, setDialog] = useState(null); // entry type being recorded
  const [flash, setFlash] = useState(null);

  const limitQ = useGetOwnerWithdrawalLimitQuery();
  const expenseArgs = useMemo(() => expenseRange(expRange), [expRange]);
  const expensesQ = useGetExpenseSummaryQuery(expenseArgs);
  const listQ = useListFinanceEntriesQuery({ page, limit: PAGE_SIZE, type, status });

  useEffect(() => {
    document.title = `Platform finance — ${SITE.name} Admin`;
  }, []);

  const update = (patch, { keepPage = false } = {}) => {
    const p = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? p.set(k, String(v)) : p.delete(k)));
    if (!keepPage && !('page' in patch)) p.delete('page');
    setParams(p, { replace: true });
  };

  const recorded = (entry) => {
    setDialog(null);
    const cfg = ENTRY_TYPE[entry?.type];
    setFlash({
      tone: entry?.shortfallAcknowledged ? 'warn' : 'ok',
      text: `${cfg?.long ?? 'Entry'} of ${money(entry?.amount)} recorded${entry?.shortfallAcknowledged ? ' above the free cash (kept in the audit log)' : ''}.`
    });
  };

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-2xl leading-none font-bold tracking-wide uppercase">Platform finance</p>
          <p className="mt-1 text-xs text-muted">
            The business’s own money. Record each movement after it happens in the bank — entries are voided, never edited.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {Object.entries(ENTRY_TYPE).map(([t, cfg]) => {
            const Icon = cfg.icon;
            return (
              <Button key={t} size="sm" variant={t === 'expense' ? 'primary' : 'outline'} onClick={() => setDialog(t)}>
                <Icon size={15} /> {t === 'capital_injection' ? 'Add capital' : t === 'expense' ? 'Record expense' : 'Owner withdrawal'}
              </Button>
            );
          })}
        </div>
      </div>

      <Flash flash={flash} onDismiss={() => setFlash(null)} />

      <div className="grid items-start gap-3 lg:grid-cols-12">
        <PositionPanel q={limitQ} className="lg:col-span-5" />
        <ExpensesPanel q={expensesQ} range={expRange} onRange={(v) => update({ exp: v === 'month' ? '' : v }, { keepPage: true })} className="lg:col-span-7" />
      </div>

      <Panel
        title="Entries"
        icon={Scale}
        bodyClassName=""
        right={<span className="text-xs text-muted tabular-nums">{listQ.data ? `${listQ.data.pagination.totalDocs} total` : ''}</span>}
      >
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-2.5">
          <ButtonGroup size="sm" label="Entry type" options={TYPE_TABS} value={type} onChange={(v) => update({ type: v })} />
          <ButtonGroup size="sm" label="Status" options={STATUS_TABS} value={status} onChange={(v) => update({ status: v })} />
        </div>
        {listQ.isLoading ? (
          <LoadingState label="Loading entries" />
        ) : listQ.error ? (
          <ErrorState error={listQ.error} onRetry={listQ.refetch} />
        ) : !listQ.data?.items.length ? (
          <EmptyState
            icon={Landmark}
            title={type || status ? 'Nothing matches' : 'No entries yet'}
            text={type || status ? 'Try another filter.' : 'Start by recording the capital the owner put into the business account.'}
          />
        ) : (
          <EntriesTable items={listQ.data.items} onOpen={(id) => update({ id }, { keepPage: true })} />
        )}
        {listQ.data?.pagination?.totalPages > 1 && (
          <div className="border-t border-line px-4 py-3">
            <Pagination pagination={listQ.data.pagination} onPage={(p) => update({ page: p > 1 ? p : '' }, { keepPage: true })} disabled={listQ.isFetching} noun="entries" />
          </div>
        )}
      </Panel>

      {dialog && <EntryDialog open type={dialog} limit={limitQ.data} onClose={() => setDialog(null)} onDone={recorded} />}
      {selected && (
        <EntryDetail
          key={selected}
          open
          id={selected}
          onClose={() => update({ id: '' }, { keepPage: true })}
          onVoided={(e) => {
            update({ id: '' }, { keepPage: true });
            setFlash({ tone: 'ok', text: `${ENTRY_TYPE[e?.type]?.long ?? 'Entry'} of ${money(e?.amount)} voided; its ledger transaction was reversed.` });
          }}
        />
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- position */

function PositionPanel({ q, className }) {
  const l = q.data;
  return (
    <Panel title="What the owner can take out" icon={HandCoins} className={className}>
      {q.isLoading ? (
        <LoadingState label="Adding up cash" />
      ) : q.error ? (
        <ErrorState error={q.error} onRetry={q.refetch} />
      ) : l ? (
        <div className="space-y-4 text-[0.8125rem]">
          <div>
            <p className="text-[0.6875rem] font-semibold tracking-wider text-muted uppercase">Available now</p>
            <p className={`font-display text-4xl leading-none font-extrabold tabular-nums ${l.available > 0 ? 'text-up' : ''}`}>{money(l.available)}</p>
            {l.available < Math.max(0, l.freeCash) && (
              <p className="mt-1 text-xs text-muted">
                Limited by platform cash: {money(l.freeCash - l.available)} of the free cash is still with the gateway or set aside for payouts.
              </p>
            )}
          </div>

          <CashSplit cashTotal={l.cash.total} owed={l.owed.total} reserve={l.reserve} free={l.freeCash} />

          <div className="grid gap-x-5 gap-y-3 sm:grid-cols-2">
            <dl>
              <SubHead>Cash held</SubHead>
              <Row label="Gateway" value={money(l.cash.gateway)} />
              <Row label="Business account" value={money(l.cash.platform)} />
              <Row label="Payout" value={money(l.cash.payout)} />
              <Row label="Total" value={money(l.cash.total)} strong />
            </dl>
            <dl>
              <SubHead>Owed to players</SubHead>
              <Row label="Cash" value={money(l.owed.playerCash)} />
              <Row label="Bonus" value={money(l.owed.playerBonus)} />
              <Row label="Match escrow" value={money(l.owed.escrow)} />
              <Row label="Withdrawals held" value={money(l.owed.payoutHold)} />
              <Row label="Total" value={money(l.owed.total)} strong />
            </dl>
          </div>

          <dl className="border-t border-line pt-1">
            <Row label="Reserve always kept" value={money(l.reserve)} />
            <Row label="Free cash" value={money(l.freeCash)} tone={l.freeCash < 0 ? 'text-brand' : ''} strong />
          </dl>
        </div>
      ) : null}
    </Panel>
  );
}

/* ---------------------------------------------------------------- expenses */

function ExpensesPanel({ q, range, onRange, className }) {
  const x = q.data;
  return (
    <Panel title="Expenses" icon={Receipt} className={className}>
      <div className="thin-scroll -mt-1 mb-4 max-w-full overflow-x-auto">
        <ButtonGroup size="sm" label="Expense period" options={EXPENSE_RANGES} value={range} onChange={onRange} />
      </div>
      {q.isLoading ? (
        <LoadingState label="Adding up bills" />
      ) : q.error ? (
        <ErrorState error={q.error} onRetry={q.refetch} />
      ) : x ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[0.6875rem] font-semibold tracking-wider text-muted uppercase">Spent</p>
              <p className="font-display text-4xl leading-none font-extrabold tabular-nums">{money(x.total.amount)}</p>
            </div>
            <p className="text-xs text-muted">
              {x.total.count} {x.total.count === 1 ? 'bill' : 'bills'} · voided entries left out
            </p>
          </div>
          <BarList
            rows={x.byCategory.map((c) => ({
              key: c.category,
              label: EXPENSE_CATEGORY[c.category] ?? c.category,
              value: c.amount,
              sub: c.paidFrom?.owner > 0 ? `${money(c.paidFrom.owner)} by owner` : `×${c.count}`
            }))}
            format={money}
            empty="No expenses recorded in this period."
          />
          {x.byCategory.some((c) => c.paidFrom?.owner > 0) && (
            <p className="text-xs text-muted">Bills the owner paid personally count as capital they put in.</p>
          )}
        </div>
      ) : null}
    </Panel>
  );
}

/* ----------------------------------------------------------------- entries */

function EntriesTable({ items, onOpen }) {
  const head = 'py-2 font-bold';
  return (
    // `relative`: the screen-reader-only caption/label are absolutely positioned;
    // without a positioned scroll box they escape it and widen the page on phones.
    <div className="thin-scroll relative overflow-x-auto">
      <table className="w-full min-w-[44rem] text-left text-sm">
        <caption className="sr-only">Platform finance entries, newest first</caption>
        <thead className="border-b border-line font-display text-xs tracking-widest text-muted uppercase">
          <tr>
            <th scope="col" className={`${head} pr-3 pl-4`}>Moved on</th>
            <th scope="col" className={`${head} px-3`}>Type</th>
            <th scope="col" className={`${head} px-3`}>Details</th>
            <th scope="col" className={`${head} px-3`}>Reference</th>
            <th scope="col" className={`${head} px-3 text-right`}>Amount</th>
            <th scope="col" className={`${head} px-3`}>Status</th>
            <th scope="col" className={`${head} pr-4 pl-3`}>
              <span className="sr-only">Open</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {items.map((e) => {
            const cfg = ENTRY_TYPE[e.type] ?? { label: e.type, sign: 1, icon: Scale, tone: '' };
            const Icon = cfg.icon;
            const voided = e.status === 'voided';
            return (
              <tr key={e._id} className="group relative transition-colors hover:bg-surface-2">
                <td className="py-2.5 pr-3 pl-4 whitespace-nowrap text-muted">{formatShort(e.occurredOn)}</td>
                <td className="px-3 py-2.5">
                  <span className="inline-flex items-center gap-1.5 font-semibold whitespace-nowrap">
                    <Icon size={14} className="text-brand" /> {cfg.label}
                  </span>
                </td>
                <td className="max-w-[16rem] px-3 py-2.5">
                  <p className="truncate">
                    {e.type === 'expense'
                      ? `${EXPENSE_CATEGORY[e.category] ?? e.category} · ${PAID_FROM[e.paidFrom]?.label ?? e.paidFrom}`
                      : e.note || '—'}
                  </p>
                  <p className="truncate text-xs text-muted">by {staffName(e.createdBy)}</p>
                </td>
                <td className="px-3 py-2.5 font-mono text-xs">{e.reference || '—'}</td>
                <td className={`px-3 py-2.5 text-right font-semibold whitespace-nowrap tabular-nums ${voided ? 'text-muted line-through' : cfg.tone}`}>
                  {cfg.sign > 0 ? '+' : '−'}
                  {money(e.amount)}
                </td>
                <td className="px-3 py-2.5">
                  <EntryStatus status={e.status} />
                </td>
                <td className="pr-4 pl-3 text-muted group-hover:text-brand">
                  {/* Stretched button: the whole row opens the entry, one tab stop. */}
                  <button type="button" onClick={() => onOpen(e._id)} className="after:absolute after:inset-0" aria-label={`Open ${cfg.label} of ${money(e.amount)}`}>
                    <ChevronRight size={16} />
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
