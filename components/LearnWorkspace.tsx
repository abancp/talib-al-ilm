'use client';

import { useCallback, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Link } from '@/lib/i18n/routing';
import { YouTubePlayer, type YouTubePlayerHandle } from '@/components/YouTubePlayer';
import { NotesPanel } from '@/components/NotesPanel';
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
  userId: string;
}

export function LearnWorkspace({
  course,
  items,
  initialItemId,
  initialPositionSec,
  initialCompletedIds,
  userId,
}: LearnWorkspaceProps) {
  const playerRef = useRef<YouTubePlayerHandle>(null);
  const [activeItemId, setActiveItemId] = useState(initialItemId);
  const [startSec, setStartSec] = useState(initialPositionSec);
  const [completedIds, setCompletedIds] = useState<string[]>(initialCompletedIds);

  const activeItem = items.find((i) => i.id === activeItemId) ?? items[0];
  const completedSet = new Set(completedIds);
  const progressPct =
    course.item_count > 0 ? Math.round((completedSet.size / course.item_count) * 100) : 0;

  const savePosition = useCallback(
    async (seconds: number) => {
      if (!activeItem) return;
      const supabase = createClient();
      await supabase.rpc('save_position', {
        p_course: course.id,
        p_item: activeItem.id,
        p_position: Math.max(0, Math.floor(seconds)),
      });
    },
    [course.id, activeItem],
  );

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
    const current = playerRef.current?.getCurrentTime() ?? 0;
    if (current > 0) {
      void savePosition(current);
    }
    setActiveItemId(item.id);
    setStartSec(0);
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
        <div className="flex items-center gap-3 text-xs text-ink-muted">
          <span>
            Progress: <strong className="text-ink">{progressPct}%</strong> ({completedSet.size}/
            {course.item_count})
          </span>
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
            onAutoComplete={() => {
              void setItemProgress(activeItem.id, true);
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
              {items.map((item) => {
                const active = item.id === activeItem.id;
                const done = completedSet.has(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectLesson(item)}
                    className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-start text-sm transition-colors ${
                      active ? 'bg-bg font-medium' : 'hover:bg-bg/60'
                    }`}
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
                      {formatDuration(item.duration_sec)}
                    </span>
                  </button>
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
        </div>
      </div>
    </div>
  );
}
