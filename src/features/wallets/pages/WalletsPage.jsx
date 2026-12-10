import { Landmark, Search, Users, Wallet, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import MobileBack from '@/features/admin/components/MobileBack';
import { useScrollTopOnPick } from '@/features/admin/hooks/useScrollTopOnPick';
import ButtonGroup from '@/features/admin/components/ButtonGroup';
import Pagination from '@/features/admin/components/Pagination';
import Panel from '@/features/admin/components/Panel';
import { EmptyState, ErrorState, LoadingState } from '@/features/admin/components/States';
import { SITE } from '@/shared/config/site.config';

import { isObjectId, useGetWalletOverviewQuery, useListWalletsQuery } from '../api/walletsApi';
import LedgerCheck from '../components/LedgerCheck';
import TransactionDialog from '../components/TransactionDialog';
import WalletDetail from '../components/WalletDetail';
import { money, ownerLabel, SYSTEM_ORDER, WALLET_TYPE_HINT, WALLET_TYPE_LABEL, walletName } from '../utils/wallet.util';

const PAGE_SIZE = 25;
const control = 'h-8 border border-line bg-bg px-2 text-xs focus:border-brand focus:outline-none';

const PLAYER_TYPES = [
  { value: '', label: 'Cash + bonus' },
  { value: 'user_cash', label: 'Cash' },
  { value: 'user_bonus', label: 'Bonus' }
];
const STATUS_OPTIONS = [
  { value: '', label: 'Any status' },
  { value: 'active', label: 'Active' },
  { value: 'blocked', label: 'Blocked' }
];

/**
 * Wallets (GET /app/wallet…): the platform's own wallets across the top,
 * player wallets in a list, and the picked wallet's ledger history. Read-only:
 * balances change only through deposits, matches, payouts and referrals.
 * On desktop the page fits the screen and each box scrolls on its own.
 */
export default function WalletsPage() {
  const [params, setParams] = useSearchParams();
  const selected = isObjectId(params.get('wallet')) ? params.get('wallet') : null;
  const [txId, setTxId] = useState(null);
  useScrollTopOnPick(selected);

  useEffect(() => {
    document.title = `Wallets — ${SITE.name} Admin`;
  }, []);

  const select = (id) => {
    const p = new URLSearchParams(params);
    if (id) p.set('wallet', String(id));
    else p.delete('wallet');
    setParams(p, { replace: true });
  };

  return (
    <div className="flex flex-col gap-3 lg:h-[calc(100dvh-7rem)] lg:min-h-[28rem]">
      {/* Header */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-2xl leading-none font-bold tracking-wide uppercase">Wallets &amp; ledger</p>
          <p className="mt-1 text-xs text-muted">Every balance is backed by double-entry ledger transactions. Read-only.</p>
        </div>
        <LedgerCheck onOpenWallet={select} />
      </div>

      <SystemStrip selected={selected} onSelect={select} />

      <div className="grid gap-3 lg:min-h-0 lg:flex-1 lg:grid-cols-12 lg:grid-rows-1">
        <PlayerWallets selected={selected} onSelect={select} className={`min-h-0 lg:col-span-5 ${selected ? 'max-lg:hidden' : ''}`} />
        {selected && <MobileBack onClick={() => select(null)} label="All wallets" />}
        <WalletDetail
          key={selected ?? 'none'}
          walletId={selected}
          onOpenTransaction={setTxId}
          className={`min-h-80 lg:col-span-7 lg:min-h-0 ${selected ? '' : 'max-lg:hidden'}`}
        />
      </div>

      {txId && (
        <TransactionDialog
          id={txId}
          onClose={() => setTxId(null)}
          onOpenWallet={(id) => {
            setTxId(null);
            select(id);
          }}
        />
      )}
    </div>
  );
}

/* ---------------------------------------------------------- system strip */

/** Platform wallets as cards (from GET /app/wallet?ownerType=system), plus player totals. */
function SystemStrip({ selected, onSelect }) {
  const sysQ = useListWalletsQuery({ ownerType: 'system', limit: 50 });
  const overviewQ = useGetWalletOverviewQuery();

  if (sysQ.isLoading) {
    return (
      <div className="grid shrink-0 grid-cols-2 gap-2 sm:grid-cols-5">
        {Array.from({ length: 10 }, (_, i) => (
          <div key={i} className="h-[4.25rem] animate-pulse border border-line bg-surface" />
        ))}
      </div>
    );
  }
  if (sysQ.error) return <ErrorState error={sysQ.error} onRetry={sysQ.refetch} className="hud shrink-0 border border-line bg-surface !py-5" />;

  const system = [...(sysQ.data?.items ?? [])].sort(
    (a, b) => SYSTEM_ORDER.indexOf(a.walletType) - SYSTEM_ORDER.indexOf(b.walletType)
  );
  const playerTotal = (type) => (overviewQ.data ?? []).find((r) => r._id?.ownerType === 'user' && r._id?.walletType === type);

  return (
    <div className="grid shrink-0 grid-cols-2 gap-2 sm:grid-cols-5">
      {system.map((w) => (
        <button
          key={w._id}
          type="button"
          onClick={() => onSelect(w._id)}
          aria-pressed={selected === w._id}
          title={WALLET_TYPE_HINT[w.walletType]}
          className={`relative min-w-0 overflow-hidden border bg-surface px-3 py-2 text-left transition-colors ${
            selected === w._id ? 'border-brand' : 'border-line hover:border-fg/30'
          }`}
        >
          <span className={`absolute inset-x-0 top-0 h-0.5 ${selected === w._id ? 'bg-brand' : 'bg-fg/10'}`} />
          <span className="flex items-center gap-1.5 truncate text-[0.6875rem] font-semibold tracking-wider text-muted uppercase">
            <Landmark size={12} className="shrink-0 text-brand" /> {walletName(w)}
          </span>
          <span className={`mt-0.5 block truncate font-display text-xl leading-tight font-bold tabular-nums ${w.balance < 0 ? 'text-brand' : ''}`}>
            {money(w.balance)}
          </span>
        </button>
      ))}
      {['user_cash', 'user_bonus'].map((type) => {
        const t = playerTotal(type);
        return (
          <div key={type} className="relative min-w-0 overflow-hidden border border-dashed border-line bg-surface-2/40 px-3 py-2">
            <span className="flex items-center gap-1.5 truncate text-[0.6875rem] font-semibold tracking-wider text-muted uppercase">
              <Users size={12} className="shrink-0 text-brand" /> All {WALLET_TYPE_LABEL[type].toLowerCase()}
            </span>
            <span className="mt-0.5 block truncate font-display text-xl leading-tight font-bold tabular-nums">
              {t ? money(t.totalBalance) : '—'}
            </span>
            {t && <span className="absolute top-2 right-2 text-[0.625rem] text-muted tabular-nums">{t.walletCount} wallets</span>}
          </div>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------- player wallets */

function PlayerWallets({ selected, onSelect, className }) {
  const [walletType, setWalletType] = useState('');
  const [status, setStatus] = useState('');
  const [ownerInput, setOwnerInput] = useState('');
  const [owner, setOwner] = useState('');
  const [ownerError, setOwnerError] = useState(null);
  const [page, setPage] = useState(1);

  const { data, error, isLoading, isFetching, refetch } = useListWalletsQuery({
    ownerType: 'user',
    walletType,
    status,
    owner,
    page,
    limit: PAGE_SIZE
  });
  const items = data?.items ?? [];

  const filter = (fn) => {
    setPage(1);
    fn();
  };
  const onFind = (e) => {
    e.preventDefault();
    const v = ownerInput.trim();
    if (v && !isObjectId(v)) {
      setOwnerError('Paste a player’s user id (24 characters).');
      return;
    }
    setOwnerError(null);
    filter(() => setOwner(v));
  };

  return (
    <Panel
      title="Player wallets"
      icon={Users}
      className={className}
      bodyClassName="flex min-h-0 flex-col"
      right={<span className="text-xs text-muted tabular-nums">{data?.pagination?.totalDocs ?? 0}</span>}
    >
      <div className="shrink-0 space-y-2 border-b border-line bg-surface-2/40 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <ButtonGroup size="sm" label="Wallet type" options={PLAYER_TYPES} value={walletType} onChange={(v) => filter(() => setWalletType(v))} />
          <label htmlFor="wallet-status" className="sr-only">
            Status
          </label>
          <select id="wallet-status" value={status} onChange={(e) => filter(() => setStatus(e.target.value))} className={control}>
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <form onSubmit={onFind} role="search" className="flex items-center border border-line bg-bg">
          <Search size={14} className="ml-2.5 shrink-0 text-muted" />
          <label htmlFor="wallet-owner" className="sr-only">
            Player user id
          </label>
          <input
            id="wallet-owner"
            value={ownerInput}
            onChange={(e) => setOwnerInput(e.target.value)}
            placeholder="Player user id"
            className="h-8 min-w-0 flex-1 bg-transparent px-2 font-mono text-xs focus:outline-none"
          />
          {owner && (
            <button
              type="button"
              aria-label="Clear"
              onClick={() => {
                setOwnerInput('');
                filter(() => setOwner(''));
              }}
              className="grid h-8 w-8 place-items-center text-muted hover:text-brand"
            >
              <X size={14} />
            </button>
          )}
        </form>
        {ownerError && <p className="text-xs text-brand">{ownerError}</p>}
      </div>

      <div className="thin-scroll min-h-0 overscroll-contain flex-1 overflow-y-auto" aria-busy={isFetching}>
        {isLoading ? (
          <LoadingState label="Loading wallets" className="py-10" />
        ) : error ? (
          <ErrorState error={error} onRetry={refetch} className="py-8" />
        ) : items.length === 0 ? (
          <EmptyState icon={Wallet} title="No wallets" text="No player wallet matches these filters." className="py-10" />
        ) : (
          <ul className="divide-y divide-line">
            {items.map((w) => {
              const on = selected === w._id;
              return (
                <li key={w._id}>
                  <button
                    type="button"
                    onClick={() => onSelect(w._id)}
                    aria-pressed={on}
                    className={`flex w-full items-center gap-3 border-l-2 px-4 py-2.5 text-left transition-colors ${
                      on ? 'border-brand bg-brand/5' : 'border-transparent hover:bg-surface-2/60'
                    }`}
                  >
                    <span
                      className={`grid h-8 w-8 shrink-0 -skew-x-6 place-items-center font-display text-xs font-bold uppercase ${
                        w.walletType === 'user_bonus' ? 'bg-gold/15 text-gold' : 'bg-[var(--series-1)]/15 text-[var(--series-1)]'
                      }`}
                    >
                      {w.walletType === 'user_bonus' ? 'B' : '₹'}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{ownerLabel(w)}</span>
                      <span className="block truncate text-[0.6875rem] text-muted">
                        {walletName(w)}
                        {w.status === 'blocked' && <span className="ml-1.5 font-semibold text-brand uppercase">· blocked</span>}
                      </span>
                    </span>
                    <span className="shrink-0 font-semibold tabular-nums">{money(w.balance)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {(data?.pagination?.totalPages ?? 1) > 1 && (
        <div className="shrink-0 border-t border-line px-4 py-2">
          <Pagination pagination={data.pagination} onPage={setPage} disabled={isFetching} noun="wallets" />
        </div>
      )}
    </Panel>
  );
}
