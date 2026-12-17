import { ImageOff } from 'lucide-react';
import { useState } from 'react';

/**
 * An uploaded match image (Cloudflare R2, or S3 for older ones). If the
 * storage server refuses it (for example a bucket without public reads answers
 * 403), says so instead of showing a broken picture.
 */
export default function StoredImage({ src, alt = '', className = '', fallbackClassName = 'h-full w-full', compact = false }) {
  // Remembers which address failed, so a new image is tried again.
  const [failedSrc, setFailedSrc] = useState(null);

  if (failedSrc === src) {
    return (
      <span
        role="img"
        aria-label={alt ? `${alt} (could not be loaded)` : 'Image could not be loaded'}
        title="The image server refused this image. Open it in a new tab to see the error."
        className={`grid place-items-center bg-warn/5 text-center text-warn ${fallbackClassName}`}
      >
        {compact ? (
          <ImageOff size={16} />
        ) : (
          <span className="flex flex-col items-center gap-1 px-2 text-xs">
            <ImageOff size={20} />
            <b>Image didn&apos;t load</b>
            <span className="text-muted">The image server refused it.</span>
          </span>
        )}
      </span>
    );
  }

  return <img src={src} alt={alt} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailedSrc(src)} className={className} />;
}
