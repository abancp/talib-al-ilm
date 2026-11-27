'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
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

  return (
    <span className="inline-flex flex-col gap-1">
      <button
        type="button"
        onClick={() => void toggle()}
        disabled={busy}
        aria-pressed={saved}
        className={
          compact
            ? `rounded px-2 py-0.5 text-xs disabled:opacity-50 ${
                saved ? 'bg-gold/15 text-gold' : 'text-ink-muted hover:text-ink'
              }`
            : `rounded-lg border px-3 py-1.5 text-xs font-medium disabled:opacity-50 ${
                saved
                  ? 'border-gold bg-gold/15 text-gold'
                  : 'border-line bg-surface text-ink-muted hover:border-gold hover:text-ink'
              }`
        }
      >
        {busy ? 'Saving…' : saved ? 'Saved' : 'Bookmark'}
      </button>
      {error && <span className="text-xs text-red-600 dark:text-red-400">{error}</span>}
    </span>
  );
}
