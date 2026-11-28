/* eslint-disable @next/next/no-img-element */

import { BookIcon } from '@/components/Icons';

interface BookCoverProps {
  src?: string | null;
  title: string;
  className?: string;
}

export function BookCover({ src, title, className = 'aspect-[4/5]' }: BookCoverProps) {
  return (
    <div className={`${className} relative w-full overflow-hidden rounded-lg border border-line bg-bg`}>
      {src ? (
        <img
          src={src}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-3 text-center text-ink-muted">
          <BookIcon className="h-8 w-8 text-gold/70" />
          <span className="line-clamp-2 text-xs" dir="auto">
            {title}
          </span>
        </div>
      )}
    </div>
  );
}
