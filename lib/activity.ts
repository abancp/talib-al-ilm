export type WeeklyGoalType = 'lessons' | 'minutes' | 'days';

export interface ActivityDay {
  day: string;
  points: number;
  seconds_watched: number;
  lessons_completed: number;
  notes_written: number;
  courses_completed?: number;
}

export interface WeeklyGoal {
  type: WeeklyGoalType | null;
  target: number | null;
}

export interface StreakSummary {
  current: number;
  longest: number;
  /** Calendar days covered by an earned rest day. */
  restDays: string[];
  /** Earned but not yet used rest days in the current run. */
  availableRest: number;
}

const DAY_MS = 86_400_000;
const REST_EVERY = 6;

function parseDay(day: string): Date {
  return new Date(`${day}T00:00:00Z`);
}

function formatDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(day: string, count: number): string {
  return formatDay(new Date(parseDay(day).getTime() + count * DAY_MS));
}

export function todayInTimezone(timezone: string): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export function dayDifference(from: string, to: string): number {
  return Math.round((parseDay(to).getTime() - parseDay(from).getTime()) / DAY_MS);
}

export function pointsForDay(row: Pick<
  ActivityDay,
  'seconds_watched' | 'lessons_completed' | 'notes_written' | 'courses_completed'
>): number {
  const watched = Math.min(Math.max(0, Math.floor(row.seconds_watched)), 10_800);
  const lessons = Math.max(0, Math.floor(row.lessons_completed));
  const notes = Math.min(Math.max(0, Math.floor(row.notes_written)), 5);
  const courses = Math.max(0, Math.floor(row.courses_completed ?? 0));
  return Math.floor(watched / 600) + lessons + notes + courses * 10;
}

export function heatmapLevel(points: number): 0 | 1 | 2 | 3 | 4 {
  if (points <= 0) return 0;
  if (points <= 2) return 1;
  if (points <= 5) return 2;
  if (points <= 9) return 3;
  return 4;
}

/**
 * Streaks use earned rest days: every 6 active days in a run earns one rest
 * day. An uncovered missed day ends the run. Today is ignored until it has
 * activity so an unfinished day never breaks yesterday's streak.
 */
export function computeStreaks(days: ActivityDay[], today: string): StreakSummary {
  const active = new Set(
    days.filter((row) => row.points >= 1).map((row) => row.day),
  );
  const end = active.has(today) ? today : addDays(today, -1);
  const earliest = days.reduce<string | null>(
    (min, row) => (row.points >= 1 && (!min || row.day < min) ? row.day : min),
    null,
  );
  const start = earliest && earliest < end ? earliest : addDays(end, -364);
  const windowStart = addDays(end, -399);
  const from = start > windowStart ? start : windowStart;

  let activeCount = 0;
  let credited = 0;
  let available = 0;
  let current = 0;
  let longest = 0;
  const restDays: string[] = [];

  for (let day = from; day <= end; day = addDays(day, 1)) {
    if (active.has(day)) {
      activeCount += 1;
      const earned = Math.floor(activeCount / REST_EVERY);
      if (earned > credited) {
        available += earned - credited;
        credited = earned;
      }
      current += 1;
      longest = Math.max(longest, current);
    } else if (available > 0) {
      available -= 1;
      current += 1;
      restDays.push(day);
      longest = Math.max(longest, current);
    } else {
      current = 0;
      activeCount = 0;
      credited = 0;
      available = 0;
    }
  }

  return { current, longest, restDays, availableRest: available };
}

export function weekRange(today: string, weekStart = 0): { start: string; end: string } {
  const day = parseDay(today).getUTCDay();
  const offset = (day - weekStart + 7) % 7;
  const start = addDays(today, -offset);
  return { start, end: addDays(start, 6) };
}

export function weeklyProgress(
  days: ActivityDay[],
  goal: WeeklyGoal,
  weekStart = 0,
  today = new Date().toISOString().slice(0, 10),
): { current: number; target: number | null; pct: number } {
  const { start, end } = weekRange(today, weekStart);
  const currentWeek = days.filter((row) => row.day >= start && row.day <= end);

  let current = 0;
  if (goal.type === 'lessons') {
    current = currentWeek.reduce((sum, row) => sum + row.lessons_completed, 0);
  } else if (goal.type === 'minutes') {
    current = Math.floor(currentWeek.reduce((sum, row) => sum + row.seconds_watched, 0) / 60);
  } else if (goal.type === 'days') {
    current = currentWeek.filter((row) => row.points >= 1).length;
  }

  const target = goal.target;
  const pct = target && target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
  return { current, target, pct };
}

export function paceMessage(
  remainingLessons: number,
  targetDate: string | null,
  today: string,
): string {
  if (remainingLessons <= 0) return 'Course complete. Well done.';
  if (!targetDate) return 'Set a target date to see your daily pace.';

  const daysLeft = dayDifference(today, targetDate);
  if (daysLeft <= 0) return 'A lesson today brings you back on track.';
  if (daysLeft < remainingLessons) return 'A lesson today brings you back on track.';

  const every = Math.ceil(daysLeft / remainingLessons);
  return every <= 1
    ? 'About 1 lesson a day keeps you on track.'
    : `About 1 lesson every ${every} days keeps you on track.`;
}
