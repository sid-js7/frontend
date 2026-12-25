import { Plus, Trash2 } from 'lucide-react';

import { Field, Segmented } from '@/features/admin/components/form';
import { controlCls, describedBy } from '@/features/admin/utils/formStyles';

import { formatCount, LIMITS, MEDIA_OPTIONS, messageMax, newButton } from '../config/broadcast.config';

/**
 * Title, message, image or video, and buttons of a Telegram message. Used for a
 * broadcast and for one player. `errors` comes from messageErrors(); pass an
 * empty object until the admin has tried to send.
 */
export default function MessageFields({ id, form, errors = {}, onChange, disabled = false }) {
  const max = messageMax(form);
  const used = form.message.trim().length;

  const setButton = (key, patch) => onChange({ buttons: form.buttons.map((b) => (b.key === key ? { ...b, ...patch } : b)) });

  return (
    <fieldset disabled={disabled} className="min-w-0 space-y-4 text-base">
      <Field id={`${id}-title`} label="Title" error={errors.title}>
        <input
          id={`${id}-title`}
          autoFocus
          autoComplete="off"
          maxLength={LIMITS.title}
          placeholder="Sunday tournament"
          value={form.title}
          onChange={(e) => onChange({ title: e.target.value })}
          className={controlCls(errors.title)}
          {...describedBy(`${id}-title`, errors.title)}
        />
      </Field>

      <Field
        id={`${id}-message`}
        label="Message"
        error={errors.message}
        hint={`${formatCount(used)} of ${formatCount(max)} characters. Plain text; line breaks are kept.`}
      >
        <textarea
          id={`${id}-message`}
          rows={6}
          value={form.message}
          onChange={(e) => onChange({ message: e.target.value })}
          className={`resize-y ${controlCls(errors.message)}`}
          {...describedBy(`${id}-message`, errors.message, true)}
        />
      </Field>

      <Segmented
        label="Image or video"
        value={form.media}
        options={MEDIA_OPTIONS}
        onChange={(media) => onChange({ media })}
        disabled={disabled}
        hint={form.media === 'none' ? undefined : `The message can then have ${LIMITS.messageWithMedia} characters.`}
      />

      {form.media === 'image' && (
        <Field id={`${id}-image`} label="Image link" error={errors.imageUrl} hint="Link to the picture itself (JPG or PNG, up to 5 MB).">
          <input
            id={`${id}-image`}
            type="url"
            inputMode="url"
            autoComplete="off"
            placeholder="https://"
            value={form.imageUrl}
            onChange={(e) => onChange({ imageUrl: e.target.value })}
            className={controlCls(errors.imageUrl)}
            {...describedBy(`${id}-image`, errors.imageUrl, true)}
          />
        </Field>
      )}

      {form.media === 'video' && (
        <Field
          id={`${id}-video`}
          label="Video ID"
          error={errors.videoFileId}
          hint="Send the video to the bot from the admin’s Telegram account. It answers with a line that has the ID: paste that line here."
        >
          <input
            id={`${id}-video`}
            autoComplete="off"
            spellCheck={false}
            value={form.videoFileId}
            onChange={(e) => onChange({ videoFileId: e.target.value })}
            className={`font-mono ${controlCls(errors.videoFileId)}`}
            {...describedBy(`${id}-video`, errors.videoFileId, true)}
          />
        </Field>
      )}

      <div role="group" aria-labelledby={`${id}-buttons`}>
        <p id={`${id}-buttons`} className="font-display text-base font-semibold tracking-wide text-fg uppercase">
          Buttons (optional)
        </p>
        {form.buttons.length > 0 && (
          <ul className="mt-1 space-y-2">
            {form.buttons.map((b, i) => {
              const err = errors.buttons?.[b.key] ?? {};
              const textId = `${id}-button-text-${b.key}`;
              const urlId = `${id}-button-url-${b.key}`;
              return (
                <li key={b.key} className="flex items-start gap-2">
                  <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[2fr_3fr]">
                    <div className="min-w-0">
                      <input
                        id={textId}
                        aria-label={`Button ${i + 1} text`}
                        autoComplete="off"
                        maxLength={LIMITS.buttonText}
                        placeholder="Join now"
                        value={b.text}
                        onChange={(e) => setButton(b.key, { text: e.target.value })}
                        className={controlCls(err.text)}
                        {...describedBy(textId, err.text)}
                      />
                      <RowError id={textId} text={err.text} />
                    </div>
                    <div className="min-w-0">
                      <input
                        id={urlId}
                        aria-label={`Button ${i + 1} link`}
                        type="url"
                        inputMode="url"
                        autoComplete="off"
                        placeholder="https://"
                        value={b.url}
                        onChange={(e) => setButton(b.key, { url: e.target.value })}
                        className={controlCls(err.url)}
                        {...describedBy(urlId, err.url)}
                      />
                      <RowError id={urlId} text={err.url} />
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove button ${i + 1}`}
                    onClick={() => onChange({ buttons: form.buttons.filter((x) => x.key !== b.key) })}
                    className="grid h-11 w-10 shrink-0 place-items-center border border-line text-muted transition-colors hover:border-brand hover:text-brand"
                  >
                    <Trash2 size={16} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {form.buttons.length < LIMITS.buttons && (
          <button
            type="button"
            onClick={() => onChange({ buttons: [...form.buttons, newButton()] })}
            className="mt-2 inline-flex h-9 items-center gap-1.5 border border-line px-3 font-display text-sm font-bold tracking-wide uppercase transition-colors hover:border-brand hover:text-brand"
          >
            <Plus size={15} /> Add a button
          </button>
        )}
        <p className="mt-1.5 text-xs text-muted">Each button opens a link. Up to {LIMITS.buttons}, one below the other.</p>
      </div>
    </fieldset>
  );
}

function RowError({ id, text }) {
  if (!text) return null;
  return (
    <p id={`${id}-error`} role="alert" className="mt-1 text-xs text-brand">
      {text}
    </p>
  );
}
