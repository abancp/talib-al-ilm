'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Link } from '@/lib/i18n/routing';
import { YouTubePlayer, type YouTubePlayerHandle } from '@/components/YouTubePlayer';
import { NotesPanel } from '@/components/NotesPanel';
import { FullNotesPanel } from '@/components/FullNotesPanel';
import { BookmarkButton } from '@/components/BookmarkButton';
import { watchProgressPct } from '@/lib/progress';
import {
  formatDuration,
  type Course,
  type CourseItem,
  type Enrollment,
} from '@/lib/types/database';

interface LearnWorkspaceProps {
  course: Course;
  items: CourseItem[];
  initialItemId: string;
  initialPositionSec: number;
  initialCompletedIds: string[];
  initialPositions: Record<string, { last: number; max: number }>;
  savedItemIds: string[];
  userId: string;
}

function nowMs(): number {
  return Date.now();
}

function isMissingDurationArg(error: { code?: string; message?: string }): boolean {
  return (
    error.code === '42883' ||
    /does not exist|could not find the function|unexpected named parameter/i.test(
      error.message ?? '',
    )
  );
}

export function LearnWorkspace({
  course,
  items,
  initialItemId,
  initialPositionSec,
  initialCompletedIds,
  initialPositions,
  savedItemIds,
  userId,
}: LearnWorkspaceProps) {
  const playerRef = useRef<YouTubePlayerHandle>(null);
  const lastPersistedRef = useRef({ itemId: '', at: 0, position: -1 });
  const watchBufferRef = useRef(0);
  const lastWatchFlushRef = useRef(nowMs());
  const [activeItemId, setActiveItemId] = useState(initialItemId);
  const [startSec, setStartSec] = useState(initialPositionSec);
  const [completedIds, setCompletedIds] = useState<string[]>(initialCompletedIds);
  const [positions, setPositions] = useState(initialPositions);
  const [durationOverrides, setDurationOverrides] = useState<Record<string, number>>({});

  const effectiveItems = items.map((item) => ({
    ...item,
    duration_sec: durationOverrides[item.id] || item.duration_sec,
  }));
  const activeItem = effectiveItems.find((i) => i.id === activeItemId) ?? effectiveItems[0];
  const completedSet = new Set(completedIds);
  const progressPct = watchProgressPct(
    effectiveItems,
    Object.entries(positions).map(([item_id, value]) => ({
      item_id,
      max_position_sec: value.max,
    })),
    completedIds,
  );

  const flushWatchBuffer = useCallback(async () => {
    let remaining = Math.floor(watchBufferRef.current);
    watchBufferRef.current -= remaining;
    lastWatchFlushRef.current = nowMs();
    if (remaining <= 0) return;

    const supabase = createClient();
    while (remaining > 0) {
      const chunk = Math.min(60, remaining);
      const { error } = await supabase.rpc('record_watch', {
        p_course: course.id,
        p_seconds: chunk,
      });
      if (error) {
        console.error('record_watch failed', error.message);
        watchBufferRef.current += remaining;
        return;
      }
      remaining -= chunk;
    }
  }, [course.id]);

  const handleWatchedSeconds = useCallback(
    (seconds: number) => {
      if (!Number.isFinite(seconds) || seconds <= 0) return;
      watchBufferRef.current += Math.min(seconds, 5);
      if (nowMs() - lastWatchFlushRef.current >= 30_000) {
        void flushWatchBuffer();
      }
    },
    [flushWatchBuffer],
  );

  useEffect(() => {
    function onVisibilityChange() {
      if (document.hidden) void flushWatchBuffer();
    }
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      void flushWatchBuffer();
    };
  }, [flushWatchBuffer]);

  async function savePosition(
    seconds: number,
    options?: { force?: boolean; duration?: number },
  ) {
    if (!activeItem) return;
    const position = Math.max(0, Math.floor(seconds));

    // Always update local UI; persist only when it is worth a DB write.
    setPositions((previous) => {
      const current = previous[activeItem.id] ?? { last: 0, max: 0 };
      return {
        ...previous,
        [activeItem.id]: {
          last: position,
          max: Math.max(current.max, position),
        },
      };
    });

    const now = nowMs();
    const last = lastPersistedRef.current;
    // Only a freshly reported duration justifies an extra write; an override
    // already persisted earlier must not defeat the throttle on every tick.
    const duration = options?.duration ?? 0;
    const sameItem = last.itemId === activeItem.id;
    const elapsed = now - last.at;
    const moved = Math.abs(position - last.position);

    if (
      !options?.force &&
      sameItem &&
      elapsed < 30_000 &&
      moved < 15 &&
      !duration
    ) {
      return;
    }

    lastPersistedRef.current = { itemId: activeItem.id, at: now, position };

    const supabase = createClient();
    let { error } = await supabase.rpc('save_position', {
      p_course: course.id,
      p_item: activeItem.id,
      p_position: position,
      p_duration: duration || durationOverrides[activeItem.id] || null,
    });

    // Before migration 0008 is applied, only the 3-argument function exists.
    if (error && isMissingDurationArg(error)) {
      const fallback = await supabase.rpc('save_position', {
        p_course: course.id,
        p_item: activeItem.id,
        p_position: position,
      });
      error = fallback.error;
    }

    if (error) console.error('save_position failed', error.message);
  }

  function handleDurationReady(seconds: number) {
    if (!activeItem) return;
    const duration = Math.floor(seconds);
    if (duration <= 0) return;
    setDurationOverrides((previous) =>
      previous[activeItem.id] === duration
        ? previous
        : { ...previous, [activeItem.id]: duration },
    );
    const current = positions[activeItem.id]?.last ?? 0;
    void savePosition(current, { force: true, duration });
  }

  const setItemProgress = useCallback(
    async (itemId: string, done: boolean) => {
      setCompletedIds((prev) =>
        done ? (prev.includes(itemId) ? prev : [...prev, itemId]) : prev.filter((id) => id !== itemId),
      );
      const supabase = createClient();
      const { data } = await supabase.rpc('set_item_progress', {
        p_course: course.id,
        p_item: itemId,
        p_done: done,
      });
      if (data) {
        const updated = data as Enrollment;
        setCompletedIds(updated.completed_item_ids ?? []);
      }
    },
    [course.id],
  );

  function selectLesson(item: CourseItem) {
    void flushWatchBuffer();
    const current = playerRef.current?.getCurrentTime() ?? 0;
    if (current > 0) {
      void savePosition(current, { force: true });
    }
    const saved = positions[item.id]?.last ?? 0;
    const duration = durationOverrides[item.id] || item.duration_sec;
    setActiveItemId(item.id);
    setStartSec(duration > 0 && saved >= duration ? 0 : saved);
  }

  if (!activeItem) {
    return (
      <div className="rounded-[var(--radius)] border border-line bg-surface p-8 text-center text-sm text-ink-muted">
        This course has no lessons yet.
      </div>
    );
  }

  const isActiveDone = completedSet.has(activeItem.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <Link href={`/courses/${course.slug}`} className="text-xs text-ink-muted hover:text-ink">
            ← Back to course
          </Link>
          <h1 dir="auto" lang={course.language} className="text-xl font-semibold text-ink">
            {course.title}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-ink-muted">
          <span>
            Progress: <strong className="text-ink">{progressPct}%</strong> ({completedSet.size}/
            {course.item_count})
          </span>
          <Link
            href={`/report?course=${course.slug}&item=${activeItem.id}`}
            className="text-ink-muted hover:text-ink"
          >
            Report issue
          </Link>
          <Link href="/suggest" className="text-ink-muted hover:text-ink">
            Suggest a course
          </Link>
        </div>
      </div>

      <div className="h-1.5 w-full overflow-hidden rounded-full bg-line">
        <div
          className="h-full bg-green transition-all"
          style={{ width: `${Math.min(100, progressPct)}%` }}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <YouTubePlayer
            ref={playerRef}
            videoId={activeItem.youtube_video_id}
            startSeconds={startSec}
            isAvailable={activeItem.is_available}
            onSavePosition={savePosition}
            onDurationReady={handleDurationReady}
            onAutoComplete={() => {
              void setItemProgress(activeItem.id, true);
            }}
            onWatchedSeconds={handleWatchedSeconds}
            onPlaybackStopped={() => {
              void flushWatchBuffer();
            }}
          />

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius)] border border-line bg-surface p-4">
            <div className="space-y-1">
              <p className="text-xs text-ink-muted">Lesson {activeItem.position}</p>
              <h2 dir="auto" lang={course.language} className="text-base font-medium text-ink">
                {activeItem.title}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => {
                void setItemProgress(activeItem.id, !isActiveDone);
              }}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                isActiveDone
                  ? 'bg-green text-surface'
                  : 'border border-line bg-bg text-ink hover:border-gold'
              }`}
            >
              {isActiveDone ? '✓ Completed' : 'Mark Complete'}
            </button>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-ink">Course Lessons</h3>
            <div className="max-h-80 divide-y divide-line overflow-y-auto rounded-[var(--radius)] border border-line bg-surface">
              {effectiveItems.map((item) => {
                const active = item.id === activeItem.id;
                const done = completedSet.has(item.id);
                const watchedSec = positions[item.id]?.max ?? 0;
                const watchedPct = done
                  ? 100
                  : item.duration_sec > 0
                    ? Math.min(100, Math.round((watchedSec / item.duration_sec) * 100))
                    : 0;
                return (
                  <div
                    key={item.id}
                    className={`flex items-center gap-2 px-4 py-3 text-sm transition-colors ${
                      active ? 'bg-bg font-medium' : 'hover:bg-bg/60'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => selectLesson(item)}
                      className="flex min-w-0 flex-1 items-center justify-between gap-3 text-start"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs ${
                            done
                              ? 'bg-green text-surface'
                              : 'border border-line text-ink-muted'
                          }`}
                        >
                          {done ? '✓' : item.position}
                        </span>
                        <span dir="auto" lang={course.language} className="text-ink">
                          {item.title}
                        </span>
                      </div>
                      <span className="shrink-0 text-xs text-ink-muted">
                        {watchedPct > 0 ? `${watchedPct}% · ` : ''}
                        {formatDuration(item.duration_sec)}
                      </span>
                    </button>
                    <BookmarkButton
                      targetType="item"
                      targetId={item.id}
                      initialSaved={savedItemIds.includes(item.id)}
                      compact
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div>
          <NotesPanel
            courseId={course.id}
            itemId={activeItem.id}
            userId={userId}
            getCurrentTime={() => playerRef.current?.getCurrentTime() ?? 0}
            onSeek={(sec) => playerRef.current?.seekTo(sec)}
          />
          <div className="mt-6">
            <FullNotesPanel courseId={course.id} courseSlug={course.slug} userId={userId} />
          </div>
        </div>
      </div>
    </div>
  );
}
