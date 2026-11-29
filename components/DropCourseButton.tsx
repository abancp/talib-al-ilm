'use client';

import { useState } from 'react';
import { useRouter } from '@/lib/i18n/routing';
import { secondaryButton } from '@/lib/ui';

interface DropCourseButtonProps {
  courseId: string;
  progressPct: number;
  compact?: boolean;
}

export function DropCourseButton({
  courseId,
  progressPct,
  compact = false,
}: DropCourseButtonProps) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [dropping, setDropping] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (progressPct > 50) {
    if (compact) return null;
    return (
      <span
        className="text-xs text-ink-muted"
        title="Courses over 50% progress cannot be dropped"
      >
        Drop locked (&gt;50% progress)
      </span>
    );
  }

  async function handleDrop() {
    setDropping(true);
    setError(null);
    try {
      const response = await fetch(`/api/courses/${courseId}/drop`, {
        method: 'POST',
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? 'Could not drop course');
        return;
      }
      setConfirming(false);
      router.refresh();
    } catch {
      setError('Could not drop course');
    } finally {
      setDropping(false);
    }
  }

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className={
          compact
            ? 'rounded-full border border-line px-3 py-1.5 text-xs text-ink-muted transition-colors hover:border-red-400/60 hover:text-red-700 dark:hover:text-red-300'
            : `${secondaryButton} px-3 py-1.5 text-xs text-ink-muted hover:border-red-400/60 hover:text-red-700 dark:hover:text-red-300`
        }
      >
        Drop course
      </button>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-bg/70 px-3 py-2 text-xs">
      <span className="text-ink-muted">
        Drop course? Progress will reset, notes stay.
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => void handleDrop()}
          disabled={dropping}
          className="rounded-full bg-red-600 px-3 py-1 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {dropping ? 'Dropping…' : 'Confirm drop'}
        </button>
        <button
          type="button"
          onClick={() => {
            setConfirming(false);
            setError(null);
          }}
          disabled={dropping}
          className="rounded-full border border-line bg-surface px-3 py-1 text-xs text-ink-muted hover:text-ink"
        >
          Cancel
        </button>
      </div>
      {error && <p className="w-full text-xs text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
}
