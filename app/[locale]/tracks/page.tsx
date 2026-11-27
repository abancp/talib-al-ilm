import { createClient } from '@/lib/supabase/server';
import { getCurrentUser } from '@/lib/auth';
import { getTrackSummaries } from '@/lib/learning';
import { ProgressBar } from '@/components/ProgressBar';
import { EmptyState } from '@/components/EmptyState';
import { Link } from '@/lib/i18n/routing';

export default async function TracksPage() {
  const currentUser = await getCurrentUser();
  const supabase = await createClient();
  const tracks = await getTrackSummaries(supabase, currentUser?.userId ?? null);

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <p className="meta-label text-gold">Structured Paths</p>
        <h1 className="font-en-display text-3xl font-semibold text-ink sm:text-4xl">
          Learning Tracks
        </h1>
        <p className="max-w-2xl text-sm text-ink-muted">
          Follow a recommended order from foundation to specialist, one course at a time.
        </p>
      </div>

      {tracks.length === 0 ? (
        <EmptyState
          title="No published tracks yet."
          description="Curators can build tracks from the admin workspace."
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          {tracks.map((summary) => (
            <article
              key={summary.track.id}
              className="flex flex-col gap-4 rounded-[var(--radius)] border border-line bg-surface p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <span className="meta-label text-gold">
                  {summary.subjectName ?? 'Learning Track'}
                </span>
                <span className="rounded-full border border-line px-2 py-0.5 text-xs text-ink-muted">
                  {summary.courseCount} course{summary.courseCount === 1 ? '' : 's'}
                </span>
              </div>

              <h2 dir="auto" className="font-en-display text-2xl font-semibold text-ink">
                {summary.track.title}
              </h2>

              {summary.track.description && (
                <p dir="auto" className="line-clamp-3 text-sm text-ink-muted">
                  {summary.track.description}
                </p>
              )}

              {currentUser && summary.courseCount > 0 && (
                <div className="space-y-1.5">
                  <ProgressBar
                    value={summary.progressPct}
                    label={`${summary.track.title} progress`}
                  />
                  <div className="flex items-center justify-between text-xs text-ink-muted">
                    <span>
                      {summary.completedCount} of {summary.courseCount} courses completed
                    </span>
                    <span>{summary.progressPct}%</span>
                  </div>
                </div>
              )}

              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-sm">
                <Link
                  href={`/tracks/${summary.track.slug}`}
                  className="font-medium text-green hover:underline"
                >
                  View track →
                </Link>
                {currentUser && summary.nextCourseSlug && (
                  <Link
                    href={`/courses/${summary.nextCourseSlug}`}
                    className="text-xs text-ink-muted hover:text-ink"
                  >
                    Next up →
                  </Link>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
