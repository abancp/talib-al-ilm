/* eslint-disable @next/next/no-img-element */

interface CourseThumbnailProps {
  src?: string | null;
  videoId?: string | null;
  title: string;
  className?: string;
}

/**
 * Course artwork. Prefers the curator-set cover URL, falls back to the
 * thumbnail of the first lesson, then to a neutral placeholder.
 */
export function CourseThumbnail({
  src,
  videoId,
  title,
  className = '',
}: CourseThumbnailProps) {
  const imageSrc =
    src?.trim() ||
    (videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : null);

  return (
    <div
      className={`relative aspect-video w-full overflow-hidden rounded-lg border border-line bg-bg ${className}`}
    >
      {imageSrc ? (
        <img
          src={imageSrc}
          alt={`${title} thumbnail`}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
      ) : (
        <div
          role="img"
          aria-label={`${title} thumbnail placeholder`}
          className="flex h-full w-full items-center justify-center bg-gradient-to-br from-surface to-bg"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
            className="h-10 w-10 text-gold/60"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M10 8.5l5 3.5-5 3.5z" fill="currentColor" stroke="none" />
          </svg>
        </div>
      )}
    </div>
  );
}
