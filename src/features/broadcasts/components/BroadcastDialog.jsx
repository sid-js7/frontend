import { ArrowLeft, ArrowRight, Loader2, Megaphone, Send } from 'lucide-react';
import { useEffect, useState } from 'react';

import Modal from '@/features/admin/components/Modal';
import FormAlert from '@/features/auth/components/FormAlert';
import { useListPlayersQuery } from '@/features/players/api/playersApi';
import Button from '@/shared/components/ui/Button';

import { useStartBroadcastMutation } from '../api/broadcastsApi';
import { EMPTY_MESSAGE, mediaOf, messageErrors, newBroadcastKey, playersText, sendingTime, startErrorText, toContent, toForm } from '../config/broadcast.config';
import MessageFields from './MessageFields';
import MessagePreview from './MessagePreview';
import TemplatePicker from './TemplatePicker';

// A double click on "Check message" must not land on "Send" and reach everyone.
const SEND_AFTER_MS = 1000;

/**
 * New broadcast: write it, then check it and send. The idempotency key is
 * fixed for the dialog's life, so a double click or a retry after a network
 * error starts one broadcast. With a `template` (an earlier broadcast) the
 * form starts filled in, to send it again.
 */
export default function BroadcastDialog({ open, template = null, busyWith, onClose, onDone }) {
  const [start, { isLoading, error, reset }] = useStartBroadcastMutation();
  // Same players the server will count; only the total is used.
  const { data: players } = useListPlayersQuery({ banned: 'false', page: 1, limit: 1 }, { refetchOnMountOrArgChange: true });
  const [key] = useState(newBroadcastKey);
  const [form, setForm] = useState(() => (template ? toForm(template) : EMPTY_MESSAGE));
  const [touched, setTouched] = useState(false);
  const [checking, setChecking] = useState(false);
  const [canSend, setCanSend] = useState(false);

  useEffect(() => {
    if (!checking) return undefined;
    const t = setTimeout(() => setCanSend(true), SEND_AFTER_MS);
    return () => {
      clearTimeout(t);
      setCanSend(false);
    };
  }, [checking]);

  const errors = messageErrors(form);
  const preview = { ...form, ...mediaOf(form) };
  const count = players?.pagination?.totalDocs ?? null;
  const everyone = count === null ? 'every player' : playersText(count);

  const change = (patch) => {
    if (error) reset();
    setForm((f) => ({ ...f, ...patch }));
  };

  const check = (e) => {
    e.preventDefault();
    setTouched(true);
    if (Object.keys(errors).length === 0) setChecking(true);
  };

  const send = async () => {
    try {
      onDone(await start({ ...toContent(form), idempotencyKey: key }).unwrap());
    } catch {
      /* shown in the dialog */
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={isLoading}
      dismissible={false}
      size={checking ? 'max-w-lg' : 'max-w-4xl'}
      title={checking ? 'Check and send' : template ? 'Send again' : 'New broadcast'}
      icon={Megaphone}
      footer={
        checking ? (
          <>
            <Button key="edit" variant="ghost" onClick={() => setChecking(false)} disabled={isLoading}>
              <ArrowLeft size={18} /> Edit
            </Button>
            <Button key="send" onClick={send} disabled={isLoading || !canSend}>
              {isLoading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
              {isLoading ? 'Starting…' : `Send to ${everyone}`}
            </Button>
          </>
        ) : (
          <>
            <Button key="close" variant="ghost" onClick={onClose}>
              Close
            </Button>
            <Button key="check" type="submit" form="broadcast-form">
              Check message <ArrowRight size={18} />
            </Button>
          </>
        )
      }
    >
      {checking ? (
        <div className="space-y-4">
          {error && <FormAlert title="Not started">{startErrorText(error)}</FormAlert>}
          <p className="text-sm">
            This goes to <b>{everyone}</b> on Telegram{count > 0 && <> and takes {sendingTime(count)}</>}. Banned players are left out. A
            message that has been sent can’t be taken back.
          </p>
          <MessagePreview content={preview} />
          {form.buttons.length > 0 && <ButtonLinks buttons={form.buttons} />}
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-[3fr_2fr]">
          <form id="broadcast-form" onSubmit={check} noValidate className="min-w-0 space-y-4">
            {busyWith && (
              <FormAlert tone="warn" title="Another broadcast is being sent">
                Only one can run at a time. Write this one now and send it when “{busyWith.title}” has finished.
              </FormAlert>
            )}
            {!template && <TemplatePicker id="bc-template" form={form} onPick={change} />}
            <MessageFields id="bc" form={form} errors={touched ? errors : {}} onChange={change} />
          </form>
          <aside className="min-w-0">
            <p className="mb-1 font-display text-base font-semibold tracking-wide uppercase">Preview</p>
            <MessagePreview content={preview} />
            <p className="mt-3 text-xs text-muted">
              To see it on your own phone first, open your player account under Players and use Message.
              {!template && ' You can then pick that message here under “Start from”.'}
            </p>
          </aside>
        </div>
      )}
    </Modal>
  );
}

/** Where each button leads, so a wrong link is noticed before sending. */
export function ButtonLinks({ buttons }) {
  return (
    <dl className="space-y-1 text-xs">
      {buttons.map((b, i) => (
        <div key={b.key ?? i} className="flex min-w-0 gap-2">
          <dt className="max-w-[40%] shrink-0 truncate text-muted">{b.text}</dt>
          <dd className="min-w-0 break-all">
            <a href={b.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-brand">
              {b.url}
            </a>
          </dd>
        </div>
      ))}
    </dl>
  );
}
