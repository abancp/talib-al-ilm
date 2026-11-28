'use client';

import { useEffect, useState } from 'react';

interface MilestoneToastsProps {
  courseId: string;
  progressPct: number;
  trackLevelDone?: boolean;
}

const MILESTONES: Record<number, string> = {
  25: 'A steady start. Keep going.',
  50: 'Halfway through — well done.',
  75: 'Almost there. Stay with it.',
  100: 'Course complete. May the knowledge benefit you.',
};

export function MilestoneToasts({ courseId, progressPct, trackLevelDone = false }: MilestoneToastsProps) {
  const [toasts, setToasts] = useState<string[]>([]);

  useEffect(() => {
    const key = `ilm-milestones:${courseId}`;
    let shown: number[] = [];
    try {
      shown = JSON.parse(localStorage.getItem(key) ?? '[]') as number[];
    } catch {
      shown = [];
    }
    const reached = [25, 50, 75, 100].filter(
      (threshold) => progressPct >= threshold && !shown.includes(threshold),
    );
    if (trackLevelDone && !shown.includes(-1)) reached.push(-1);
    if (reached.length === 0) return;

    const next = [...new Set([...shown, ...reached])];
    localStorage.setItem(key, JSON.stringify(next));
    const messages = reached.map((threshold) =>
      threshold === -1 ? 'Track level complete. A beautiful milestone.' : MILESTONES[threshold],
    );
    let dismissTimer: ReturnType<typeof setTimeout> | undefined;
    const showTimer = setTimeout(() => {
      setToasts((previous) => [...previous, ...messages]);
      dismissTimer = setTimeout(
        () => setToasts((previous) => previous.slice(messages.length)),
        6_000,
      );
    }, 0);
    return () => {
      clearTimeout(showTimer);
      if (dismissTimer) clearTimeout(dismissTimer);
    };
  }, [courseId, progressPct, trackLevelDone]);

  if (toasts.length === 0) return null;

  return (
    <div aria-live="polite" className="fixed end-4 bottom-4 z-50 flex max-w-sm flex-col gap-2">
      {toasts.map((message, index) => (
        <div
          key={`${message}-${index}`}
          className="rounded-[var(--radius)] border border-line bg-surface p-4 text-sm text-ink shadow-lg"
        >
          {message}
        </div>
      ))}
    </div>
  );
}
