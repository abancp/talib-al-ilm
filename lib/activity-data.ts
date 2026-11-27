import type { SupabaseClient } from '@supabase/supabase-js';
import { computeStreaks, todayInTimezone, weeklyProgress } from './activity';
import type { DailyActivity, Profile, UserBadge } from './types/database';

export async function getActivitySummary(
  supabase: SupabaseClient,
  userId: string,
  profile: Profile | null,
) {
  const [activityRes, badgesRes] = await Promise.all([
    supabase
      .from('daily_activity')
      .select('*')
      .eq('user_id', userId)
      .order('day', { ascending: false })
      .limit(400),
    supabase.from('user_badges').select('*').eq('user_id', userId),
  ]);

  const days = (activityRes.data as DailyActivity[] | null) ?? [];
  const badges = (badgesRes.data as UserBadge[] | null) ?? [];
  const timezone = profile?.timezone || 'Asia/Kolkata';
  const today = todayInTimezone(timezone);
  const streak = computeStreaks(days, today);
  const weekly = weeklyProgress(
    days,
    { type: profile?.weekly_goal_type ?? null, target: profile?.weekly_goal_target ?? null },
    profile?.week_start ?? 0,
    today,
  );

  const totals = days.reduce(
    (sum, row) => ({
      seconds: sum.seconds + row.seconds_watched,
      lessons: sum.lessons + row.lessons_completed,
      notes: sum.notes + row.notes_written,
      courses: sum.courses + row.courses_completed,
    }),
    { seconds: 0, lessons: 0, notes: 0, courses: 0 },
  );

  return { days, badges, today, streak, weekly, totals };
}
