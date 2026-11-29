import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getCurrentUser } from '@/lib/auth';
import { getTrackEntries } from '@/lib/learning';
import { ProgressBar } from '@/components/ProgressBar';
import { EmptyState } from '@/components/EmptyState';
import { Link } from '@/lib/i18n/routing';
import {
  formatDuration,
  LANGUAGE_LABELS,
  LEVEL_LABELS,
  type Subject,
  type Track,
} from '@/lib/types/database';

export default async function TrackDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { slug } = await params;
  const currentUser = await getCurrentUser();
  const supabase = await createClient();

  const { data: trackData } = await supabase.from('tracks').select('*').eq('slug', slug).single();
  const track = trackData as Track | null;
  if (!track) notFound();

  const isCurator =
    currentUser?.profile?.role === 'curator' || currentUser?.profile?.role === 'admin';

  if (track.status !== 'published' && !isCurator) notFound();

  const [subjectRes, entries] = await Promise.all([
    track.subject_id
      ? supabase.from('subjects').select('id, name_en').eq('id', track.subject_id).single()
      : Promise.resolve({ data: null }),
    getTrackEntries(supabase, track.id, currentUser?.userId, {
      includeUnpublished: isCurator,
    }),
  ]);

  const subject = subjectRes.data as Pick<Subject, 'id' | 'name_en'> | null;
  const completedCount = entries.filter((entry) => entry.completed).length;
  const progressPct =
    entries.length === 0
      ? 0
      : completedCount >= entries.length
        ? 100
        : Math.min(99, Math.floor((completedCount / entries.length) * 100));
  const nextEntry = entries.find((entry) => !entry.completed);

  return (
    <div className="space-y-10">
      <div className="space-y-4 rounded-[var(--radius)] border border-line bg-surface p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link href="/tracks" className="text-sm text-ink-muted hover:text-ink">
            ← All tracks
          </Link>
          {isCurator && (
            <div className="flex items-center gap-3 text-sm">
              {track.status !== 'published' && (
                <span className="rounded-full bg-line px-2 py-0.5 text-xs text-ink-muted">
                  {track.status} preview
                </span>
              )}
              <Link href={`/admin/tracks/${track.id}`} className="text-green hover:underline">
                Edit track →
              </Link>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <p className="meta-label text-gold">{subject?.name_en ?? 'Learning Track'}</p>
          <h1 dir="auto" className="font-en-display text-3xl font-semibold text-ink sm:text-4xl">
            {track.title}
          </h1>
        </div>

        {track.description && (
          <p dir="auto" className="max-w-3xl whitespace-pre-line text-base text-ink-muted">
            {track.description}
          </p>
        )}

        <div className="space-y-2 border-t border-line pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-ink-muted">
            <span>
              {completedCount} of {entries.length} courses completed
            </span>
            <span>{progressPct}%</span>
          </div>
          <ProgressBar value={progressPct} label={`${track.title} progress`} />
        </div>

        {nextEntry && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gold/40 bg-bg p-4">
            <div>
              <p className="meta-label text-gold">Next up</p>
              <p dir="auto" className="mt-1 text-base font-medium text-ink">
                {nextEntry.course.title}
              </p>
              <p className="text-xs text-ink-muted">
                {LEVEL_LABELS[nextEntry.trackCourse.level]} · {nextEntry.course.item_count} lessons
              </p>
            </div>
            <Link
              href={`/courses/${nextEntry.course.slug}`}
              className="rounded-lg bg-green px-4 py-2 text-sm font-medium text-surface transition-opacity hover:opacity-90"
            >
              Open course
            </Link>
          </div>
        )}

        {!nextEntry && entries.length > 0 && (
          <p className="rounded-lg border border-green/30 bg-green/10 p-4 text-sm font-medium text-green">
            Track complete — every course in this track has been finished.
          </p>
        )}
      </div>

      {entries.length === 0 ? (
        <EmptyState
          title="This track has no courses yet."
          description="Curators can add courses to the track from the admin workspace."
        />
      ) : (
        <section className="space-y-4">
          <h2 className="font-en-display text-2xl font-semibold text-ink">Course Ladder</h2>
          <ol className="space-y-3">
            {entries.map((entry, index) => {
              const isNext = nextEntry?.course.id === entry.course.id;
              return (
                <li
                  key={entry.course.id}
                  className={`flex gap-4 rounded-[var(--radius)] border bg-surface p-4 sm:p-5 ${
                    isNext ? 'border-gold' : 'border-line'
                  }`}
                >
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-medium ${
                      entry.completed
                        ? 'bg-green text-surface'
                        : isNext
                          ? 'border border-gold text-gold'
                          : 'border border-line text-ink-muted'
                    }`}
                    aria-hidden="true"
                  >
                    {entry.completed ? '✓' : index + 1}
                  </div>

                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-line px-2 py-0.5 text-xs text-ink-muted">
                          {LEVEL_LABELS[entry.trackCourse.level]}
                        </span>
                        <span className="rounded-full border border-line px-2 py-0.5 text-xs text-ink-muted">
                          {LANGUAGE_LABELS[entry.course.language]}
                        </span>
                        {entry.completed && (
                          <span className="rounded-full bg-green/15 px-2 py-0.5 text-xs font-medium text-green">
                            Completed
                          </span>
                        )}
                        {isNext && (
                          <span className="rounded-full bg-gold/15 px-2 py-0.5 text-xs font-medium text-gold">
                            Next up
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-ink-muted">
                        {entry.course.item_count} lessons ·{' '}
                        {formatDuration(entry.course.total_duration_sec)}
                      </span>
                    </div>

                    <Link
                      href={`/courses/${entry.course.slug}`}
                      dir="auto"
                      className="font-en-display block text-lg font-semibold text-ink hover:text-green"
                    >
                      {entry.course.title}
                    </Link>

                    {currentUser && (
                      <div className="space-y-1">
                        <ProgressBar
                          value={entry.progressPct}
                          label={`${entry.course.title} progress`}
                        />
                        <p className="text-xs text-ink-muted">{entry.progressPct}% complete</p>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      )}
    </div>
  );
}
