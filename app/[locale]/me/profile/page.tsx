import { requireUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { getLearningCourses } from '@/lib/learning';
import { getActivitySummary } from '@/lib/activity-data';
import { ActivityHeatmap } from '@/components/ActivityHeatmap';
import { BadgeStrip } from '@/components/BadgeStrip';
import { ProfileCourseSwitcher } from '@/components/ProfileCourseSwitcher';
import { WeeklyGoalCard } from '@/components/WeeklyGoalCard';
import { ArrowIcon } from '@/components/Icons';
import { SignOutButton } from '@/components/SignOutButton';
import { cardGlow, cardSurface, secondaryButton } from '@/lib/ui';
import { Link } from '@/lib/i18n/routing';
import type { Profile } from '@/lib/types/database';

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const currentUser = await requireUser(locale);
  const supabase = await createClient();

  const profile: Profile = currentUser.profile ?? {
    id: currentUser.userId,
    display_name: currentUser.email?.split('@')[0] ?? 'Student',
    avatar_url: null,
    ui_lang: 'en',
    role: 'student',
    created_at: '',
    timezone: 'Asia/Kolkata',
    week_start: 0,
    weekly_goal_type: null,
    weekly_goal_target: null,
    profile_visibility: 'private',
  };

  const [summary, entries] = await Promise.all([
    getActivitySummary(supabase, currentUser.userId, profile),
    getLearningCourses(supabase, currentUser.userId),
  ]);

  const inProgress = entries.filter((entry) => !entry.enrollment.completed_at);
  const completed = entries.filter((entry) => Boolean(entry.enrollment.completed_at));

  const stats = [
    { label: 'Hours watched', value: (summary.totals.seconds / 3600).toFixed(1) },
    { label: 'Lessons completed', value: String(summary.totals.lessons) },
    { label: 'Courses completed', value: String(summary.totals.courses) },
    { label: 'Notes written', value: String(summary.totals.notes) },
    { label: 'Current streak', value: `${summary.streak.current} days` },
    { label: 'Longest streak', value: `${summary.streak.longest} days` },
  ];

  return (
    <div className="space-y-8 sm:space-y-10">
      <section className="space-y-4">
        <p className="meta-label text-gold">Own profile</p>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {profile.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profile.avatar_url}
                alt=""
                className="h-16 w-16 rounded-full border border-line object-cover"
              />
            ) : (
              <span className="flex h-16 w-16 items-center justify-center rounded-full border border-line bg-surface font-en-display text-2xl text-gold">
                {profile.display_name.slice(0, 1).toUpperCase()}
              </span>
            )}
            <div>
              <h1 className="font-en-display text-3xl font-semibold text-ink">{profile.display_name}</h1>
              <p className="text-sm text-ink-muted">
                Member since{' '}
                {profile.created_at ? new Date(profile.created_at).toLocaleDateString('en') : 'today'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {profile.profile_visibility === 'badges_public' && (
              <Link href={`/u/${currentUser.userId}`} className={secondaryButton}>
                View public profile
                <ArrowIcon className="h-4 w-4" />
              </Link>
            )}
            <Link href="/me/settings" className={secondaryButton}>
              Profile settings
              <ArrowIcon className="h-4 w-4" />
            </Link>
            <Link href="/me/notes/export" className={secondaryButton}>
              Export notes
              <ArrowIcon className="h-4 w-4" />
            </Link>
            <SignOutButton />
          </div>
        </div>

        <BadgeStrip badges={summary.badges} />

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {stats.map((stat) => (
            <div key={stat.label} className={`${cardSurface} ${cardGlow} p-4`}>
              <p className="meta-label text-gold">{stat.label}</p>
              <p className="mt-1 font-en-display text-2xl font-semibold text-ink">{stat.value}</p>
            </div>
          ))}
        </div>
      </section>

      <ActivityHeatmap
        days={summary.days}
        restDays={summary.streak.restDays}
        availableRest={summary.streak.availableRest}
        today={summary.today}
        weekStart={profile.week_start ?? 0}
      />

      <WeeklyGoalCard
        current={summary.weekly.current}
        target={profile.weekly_goal_target}
        type={profile.weekly_goal_type}
        pct={summary.weekly.pct}
      />

      <ProfileCourseSwitcher
        active={inProgress}
        completed={completed}
        today={summary.today}
      />

    </div>
  );
}
