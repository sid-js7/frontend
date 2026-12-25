import { ExternalLink, ImageOff, Video } from 'lucide-react';
import { useEffect, useState } from 'react';

import { isHttpsUrl } from '../config/broadcast.config';

// Wait until the admin stops typing, so half a link is never requested.
const LOAD_AFTER_MS = 500;

/**
 * The message roughly as a player sees it in Telegram. Same layout as the
 * backend's TelegramTemplate.adminMessageTemplate: title, divider, text.
 */
export default function MessagePreview({ content, className = '' }) {
  const { title, message, imageUrl, videoFileId, buttons = [] } = content;

  return (
    <div className={`min-w-0 text-sm ${className}`}>
      <div className="border border-line bg-bg">
        {imageUrl && isHttpsUrl(imageUrl) && <PreviewImage key={imageUrl} url={imageUrl} />}
        {videoFileId && (
          <div className="flex min-h-32 flex-col items-center justify-center gap-2 border-b border-line bg-surface-2 px-3.5 py-3 text-center text-xs text-muted">
            <Video size={28} />
            The video can only be watched in Telegram.
          </div>
        )}
        <div className="px-3.5 py-3">
          <p className="font-bold break-words">📢 {title?.trim() || <span className="font-normal text-muted">Title</span>}</p>
          <p aria-hidden="true" className="overflow-hidden leading-none whitespace-nowrap text-muted">
            ━━━━━━━━━━━━━━━━
          </p>
          <p className="mt-3 break-words whitespace-pre-wrap">{message?.trim() || <span className="text-muted">Your message</span>}</p>
        </div>
      </div>
      {buttons.length > 0 && (
        <ul className="mt-1.5 space-y-1.5">
          {buttons.map((b, i) => (
            <li key={b.key ?? i} className="flex items-center justify-center gap-2 border border-line bg-surface-2 px-3 py-2 text-center font-semibold">
              <span className="min-w-0 break-words">{b.text?.trim() || <span className="font-normal text-muted">Button</span>}</span>
              <ExternalLink size={13} className="shrink-0 text-muted" />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * The production Content-Security-Policy only shows pictures from our own
 * storage, so a link elsewhere falls back to opening it in a new tab.
 */
function PreviewImage({ url }) {
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setReady(true), LOAD_AFTER_MS);
    return () => clearTimeout(t);
  }, []);

  if (!ready) return <div className="h-32 border-b border-line bg-surface-2" />;
  if (failed) {
    return (
      <div className="flex items-start gap-2.5 border-b border-line bg-surface-2 px-3.5 py-3 text-xs text-muted">
        <ImageOff size={16} className="mt-0.5 shrink-0" />
        <p>
          The picture can’t be shown here.{' '}
          <a href={url} target="_blank" rel="noopener noreferrer" className="font-semibold text-fg underline underline-offset-2 hover:text-brand">
            Open the link
          </a>{' '}
          to check that it shows only the picture.
        </p>
      </div>
    );
  }
  return (
    <img
      src={url}
      alt="Picture sent with the message"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="max-h-64 min-h-32 w-full border-b border-line bg-surface-2 object-contain"
    />
  );
}
