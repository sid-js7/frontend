import { Loader2, MessageSquare, Send } from 'lucide-react';
import { useRef, useState } from 'react';

import Modal from '@/features/admin/components/Modal';
import FormAlert from '@/features/auth/components/FormAlert';
import { playerName } from '@/features/players/utils/player.util';
import Button from '@/shared/components/ui/Button';

import { useSendPlayerMessageMutation } from '../api/broadcastsApi';
import { EMPTY_MESSAGE, mediaOf, messageErrors, sendErrorText, toContent } from '../config/broadcast.config';
import MessageFields from './MessageFields';
import MessagePreview from './MessagePreview';
import TemplatePicker from './TemplatePicker';

/** Sends one player a Telegram message and waits until Telegram has it. */
export default function PlayerMessageDialog({ player, open, onClose, onDone }) {
  const [send, { isLoading, error, reset }] = useSendPlayerMessageMutation();
  const [form, setForm] = useState(EMPTY_MESSAGE);
  const [touched, setTouched] = useState(false);
  // Set at once, before the button is disabled: a repeat would be a second message.
  const sending = useRef(false);
  const errors = messageErrors(form);
  const name = playerName(player) ?? 'Player';

  const change = (patch) => {
    if (error) reset();
    setForm((f) => ({ ...f, ...patch }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setTouched(true);
    if (sending.current || Object.keys(errors).length > 0) return;
    sending.current = true;
    try {
      await send({ id: player._id, body: toContent(form) }).unwrap();
      onDone({ text: `Message delivered to ${name}.` });
    } catch {
      /* shown in the dialog */
    } finally {
      sending.current = false;
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={isLoading}
      dismissible={false}
      size="max-w-4xl"
      title={`Message ${name}`}
      icon={MessageSquare}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isLoading}>
            Close
          </Button>
          <Button type="submit" form="player-message" disabled={isLoading}>
            {isLoading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
            {isLoading ? 'Sending…' : 'Send message'}
          </Button>
        </>
      }
    >
      <div className="grid gap-6 md:grid-cols-[3fr_2fr]">
        <form id="player-message" onSubmit={submit} noValidate className="min-w-0 space-y-4">
          <p className="text-sm text-muted">The bot sends this to {name} on Telegram. It can’t be taken back.</p>
          {error && <FormAlert title="Not sent">{sendErrorText(error)}</FormAlert>}
          <TemplatePicker id="pm-template" form={form} onPick={change} disabled={isLoading} />
          <MessageFields id="pm" form={form} errors={touched ? errors : {}} disabled={isLoading} onChange={change} />
        </form>
        <PreviewColumn content={form} />
      </div>
    </Modal>
  );
}

export function PreviewColumn({ content }) {
  return (
    <aside className="min-w-0">
      <p className="mb-1 font-display text-base font-semibold tracking-wide uppercase">Preview</p>
      <MessagePreview content={{ ...content, ...mediaOf(content) }} />
    </aside>
  );
}
