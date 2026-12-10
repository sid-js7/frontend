import { ImagePlus, X } from 'lucide-react';
import { useEffect, useId, useMemo, useState } from 'react';

import { IMAGE_TYPES } from '../config/match.config';

/**
 * File picker with drag & drop and a preview. Controlled: `file` is a File
 * or null; `onChange(file)` reports a pick (checks are the caller's, so the
 * message can sit with the rest of the form's errors).
 */
export default function ImagePicker({ file, onChange, error, aspect = 'aspect-[16/9]', hint, disabled = false, id: idProp }) {
  const autoId = useId();
  const id = idProp ?? autoId;
  const [over, setOver] = useState(false);
  const url = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => url && URL.revokeObjectURL(url), [url]);

  const pick = (list) => {
    const f = list?.[0];
    if (f) onChange(f);
  };

  return (
    <div className="min-w-0">
      <label
        htmlFor={id}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          if (!disabled) pick(e.dataTransfer.files);
        }}
        className={`group relative flex ${aspect} w-full cursor-pointer items-center justify-center overflow-hidden border border-dashed bg-bg transition-colors ${
          error ? 'border-brand' : over ? 'border-brand bg-brand/5' : 'border-line hover:border-brand/60'
        } ${disabled ? 'pointer-events-none opacity-60' : ''}`}
      >
        {url ? (
          <>
            <img src={url} alt="Selected image preview" className="h-full w-full object-cover" />
            <span className="absolute inset-x-0 bottom-0 bg-black/60 px-3 py-1.5 text-center text-xs text-white opacity-0 transition-opacity group-hover:opacity-100">
              Click or drop to change
            </span>
          </>
        ) : (
          <span className="flex flex-col items-center gap-1.5 px-4 text-center text-sm text-muted">
            <ImagePlus size={28} className="text-brand" />
            <span className="font-semibold text-fg">Drop an image or click to choose</span>
            <span className="text-xs">JPEG, PNG or WebP · up to 5 MB</span>
          </span>
        )}
        <input
          id={id}
          type="file"
          accept={IMAGE_TYPES.join(',')}
          disabled={disabled}
          onChange={(e) => {
            pick(e.target.files);
            e.target.value = '';
          }}
          className="sr-only"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        />
      </label>
      {file && (
        <p className="mt-1.5 flex items-center justify-between gap-2 text-xs text-muted">
          <span className="min-w-0 truncate">
            {file.name} · {(file.size / 1024 / 1024).toFixed(1)} MB
          </span>
          <button type="button" onClick={() => onChange(null)} className="inline-flex shrink-0 items-center gap-0.5 hover:text-brand">
            <X size={12} /> Remove
          </button>
        </p>
      )}
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs text-brand">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="mt-1.5 text-xs text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
