import type { CourseItem } from './types/database';

export interface WatchPositionInput {
  item_id: string;
  max_position_sec: number;
}

/**
 * Course progress derived from the furthest point watched in each lesson.
 * Completed lessons always count as fully watched.
 */
export function watchProgressPct(
  items: Pick<CourseItem, 'id' | 'duration_sec'>[],
  positions: WatchPositionInput[],
  completedIds: string[] = [],
): number {
  const totalDuration = items.reduce((sum, item) => sum + Math.max(0, item.duration_sec), 0);
  if (totalDuration === 0) return 0;

  const completed = new Set(completedIds);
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

  return Math.max(0, Math.min(100, Math.round((watchedDuration / totalDuration) * 100)));
}
