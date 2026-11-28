'use client';

import { useState } from 'react';
import { ExternalLinkIcon } from '@/components/Icons';
import { cardSurface } from '@/lib/ui';

interface BookReaderProps {
  title: string;
  previewUrl: string;
  openUrl: string;
}

type HeightMode = 'compact' | 'comfortable' | 'tall';

const HEIGHTS: Record<HeightMode, string> = {
  compact: 'h-[60vh]',
  comfortable: 'h-[75vh]',
  tall: 'h-[88vh]',
};

const MODES: { key: HeightMode; label: string }[] = [
  { key: 'compact', label: 'Compact' },
  { key: 'comfortable', label: 'Comfortable' },
  { key: 'tall', label: 'Tall' },
];

export function BookReader({ title, previewUrl, openUrl }: BookReaderProps) {
  const [mode, setMode] = useState<HeightMode>('comfortable');

  return (
    <div className="space-y-3">
      <div className={`${cardSurface} flex flex-wrap items-center justify-between gap-3 p-3`}>
        <div
          role="group"
          aria-label="Reader height"
          className="inline-flex rounded-full border border-line bg-bg p-1"
        >
          {MODES.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setMode(item.key)}
              aria-pressed={mode === item.key}
              className={`rounded-full px-3 py-1.5 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-gold ${
                mode === item.key ? 'bg-green text-surface' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <a
          href={openUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-sm font-medium text-green hover:underline"
        >
          <ExternalLinkIcon className="h-4 w-4" />
          Open in Google Drive
        </a>
      </div>

      <div className={`overflow-hidden rounded-[var(--radius)] border border-line bg-surface ${HEIGHTS[mode]}`}>
        <iframe
          src={previewUrl}
          title={`${title} PDF preview`}
          className="h-full w-full"
          allow="fullscreen; autoplay"
          referrerPolicy="no-referrer"
          loading="lazy"
        />
      </div>

      <p className="text-xs text-ink-muted">
        Use the controls inside the frame for page navigation, zoom, and print. The PDF is hosted by
        Google Drive; this app only embeds the public preview.
      </p>
    </div>
  );
}
