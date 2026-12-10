import { ExternalLink, Image as ImageIcon, ImageUp, Loader2, ScrollText } from 'lucide-react';
import { useState } from 'react';

import Modal from '@/features/admin/components/Modal';
import FormAlert from '@/features/auth/components/FormAlert';
import Button from '@/shared/components/ui/Button';

import { useUpdateMatchImageMutation, useUploadLeaderboardImageMutation } from '../api/matchesApi';
import { IMAGE_EDITABLE_STATUSES, imageFileError, LEADERBOARD_IMAGE_STATUSES, safeImageUrl } from '../config/match.config';
import { formatDateTime } from '../utils/format';
import ImagePicker from './ImagePicker';

/**
 * The match banner: shown with the match in the bot. Replaceable while the
 * match is open or live (PUT /app/match/:id/image).
 */
export function MatchImageCard({ match, onFlash, className = '' }) {
  const [open, setOpen] = useState(false);
  const url = safeImageUrl(match.image?.url);
  const editable = IMAGE_EDITABLE_STATUSES.includes(match.status);

  return (
    <figure className={`group relative overflow-hidden border border-line bg-bg ${className}`}>
      {url ? (
        <img src={url} alt={`${match.title} banner`} loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
      ) : (
        <div className="grid h-full w-full place-items-center text-xs text-muted">
          <span className="flex flex-col items-center gap-1">
            <ImageIcon size={22} /> No banner
          </span>
        </div>
      )}
      {editable && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="absolute right-2 bottom-2 inline-flex items-center gap-1 bg-black/70 px-2 py-1 text-xs font-semibold text-white backdrop-blur transition-colors hover:bg-brand"
        >
          <ImageUp size={13} /> {url ? 'Replace' : 'Add'}
        </button>
      )}
      {open && (
        <UploadDialog
          title="Match banner"
          text="Shown with the match in the bot. The old banner is deleted once the new one is saved."
          aspect="aspect-[16/9]"
          useMutation={useUpdateMatchImageMutation}
          matchId={match._id}
          doneText="Banner updated."
          onClose={() => setOpen(false)}
          onDone={(flash) => {
            setOpen(false);
            onFlash(flash);
          }}
        />
      )}
    </figure>
  );
}

/**
 * Screenshot of the final standings (PUT /app/match/:id/leaderboard-image):
 * uploaded while processing, required to complete. Replacing keeps the old
 * one in storage as evidence.
 */
export function LeaderboardImageCard({ match, onFlash, className = '' }) {
  const [open, setOpen] = useState(false);
  const img = match.leaderboardImage;
  const url = safeImageUrl(img?.url);
  const editable = LEADERBOARD_IMAGE_STATUSES.includes(match.status);
  const missing = editable && !url;

  if (!editable && !url) return null;

  return (
    <section className={`hud border bg-surface ${missing ? 'border-warn/60' : 'border-line'} ${className}`}>
      <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-2">
        <h3 className="flex items-center gap-1.5 font-display text-sm font-bold tracking-[0.15em] text-muted uppercase">
          <ScrollText size={14} className="text-brand" /> Standings screenshot
        </h3>
        {editable && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className={`inline-flex h-7 items-center gap-1 px-2.5 font-display text-xs font-bold tracking-wide uppercase ${
              missing ? 'brand-gradient text-white' : 'border border-line hover:border-brand hover:text-brand'
            }`}
          >
            <ImageUp size={13} /> {url ? 'Replace' : 'Upload'}
          </button>
        )}
      </header>
      {url ? (
        <a href={url} target="_blank" rel="noopener noreferrer" className="group relative block">
          <img
            src={url}
            alt="Final standings screenshot"
            loading="lazy"
            referrerPolicy="no-referrer"
            className="max-h-56 w-full object-contain bg-bg"
          />
          <span className="absolute top-2 right-2 inline-flex items-center gap-1 bg-black/70 px-2 py-0.5 text-[0.6875rem] text-white opacity-0 transition-opacity group-hover:opacity-100">
            <ExternalLink size={11} /> Full size
          </span>
          <span className="block px-4 py-1.5 text-[0.6875rem] text-muted">
            Uploaded {formatDateTime(img.uploadedAt)}
            {img.width ? ` · ${img.width}×${img.height}` : ''}
          </span>
        </a>
      ) : (
        <p className="px-4 py-3 text-xs text-warn">
          Required before the match can be completed. Upload the in-game final standings so results can be checked later.
        </p>
      )}
      {open && (
        <UploadDialog
          title="Standings screenshot"
          text={
            url
              ? 'The new screenshot replaces this one on the match. The old one stays in storage, linked from the audit log.'
              : 'The in-game final standings. It is kept with the match as evidence of the results.'
          }
          aspect="aspect-[4/3]"
          useMutation={useUploadLeaderboardImageMutation}
          matchId={match._id}
          doneText="Standings screenshot saved."
          onClose={() => setOpen(false)}
          onDone={(flash) => {
            setOpen(false);
            onFlash(flash);
          }}
        />
      )}
    </section>
  );
}

function UploadDialog({ title, text, aspect, useMutation, matchId, doneText, onClose, onDone }) {
  const [file, setFile] = useState(null);
  const [touched, setTouched] = useState(false);
  const [upload, { isLoading, error }] = useMutation();
  const problem = file ? imageFileError(file) : touched ? 'Pick an image.' : null;

  const submit = async () => {
    setTouched(true);
    if (imageFileError(file)) return;
    try {
      await upload({ id: matchId, image: file }).unwrap();
      onDone({ tone: 'ok', text: doneText });
    } catch {
      /* shown below */
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      busy={isLoading}
      title={title}
      icon={ImageUp}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={isLoading || Boolean(problem)}>
            {isLoading ? <Loader2 size={18} className="animate-spin" /> : <ImageUp size={18} />} {isLoading ? 'Uploading…' : 'Upload'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && (
          <FormAlert title="Couldn’t upload the image">
            {error.message}
            {error.details?.[0]?.message && error.details[0].message !== error.message && ` ${error.details[0].message}`}
          </FormAlert>
        )}
        <p className="text-sm text-muted">{text}</p>
        <ImagePicker file={file} onChange={setFile} error={problem} aspect={aspect} disabled={isLoading} />
      </div>
    </Modal>
  );
}
