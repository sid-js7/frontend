import { useRef, useState } from 'react';

import { Field } from '@/features/admin/components/form';
import { controlCls } from '@/features/admin/utils/formStyles';
import { formatShort } from '@/features/matches/utils/format';

import { useLastPlayerMessageQuery, useListBroadcastsQuery } from '../api/broadcastsApi';
import { EMPTY_MESSAGE, toContent, toForm } from '../config/broadcast.config';

const LAST_PLAYER_MESSAGE = 'last-player-message';

/**
 * Fills the form from an earlier message, so it is not written again: the
 * latest broadcasts, and the last message sent to one player (often a test of
 * the broadcast being written). Going back to "A new message" restores what
 * was typed before. Older broadcasts: "Send again" on the broadcast itself.
 */
export default function TemplatePicker({ id, form, onPick, disabled = false }) {
  const { data, error } = useListBroadcastsQuery({ page: 1, limit: 20, status: '' });
  const { data: lastMessage } = useLastPlayerMessageQuery();
  const [picked, setPicked] = useState('');
  const typed = useRef(EMPTY_MESSAGE);

  const templates = [
    ...(lastMessage ? [{ id: LAST_PLAYER_MESSAGE, label: `Last message to a player · ${lastMessage.title}`, content: lastMessage }] : []),
    ...withoutRepeats(data?.items ?? []).map((b) => ({ id: b._id, label: `${formatShort(b.createdAt)} · ${b.title}`, content: b }))
  ];
  const empty = templates.length === 0;
  const hint = !empty
    ? 'Pick an earlier message to fill in the form. You can change it before sending.'
    : error
      ? 'Earlier messages couldn’t be loaded. You can still write a new one.'
      : data
        ? 'No earlier messages yet. Broadcasts you send are listed here, to use again.'
        : 'Loading earlier messages…';

  const pick = (value) => {
    if (!picked) typed.current = form;
    setPicked(value);
    const template = templates.find((t) => t.id === value);
    onPick(template ? toForm(template.content) : typed.current);
  };

  return (
    <Field id={id} label="Start from" hint={hint}>
      <select
        id={id}
        value={templates.some((t) => t.id === picked) ? picked : ''}
        onChange={(e) => pick(e.target.value)}
        disabled={disabled || empty}
        aria-describedby={`${id}-hint`}
        className={controlCls(false)}
      >
        <option value="">A new message</option>
        {templates.map((t) => (
          <option key={t.id} value={t.id}>
            {t.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

/** The same message sent several times is listed once, with its latest date. */
function withoutRepeats(broadcasts) {
  const seen = new Set();
  return broadcasts.filter((b) => {
    const content = JSON.stringify(toContent(toForm(b)));
    return !seen.has(content) && seen.add(content);
  });
}
