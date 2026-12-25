import { Ban, CircleStop, Loader2, Megaphone, RefreshCw, Repeat } from 'lucide-react';
import { useState } from 'react';

import Modal from '@/features/admin/components/Modal';
import Panel from '@/features/admin/components/Panel';
import { EmptyState, ErrorState, LoadingState } from '@/features/admin/components/States';
import FormAlert from '@/features/auth/components/FormAlert';
import { staffName } from '@/features/finance/config/finance.config';
import { formatDateTime } from '@/features/matches/utils/format';
import { CopyText } from '@/features/payments/components/PaymentParts';
import Button from '@/shared/components/ui/Button';

import { useCancelBroadcastMutation, useGetBroadcastQuery } from '../api/broadcastsApi';
import { formatCount, playersText, progressOf, sendingTime, telegramErrorText } from '../config/broadcast.config';
import { ButtonLinks } from './BroadcastDialog';
import BroadcastStatus from './BroadcastStatus';
import DeliveryList from './DeliveryList';
import MessagePreview from './MessagePreview';

const POLL_MS = 3000;

/** One broadcast (GET /app/broadcast/:id): progress, who got it, and content. Follows it live while it is being sent. */
export default function BroadcastDetail({ broadcastId, onFlash, onSendAgain, className = '' }) {
  const [live, setLive] = useState(true);
  const {
    data: b,
    error,
    isLoading,
    isFetching,
    refetch
  } = useGetBroadcastQuery(broadcastId, {
    skip: !broadcastId,
    refetchOnMountOrArgChange: true,
    pollingInterval: live ? POLL_MS : 0,
    skipPollingIfUnfocused: true
  });
  const [stopping, setStopping] = useState(false);

  const sending = b?.status === 'sending';
  if (b && sending !== live) setLive(sending);

  if (!broadcastId) {
    return (
      <section className={`hud flex items-center justify-center border border-line bg-surface ${className}`}>
        <EmptyState icon={Megaphone} title="Pick a broadcast" text="See the message, how many players received it, and stop one that is being sent." />
      </section>
    );
  }

  return (
    <Panel
      title="Broadcast"
      icon={Megaphone}
      className={className}
      bodyClassName="thin-scroll min-h-0 overscroll-contain overflow-y-auto p-4"
      right={
        <button
          type="button"
          onClick={refetch}
          disabled={isFetching}
          aria-label="Reload broadcast"
          className="grid h-8 w-8 place-items-center border border-line text-muted hover:border-brand hover:text-brand disabled:opacity-40"
        >
          <RefreshCw size={14} className={isFetching && !sending ? 'animate-spin' : ''} />
        </button>
      }
    >
      {isLoading ? (
        <LoadingState label="Loading broadcast" className="py-10" />
      ) : !b ? (
        error && <ErrorState error={error} onRetry={refetch} className="py-8" />
      ) : (
        <div className="space-y-4 text-[0.8125rem]">
          {error && <FormAlert tone="warn">Couldn’t refresh the progress. {error.message}</FormAlert>}
          <Progress b={b} />

          {b.error && (
            <p className="flex items-start gap-2 border-l-2 border-brand bg-brand/10 px-3 py-2">
              <Ban size={15} className="mt-0.5 shrink-0 text-brand" />
              <span className="min-w-0 break-words">{telegramErrorText(b.error)}</span>
            </p>
          )}

          <button
            type="button"
            onClick={() => (sending ? setStopping(true) : onSendAgain(b))}
            className="inline-flex h-10 w-full items-center justify-center gap-1.5 border border-line px-4 font-display text-sm font-bold tracking-wide uppercase hover:border-brand hover:text-brand"
          >
            {sending ? <CircleStop size={16} /> : <Repeat size={16} />} {sending ? 'Stop sending' : 'Send again'}
          </button>

          <dl>
            <Fact label="Started" value={formatDateTime(b.createdAt)} />
            <Fact label="Started by" value={staffName(b.createdBy)} />
            {b.finishedAt && <Fact label={b.status === 'cancelled' ? 'Stopped' : 'Finished'} value={formatDateTime(b.finishedAt)} />}
            {b.cancelledBy && <Fact label="Stopped by" value={staffName(b.cancelledBy)} />}
            {b.videoFileId && <Fact label="Video ID" value={<CopyText value={b.videoFileId} label="video ID" />} />}
          </dl>

          <DeliveryList broadcast={b} />

          <div className="space-y-3">
            <h3 className="font-display text-sm font-bold tracking-[0.15em] text-muted uppercase">Message</h3>
            <MessagePreview content={b} />
            {b.buttons?.length > 0 && <ButtonLinks buttons={b.buttons} />}
          </div>

          {stopping && (
            <StopDialog
              broadcast={b}
              open
              onClose={() => setStopping(false)}
              onDone={(flash) => {
                setStopping(false);
                onFlash(flash);
              }}
            />
          )}
        </div>
      )}
    </Panel>
  );
}

function Progress({ b }) {
  const { done, percent, left } = progressOf(b);
  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0">
          <span className="font-display text-4xl leading-none font-extrabold tabular-nums">{formatCount(b.sent)}</span>
          <span className="ml-2 text-muted">of {playersText(b.recipients)} received it</span>
        </p>
        <BroadcastStatus status={b.status} />
      </div>
      <div
        role="progressbar"
        aria-label="Players handled"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="h-2 overflow-hidden bg-surface-2"
      >
        <div
          className={`h-full transition-[width] duration-500 ${b.status === 'completed' ? 'bg-up' : b.status === 'sending' ? 'bg-warn' : 'bg-muted'}`}
          style={{ width: `${percent}%` }}
        />
      </div>
      <p className="text-xs text-muted">
        {b.status === 'sending'
          ? done === 0
            ? `Starting. Sending to everyone takes ${sendingTime(b.recipients)}.`
            : `${percent}% done, ${sendingTime(left)} left. It waits while match and payment messages go out.`
          : b.status === 'completed'
            ? 'Sending has finished.'
            : `Stopped with ${playersText(left)} left.`}
      </p>
      <dl className="grid grid-cols-3 gap-1.5 text-center">
        <Count label="Received" value={b.sent} />
        <Count label="Blocked the bot" value={b.blocked} />
        <Count label="Failed" value={b.failed} />
      </dl>
    </div>
  );
}

function StopDialog({ broadcast, open, onClose, onDone }) {
  const [cancel, { isLoading, error }] = useCancelBroadcastMutation();
  const submit = async () => {
    try {
      const res = await cancel(broadcast._id).unwrap();
      onDone(`Stopped. ${playersText(res.sent)} had already received it.`);
    } catch {
      /* shown in the dialog */
    }
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={isLoading}
      title="Stop this broadcast?"
      icon={CircleStop}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isLoading}>
            Close
          </Button>
          <Button onClick={submit} disabled={isLoading}>
            {isLoading ? <Loader2 size={18} className="animate-spin" /> : <CircleStop size={18} />} Stop sending
          </Button>
        </>
      }
    >
      <div className="space-y-3 text-sm">
        {error && <FormAlert title="Not stopped">{error.message}</FormAlert>}
        <p>
          The remaining players won’t get “{broadcast.title}”. Players who already received it keep it. You can’t continue it later, only
          send a new one.
        </p>
      </div>
    </Modal>
  );
}

function Count({ label, value }) {
  return (
    <div className="flex flex-col-reverse justify-end border border-line bg-bg px-1 py-1.5">
      <dt className="text-[0.625rem] tracking-wide text-muted uppercase">{label}</dt>
      <dd className="font-display text-lg leading-none font-bold tabular-nums">{formatCount(value)}</dd>
    </div>
  );
}

function Fact({ label, value }) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-3 border-b border-line/60 py-1">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd className="min-w-0 truncate text-right">{value}</dd>
    </div>
  );
}
