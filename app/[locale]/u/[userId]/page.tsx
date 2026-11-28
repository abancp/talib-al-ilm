import { createClient } from '@/lib/supabase/server';
import { EmptyState } from '@/components/EmptyState';
import { BadgeShelf } from '@/components/BadgeShelf';
import { Link } from '@/lib/i18n/routing';
import { BADGES, type BadgeKey } from '@/lib/badges';
import type { PublicProfile, UserBadge } from '@/lib/types/database';

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ locale: string; userId: string }>;
}) {
  const { userId } = await params;
  const supabase = await createClient();
  const { data } = await supabase.rpc('get_public_profile', { p_user: userId });

  const profile = (data as PublicProfile | null) ?? null;
  if (!profile || !profile.displayName) {
    return (
      <EmptyState
        title="Nothing is shared here."
        description="This student keeps their learning private, or this profile does not exist."
        action={
          <Link href="/me/settings" className="text-sm font-medium text-green hover:underline">
            Choose what to share
          </Link>
        }
      />
    );
  }

  const badges: UserBadge[] = profile.badges.flatMap((badge) =>
    badge.key in BADGES
      ? [{ user_id: userId, badge_key: badge.key as BadgeKey, earned_at: badge.earnedAt }]
      : [],
  );

  return (
    <div className="space-y-10">
      <section className="space-y-2">
        <p className="meta-label text-gold">Shared learning</p>
        <h1 className="font-en-display text-3xl font-semibold text-ink">{profile.displayName}</h1>
        <p className="text-sm text-ink-muted">
          Badges and completed courses only. Study hours, activity, and notes stay private.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="font-en-display text-2xl font-semibold text-ink">Badges</h2>
        <BadgeShelf badges={badges} showLocked={false} />
      </section>

      <section className="space-y-4">
        <h2 className="font-en-display text-2xl font-semibold text-ink">Completed courses</h2>
        {profile.completedCourses.length === 0 ? (
          <EmptyState
            title="No completed courses shared yet."
            description="Completed courses will appear here as they are finished."
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {profile.completedCourses.map((course) => (
              <article key={course.slug} className="rounded-[var(--radius)] border border-line bg-surface p-4">
                <Link href={`/courses/${course.slug}`} className="font-medium text-ink hover:text-gold">
                  {course.title}
                </Link>
                <p className="text-xs text-ink-muted">
                  Completed {new Date(course.completedAt).toLocaleDateString('en')}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
