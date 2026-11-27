'use client';

/* eslint-disable @next/next/no-img-element */

import { useState } from 'react';

interface CourseThumbnailProps {
  src?: string | null;
  videoId?: string | null;
  title: string;
  className?: string;
  objectPosition?: string;
}

const YT_HOST = /^(?:i|img)\.ytimg\.com$/i;

function youtubeIdFromUrl(raw: string): string | null {
  try {
    const url = new URL(raw);
    if (!YT_HOST.test(url.hostname)) return null;
    return url.pathname.match(/^\/vi\/([A-Za-z0-9_-]+)\//)?.[1] ?? null;
  } catch {
    return null;
  }
}

function variantsFor(src: string | null | undefined, videoId: string | null | undefined) {
  const raw = src?.trim() || null;

  if (raw) {
    const id = youtubeIdFromUrl(raw);
    if (!id) return [raw];
    const base = `https://i.ytimg.com/vi/${id}`;
    return [
      `${base}/maxresdefault.jpg`,
      `${base}/sddefault.jpg`,
      `${base}/hqdefault.jpg`,
      raw,
    ].filter((value, index, all) => all.indexOf(value) === index);
  }

  if (!videoId) return [];
  const base = `https://i.ytimg.com/vi/${videoId}`;
  return [`${base}/maxresdefault.jpg`, `${base}/sddefault.jpg`, `${base}/hqdefault.jpg`];
}

/**
 * Course artwork. Uses the curator URL when it is not a YouTube thumbnail;
 * otherwise upgrades YouTube URLs to the highest available resolution and
 * falls back when a variant is missing. Crops to 16:9 from the center.
 */
export function CourseThumbnail({
  src,
  videoId,
  title,
  className = '',
  objectPosition = 'center',
}: CourseThumbnailProps) {
  const variants = variantsFor(src, videoId);
  const sourceKey = `${src ?? ''}|${videoId ?? ''}`;
  const [selection, setSelection] = useState({ key: sourceKey, index: 0 });
  const index = selection.key === sourceKey ? selection.index : 0;
  const current = variants[index] ?? null;

  function advance() {
    setSelection((previous) => ({
      key: sourceKey,
      index: Math.min((previous.key === sourceKey ? previous.index : 0) + 1, variants.length),
    }));
  }

  function handleLoad(event: React.SyntheticEvent<HTMLImageElement>) {
    const rawSrc = src?.trim() ?? '';
    const explicitNonYoutube = Boolean(rawSrc) && !youtubeIdFromUrl(rawSrc);
    if (explicitNonYoutube) return;
    // YouTube serves a 120x90 placeholder when maxres/sd is unavailable.
    if (event.currentTarget.naturalWidth < 640 && index < variants.length - 1) {
      advance();
    }
  }

  return (
    <div
      className={`relative aspect-video w-full overflow-hidden rounded-lg border border-line bg-bg ${className}`}
    >
      {current ? (
        <img
          key={current}
          src={current}
          alt={`${title} thumbnail`}
          loading="lazy"
          referrerPolicy="no-referrer"
          onLoad={handleLoad}
          onError={advance}
          style={{ objectPosition }}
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
