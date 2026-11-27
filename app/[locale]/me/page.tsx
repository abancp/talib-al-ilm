import { requireUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { getLearningCourses } from '@/lib/learning';
import { LearningCourseCard } from '@/components/LearningCourseCard';
import { EmptyState } from '@/components/EmptyState';
import { Link } from '@/lib/i18n/routing';

export default async function MyLearningPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const currentUser = await requireUser(locale);
  const supabase = await createClient();

  const entries = await getLearningCourses(supabase, currentUser.userId);
  const inProgress = entries.filter((entry) => !entry.enrollment.completed_at);
  const completed = entries.filter((entry) => Boolean(entry.enrollment.completed_at));
  const lessonsCompleted = entries.reduce((total, entry) => total + entry.completedCount, 0);

  return (
    <div className="space-y-10">
      <section className="space-y-3">
        <p className="meta-label text-gold">My Learning</p>
        <h1 className="font-en-display text-3xl font-semibold text-ink sm:text-4xl">
          {currentUser.profile?.display_name
            ? `Welcome back, ${currentUser.profile.display_name}`
            : 'Welcome back'}
        </h1>
        <p className="max-w-2xl text-sm text-ink-muted">
          Pick up where you stopped, review completed courses, and keep your study path moving.
        </p>
        <div className="flex flex-wrap gap-3 pt-2 text-sm">
          <span className="rounded-full border border-line bg-surface px-3 py-1 text-ink-muted">
            <strong className="font-medium text-ink">{inProgress.length}</strong> in progress
          </span>
          <span className="rounded-full border border-line bg-surface px-3 py-1 text-ink-muted">
            <strong className="font-medium text-ink">{completed.length}</strong> completed
          </span>
          <span className="rounded-full border border-line bg-surface px-3 py-1 text-ink-muted">
            <strong className="font-medium text-ink">{lessonsCompleted}</strong> lessons finished
          </span>
        </div>
      </section>

      {entries.length === 0 ? (
        <EmptyState
          title="You have not started a course yet."
          description="Browse the catalog, open a course, and your progress will appear here automatically."
          action={
            <Link
              href="/courses"
              className="rounded-lg bg-green px-5 py-2.5 text-sm font-medium text-surface transition-opacity hover:opacity-90"
            >
              Browse Courses
            </Link>
          }
        />
      ) : (
        <>
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-en-display text-2xl font-semibold text-ink">In Progress</h2>
              <span className="text-sm text-ink-muted">{inProgress.length} course(s)</span>
            </div>
            {inProgress.length === 0 ? (
              <EmptyState
                title="No courses in progress."
                description="Every course you started has been completed. Start something new to keep learning."
                action={
                  <Link href="/courses" className="text-sm font-medium text-green hover:underline">
                    Browse Courses →
                  </Link>
                }
              />
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {inProgress.map((entry) => (
                  <LearningCourseCard key={entry.course.id} entry={entry} />
                ))}
              </div>
            )}
          </section>

          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-en-display text-2xl font-semibold text-ink">Completed</h2>
              <span className="text-sm text-ink-muted">{completed.length} course(s)</span>
            </div>
            {completed.length === 0 ? (
              <EmptyState
                title="No completed courses yet."
                description="Finish all lessons in a course to see it here."
              />
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {completed.map((entry) => (
                  <LearningCourseCard key={entry.course.id} entry={entry} />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
