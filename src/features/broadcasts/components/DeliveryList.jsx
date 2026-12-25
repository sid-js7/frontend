import { Loader2, Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import ButtonGroup from '@/features/admin/components/ButtonGroup';
import Pagination from '@/features/admin/components/Pagination';
import { ErrorState, LoadingState } from '@/features/admin/components/States';
import { formatShort } from '@/features/matches/utils/format';
import { playerHandle, playerName } from '@/features/players/utils/player.util';

import { useListBroadcastPlayersQuery } from '../api/broadcastsApi';
import { DELIVERY_FILTERS, DELIVERY_STATUS, deliveryReason, progressOf } from '../config/broadcast.config';

const PAGE_SIZE = 10;

/** Who got a broadcast and who did not (GET /app/broadcast/:id/players). */
export default function DeliveryList({ broadcast: b }) {
  const [status, setStatus] = useState('');
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const { data, error, isLoading, isFetching, isUninitialized, refetch } = useListBroadcastPlayersQuery(
    { id: b._id, status, search, page, limit: PAGE_SIZE },
    { refetchOnMountOrArgChange: true }
  );
  const items = data?.items ?? [];

  // Load again whenever the counts above change, so the list grows with them.
  const { done } = progressOf(b);
  useEffect(() => {
    if (!isUninitialized) refetch();
  }, [done, isUninitialized, refetch]);

  // Broadcasts sent before results were kept have counts but no list.
  const expected = status ? b[status] : done;
  const notKept = !search && !isFetching && expected > 0 && data?.pagination?.totalDocs === 0;

  return (
    <section aria-label="Players" className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-display text-sm font-bold tracking-[0.15em] text-muted uppercase">
          Players {isFetching && b.status !== 'sending' && <Loader2 size={13} className="animate-spin" />}
        </h3>
        <ButtonGroup
          label="Result"
          size="sm"
          options={DELIVERY_FILTERS}
          value={status}
          onChange={(v) => {
            setStatus(v);
            setPage(1);
          }}
        />
      </div>

      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          setSearch(input.trim());
          setPage(1);
        }}
        className="flex items-center border border-line bg-bg"
      >
        <Search size={14} className="ml-3 shrink-0 text-muted" />
        <label htmlFor="delivery-search" className="sr-only">
          Search players in this broadcast
        </label>
        <input
          id="delivery-search"
          value={input}
          maxLength={100}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Name, @username or Telegram id"
          className="h-9 min-w-0 flex-1 bg-transparent px-2 text-sm focus:outline-none"
        />
        {search && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setInput('');
              setSearch('');
              setPage(1);
            }}
            className="grid h-9 w-9 place-items-center text-muted hover:text-brand"
          >
            <X size={14} />
          </button>
        )}
      </form>

      {isLoading ? (
        <LoadingState label="Loading players" className="py-6" />
      ) : error ? (
        <ErrorState error={error} onRetry={refetch} className="py-6" />
      ) : items.length === 0 ? (
        <p className="py-2 text-muted">
          {notKept
            ? 'The names were not saved for this broadcast. Only the counts are known.'
            : search
              ? 'Not in this list. They may be banned, have joined later, or not have been tried yet.'
              : done === 0
                ? 'Nobody has been tried yet.'
                : 'No players with this result.'}
        </p>
      ) : (
        <ul className="divide-y divide-line border border-line bg-bg">
          {items.map((d) => (
            <DeliveryRow key={d._id} d={d} />
          ))}
        </ul>
      )}

      <Pagination pagination={data?.pagination} onPage={setPage} disabled={isFetching && b.status !== 'sending'} noun="players" />
    </section>
  );
}

function DeliveryRow({ d }) {
  const { player } = d;
  const s = DELIVERY_STATUS[d.status];
  const reason = deliveryReason(d);
  return (
    <li className="flex items-start justify-between gap-3 px-3 py-2">
      <div className="min-w-0">
        {player ? (
          <Link to={`/admin/players?id=${player._id}`} className="block truncate font-semibold hover:text-brand">
            {playerName(player) ?? 'Player'}
          </Link>
        ) : (
          <span className="text-muted">Deleted player</span>
        )}
        {player && (
          <p className="truncate text-[0.6875rem] text-muted">
            {[playerHandle(player), `TG ${player.telegramId}`].filter(Boolean).join(' · ')}
          </p>
        )}
        {reason && <p className="mt-0.5 text-xs break-words">{reason}</p>}
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <span className={`font-display text-xs font-bold tracking-wide uppercase ${s?.cls ?? ''}`}>{s?.label ?? d.status}</span>
        <span className="text-[0.6875rem] text-muted tabular-nums">{formatShort(d.at)}</span>
      </div>
    </li>
  );
}
