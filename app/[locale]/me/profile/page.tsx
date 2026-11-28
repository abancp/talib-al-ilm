import { requireUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { getLearningCourses } from '@/lib/learning';
import { getActivitySummary } from '@/lib/activity-data';
import { ActivityHeatmap } from '@/components/ActivityHeatmap';
import { BadgeShelf } from '@/components/BadgeShelf';
import { LearningCourseCard } from '@/components/LearningCourseCard';
import { ProgressRing } from '@/components/ProgressRing';
import { EmptyState } from '@/components/EmptyState';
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

  const [summary, entries, notesRes] = await Promise.all([
    getActivitySummary(supabase, currentUser.userId, profile),
    getLearningCourses(supabase, currentUser.userId),
    supabase
      .from('notes')
      .select('id, body_md, created_at, share_token, courses(slug, title)')
      .eq('user_id', currentUser.userId)
      .order('created_at', { ascending: false })
      .limit(6),
  ]);

  type RecentNote = {
    id: string;
    body_md: string;
    created_at: string;
    share_token: string;
    courses: { slug: string; title: string } | null;
  };
  const recentNotes = (notesRes.data as RecentNote[] | null) ?? [];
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
    <div className="space-y-10">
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
            <SignOutButton />
          </div>
        </div>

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

      <section className={`${cardSurface} ${cardGlow} space-y-4 p-5 sm:p-6`}>
        <h2 className="font-en-display text-xl font-semibold text-ink">Weekly goal</h2>
        <div className="flex flex-wrap items-center gap-4">
          <ProgressRing value={summary.weekly.pct} label="Weekly goal progress" size={84} />
          <p className="text-sm text-ink-muted">
            {summary.weekly.target
              ? `${summary.weekly.current} of ${summary.weekly.target} ${profile.weekly_goal_type ?? 'lessons'} this week`
              : 'Set a weekly goal in profile settings to see your ring.'}
          </p>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-en-display text-2xl font-semibold text-ink">In Progress</h2>
        {inProgress.length === 0 ? (
          <EmptyState title="No courses in progress." description="Start a course to see it here." />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {inProgress.map((entry) => (
              <LearningCourseCard key={entry.course.id} entry={entry} today={summary.today} />
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="font-en-display text-2xl font-semibold text-ink">Completed</h2>
        {completed.length === 0 ? (
          <EmptyState title="No completed courses yet." description="Finish a course to see it here." />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {completed.map((entry) => (
              <LearningCourseCard key={entry.course.id} entry={entry} today={summary.today} />
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="font-en-display text-2xl font-semibold text-ink">Badges</h2>
        <BadgeShelf badges={summary.badges} />
      </section>

      <section className="space-y-4">
        <h2 className="font-en-display text-2xl font-semibold text-ink">Recent notes</h2>
        {recentNotes.length === 0 ? (
          <EmptyState title="No notes yet." description="Notes you write while learning appear here." />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {recentNotes.map((note) => (
              <article key={note.id} className={`${cardSurface} space-y-2 p-4`}>
                <p className="line-clamp-3 text-sm text-ink" dir="auto">
                  {note.body_md}
                </p>
                <Link
                  href={`/notes/share/${note.share_token}`}
                  className="inline-flex items-center gap-1 text-xs font-medium text-green hover:text-gold"
                >
                  {note.courses?.title ?? 'Open note'}
                  <ArrowIcon className="h-3 w-3" />
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
