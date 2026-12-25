import { Image, Loader2, Megaphone, MousePointerClick, Plus, RefreshCw, Video } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import ButtonGroup from '@/features/admin/components/ButtonGroup';
import Flash from '@/features/admin/components/Flash';
import MobileBack from '@/features/admin/components/MobileBack';
import Pagination from '@/features/admin/components/Pagination';
import Panel from '@/features/admin/components/Panel';
import { EmptyState, ErrorState, LoadingState } from '@/features/admin/components/States';
import { useScrollTopOnPick } from '@/features/admin/hooks/useScrollTopOnPick';
import { toFlash } from '@/features/admin/utils/flash';
import { formatShort } from '@/features/matches/utils/format';
import Button from '@/shared/components/ui/Button';
import { SITE } from '@/shared/config/site.config';

import { isObjectId, useListBroadcastsQuery } from '../api/broadcastsApi';
import BroadcastDetail from '../components/BroadcastDetail';
import BroadcastDialog from '../components/BroadcastDialog';
import BroadcastStatus from '../components/BroadcastStatus';
import { formatCount, progressOf, STATUS_FILTERS } from '../config/broadcast.config';

const PAGE_SIZE = 20;
const POLL_MS = 5000;

/**
 * Broadcasts (super admin only): one Telegram message to every player.
 * Start one, follow it while it is sent, stop it, and look back at earlier
 * ones, or send one again. The filter and the open broadcast live in the URL (?status=, ?id=).
 */
export default function BroadcastsPage() {
  const [params, setParams] = useSearchParams();
  const get = (k) => params.get(k) ?? '';

  const status = STATUS_FILTERS.some((f) => f.value === get('status')) ? get('status') : '';
  const page = Math.max(1, Number.parseInt(get('page'), 10) || 1);
  const selected = isObjectId(get('id')) ? get('id') : null;
  useScrollTopOnPick(selected);

  const [flash, setFlash] = useState(null);
  // null = closed; { template } = the form, filled from that broadcast if any.
  const [writing, setWriting] = useState(null);

  // Polls only while something in the list is being sent.
  const [live, setLive] = useState(false);
  const { data, error, isLoading, isFetching, refetch } = useListBroadcastsQuery(
    { page, limit: PAGE_SIZE, status },
    { refetchOnMountOrArgChange: true, pollingInterval: live ? POLL_MS : 0, skipPollingIfUnfocused: true }
  );
  const items = data?.items ?? [];
  const running = items.find((b) => b.status === 'sending') ?? null;
  if (Boolean(running) !== live) setLive(Boolean(running));

  useEffect(() => {
    document.title = `Broadcasts — ${SITE.name} Admin`;
  }, []);

  const update = (patch, { keepPage = false } = {}) => {
    const p = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? p.set(k, String(v)) : p.delete(k)));
    if (!keepPage && !('page' in patch)) p.delete('page');
    setParams(p, { replace: true });
  };

  const started = (b) => {
    setWriting(null);
    setFlash(null);
    // Its detail opens and shows the progress.
    update({ id: b._id, status: '' });
  };

  return (
    <div className="flex flex-col gap-3 lg:h-[calc(100dvh-7rem)] lg:min-h-[28rem]">
      {/* Header */}
      <div className="flex shrink-0 flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-2xl leading-none font-bold tracking-wide uppercase">Broadcasts</p>
          <p className="mt-1 text-xs text-muted">
            One Telegram message from the bot to every player who isn’t banned. To write to one player, open them under Players.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ButtonGroup label="Broadcast status" options={STATUS_FILTERS} value={status} onChange={(v) => update({ status: v })} />
          <Button size="sm" onClick={() => setWriting({ template: null })}>
            <Plus size={16} /> New broadcast
          </Button>
        </div>
      </div>

      {flash && (
        <div className="shrink-0">
          <Flash flash={flash} onDismiss={() => setFlash(null)} />
        </div>
      )}

      <div className="grid gap-3 lg:min-h-0 lg:flex-1 lg:grid-cols-12 lg:grid-rows-1">
        {/* List */}
        <Panel
          title="Broadcasts"
          icon={Megaphone}
          className={`min-h-0 lg:col-span-7 ${selected ? 'max-lg:hidden' : ''}`}
          bodyClassName="flex min-h-0 flex-col"
          right={
            <span className="inline-flex items-center gap-2 text-xs text-muted tabular-nums">
              {isFetching && !live && <Loader2 size={13} className="animate-spin" />}
              {formatCount(data?.pagination?.totalDocs)} found
              <button type="button" onClick={refetch} aria-label="Reload" className="hover:text-brand">
                <RefreshCw size={13} />
              </button>
            </span>
          }
        >
          <div className="thin-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain" aria-busy={isFetching}>
            {isLoading ? (
              <LoadingState label="Loading broadcasts" className="py-10" />
            ) : error && !data ? (
              <ErrorState error={error} onRetry={refetch} className="py-8" />
            ) : items.length === 0 ? (
              <EmptyState
                icon={Megaphone}
                title="No broadcasts"
                text={status ? 'Nothing matches this filter.' : 'Messages you send to all players are listed here.'}
                className="py-10"
              />
            ) : (
              <ul className="divide-y divide-line">
                {items.map((b) => (
                  <BroadcastRow key={b._id} b={b} on={b._id === selected} onClick={() => update({ id: b._id }, { keepPage: true })} />
                ))}
              </ul>
            )}
          </div>

          {(data?.pagination?.totalPages ?? 1) > 1 && (
            <div className="shrink-0 border-t border-line px-4 py-2">
              <Pagination
                pagination={data.pagination}
                onPage={(n) => update({ page: n > 1 ? n : '' })}
                disabled={isFetching && !live}
                noun="broadcasts"
              />
            </div>
          )}
        </Panel>

        {selected && <MobileBack onClick={() => update({ id: '' }, { keepPage: true })} label="All broadcasts" />}
        {/* Detail */}
        <BroadcastDetail
          key={selected ?? 'none'}
          broadcastId={selected}
          onFlash={(f) => setFlash(toFlash(f))}
          onSendAgain={(template) => setWriting({ template })}
          className={`min-h-80 lg:col-span-5 lg:min-h-0 ${selected ? '' : 'max-lg:hidden'}`}
        />
      </div>

      {writing && (
        <BroadcastDialog open template={writing.template} busyWith={running} onClose={() => setWriting(null)} onDone={started} />
      )}
    </div>
  );
}

function BroadcastRow({ b, on, onClick }) {
  const { percent } = progressOf(b);
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        aria-pressed={on}
        className={`flex w-full items-center gap-3 border-l-2 px-4 py-2.5 text-left transition-colors ${
          on ? 'border-brand bg-brand/5' : 'border-transparent hover:bg-surface-2/60'
        }`}
      >
        <span className="min-w-0 flex-1">
          <span className="flex min-w-0 items-center gap-1.5 text-sm">
            <span className="truncate font-semibold">{b.title}</span>
            {b.imageUrl && <Image size={13} className="shrink-0 text-muted" aria-label="Has an image" />}
            {b.videoFileId && <Video size={13} className="shrink-0 text-muted" aria-label="Has a video" />}
            {b.buttons?.length > 0 && <MousePointerClick size={13} className="shrink-0 text-muted" aria-label="Has buttons" />}
          </span>
          <span className="block truncate text-xs text-muted">{b.message}</span>
          <span className="mt-0.5 block text-[0.6875rem] text-muted tabular-nums">{formatShort(b.createdAt)}</span>
        </span>
        <span className="flex shrink-0 flex-col items-end gap-1">
          <span className="text-xs tabular-nums">
            <b>{formatCount(b.sent)}</b> <span className="text-muted">of {formatCount(b.recipients)}</span>
          </span>
          <BroadcastStatus status={b.status} />
          {b.status === 'sending' && <span className="text-[0.6875rem] text-muted tabular-nums">{percent}%</span>}
        </span>
      </button>
    </li>
  );
}
