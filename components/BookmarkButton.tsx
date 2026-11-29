'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { secondaryButton } from '@/lib/ui';
import { BookmarkIcon, CheckIcon } from '@/components/Icons';
import type { BookmarkTarget } from '@/lib/types/database';

interface BookmarkButtonProps {
  targetType: BookmarkTarget;
  targetId: string;
  initialSaved?: boolean;
  compact?: boolean;
}

export function BookmarkButton({
  targetType,
  targetId,
  initialSaved = false,
  compact = false,
}: BookmarkButtonProps) {
  const [saved, setSaved] = useState(initialSaved);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function toggle() {
    setBusy(true);
    setError('');
    try {
      const supabase = createClient();
      const { data, error: rpcError } = await supabase.rpc('toggle_bookmark', {
        p_target: targetType,
        p_id: targetId,
      });
      if (rpcError) throw rpcError;
      setSaved(Boolean(data));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update bookmark.');
    } finally {
      setBusy(false);
    }
  }

  if (compact) {
    const label = saved ? 'Remove bookmark' : 'Bookmark lesson';
    return (
      <button
        type="button"
        onClick={() => void toggle()}
        disabled={busy}
        aria-pressed={saved}
        aria-label={label}
        title={error || label}
        className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-gold ${
          saved ? 'bg-gold/15 text-gold' : 'text-ink-muted hover:bg-bg hover:text-ink'
        }`}
      >
        {busy ? (
          <span className="h-3.5 w-3.5 animate-spin rounded-full border border-current border-t-transparent" />
        ) : saved ? (
          <CheckIcon className="h-3.5 w-3.5" />
        ) : (
          <BookmarkIcon className="h-3.5 w-3.5" />
        )}
      </button>
    );
  }

  return (
    <span className="inline-flex flex-col gap-1">
      <button
        type="button"
        onClick={() => void toggle()}
        disabled={busy}
        aria-pressed={saved}
        className={`${secondaryButton} px-3 py-1.5 text-xs ${
          saved ? 'border-gold bg-gold/15 text-gold' : 'text-ink-muted'
        }`}
      >
        {busy ? (
          'Saving…'
        ) : (
          <>
            {saved ? <CheckIcon className="h-3.5 w-3.5" /> : <BookmarkIcon className="h-3.5 w-3.5" />}
            {saved ? 'Saved' : 'Bookmark'}
          </>
        )}
      </button>
      {error && <span className="text-xs text-red-600 dark:text-red-400">{error}</span>}
    </span>
  );
}
