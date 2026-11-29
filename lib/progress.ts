import type { CourseItem } from './types/database';

export interface WatchPositionInput {
  item_id: string;
  max_position_sec: number;
}

/**
 * Course progress derived from the furthest point watched in each lesson.
 * Completed lessons always count as fully watched.
 * Returns 100% only when every lesson is completed; otherwise caps at 99%.
 */
export function watchProgressPct(
  items: Pick<CourseItem, 'id' | 'duration_sec'>[],
  positions: WatchPositionInput[],
  completedIds: string[] = [],
): number {
  if (items.length === 0) return 0;

  const completed = new Set(completedIds);
  const allCompleted = items.every((item) => completed.has(item.id));
  if (allCompleted) return 100;

  const totalDuration = items.reduce((sum, item) => sum + Math.max(0, item.duration_sec), 0);
  if (totalDuration === 0) {
    return Math.min(99, Math.floor((completed.size / items.length) * 100));
  }

  const watchedByItem = new Map(
    positions.map((position) => [position.item_id, Math.max(0, position.max_position_sec)]),
  );

  const watchedDuration = items.reduce((sum, item) => {
    const duration = Math.max(0, item.duration_sec);
    const watched = completed.has(item.id)
      ? duration
      : Math.min(duration, watchedByItem.get(item.id) ?? 0);
    return sum + watched;
  }, 0);

  return Math.max(0, Math.min(99, Math.floor((watchedDuration / totalDuration) * 100)));
}

/**
 * Combines lesson completion and watch-time progress.
 * Returns 100% only when all lessons are completed; otherwise caps at 99%.
 */
export function courseProgressPct(
  items: Pick<CourseItem, 'id' | 'duration_sec'>[],
  positions: WatchPositionInput[],
  completedIds: string[] = [],
  totalItemCount = items.length,
): number {
  const completedCount = new Set(completedIds).size;
  if (totalItemCount > 0 && completedCount >= totalItemCount) {
    return 100;
  }

  const lessonPct =
    totalItemCount > 0 ? Math.min(99, Math.floor((completedCount / totalItemCount) * 100)) : 0;
  const watchedPct = watchProgressPct(items, positions, completedIds);
  return Math.min(99, Math.max(lessonPct, watchedPct));
}
