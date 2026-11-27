import { requireCurator } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { AdminNav } from '@/components/admin/AdminNav';
import { Link } from '@/lib/i18n/routing';
import type { Subject, Track, TrackCourse } from '@/lib/types/database';

export default async function AdminTracksPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  await requireCurator(locale);

  const supabase = await createClient();
  const [tracksRes, subjectsRes, trackCoursesRes] = await Promise.all([
    supabase.from('tracks').select('*').order('updated_at', { ascending: false }),
    supabase.from('subjects').select('id, name_en'),
    supabase.from('track_courses').select('track_id, course_id'),
  ]);

  const tracks = (tracksRes.data as Track[] | null) ?? [];
  const subjectMap = new Map(
    ((subjectsRes.data as Pick<Subject, 'id' | 'name_en'>[] | null) ?? []).map((subject) => [
      subject.id,
      subject.name_en,
    ]),
  );
  const courseCounts = new Map<string, number>();
  for (const row of (trackCoursesRes.data as Pick<TrackCourse, 'track_id'>[] | null) ?? []) {
    courseCounts.set(row.track_id, (courseCounts.get(row.track_id) ?? 0) + 1);
  }

  return (
    <div className="space-y-6">
      <AdminNav active="tracks" />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="meta-label text-gold">Curator Workspace</p>
          <h1 className="font-en-display mt-1 text-3xl font-semibold text-ink">Learning Tracks</h1>
          <p className="mt-1 max-w-2xl text-sm text-ink-muted">
            Build ordered course ladders from foundation to specialist.
          </p>
        </div>
        <Link
          href="/admin/tracks/new"
          className="rounded-lg bg-green px-4 py-2 text-sm font-medium text-surface transition-opacity hover:opacity-90"
        >
          + New Track
        </Link>
      </div>

      {tracks.length === 0 ? (
        <div className="rounded-[var(--radius)] border border-line bg-surface p-8 text-center text-sm text-ink-muted">
          No tracks yet. Create your first learning track to guide students through a structured
          path.
        </div>
      ) : (
        <div className="divide-y divide-line rounded-[var(--radius)] border border-line bg-surface">
          {tracks.map((track) => {
            const count = courseCounts.get(track.id) ?? 0;
            const subjectName = track.subject_id ? subjectMap.get(track.subject_id) : null;
            return (
              <div
                key={track.id}
                className="flex flex-wrap items-center justify-between gap-4 p-4 sm:px-6"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        track.status === 'published'
                          ? 'bg-green/15 text-green'
                          : 'bg-line text-ink-muted'
                      }`}
                    >
                      {track.status}
                    </span>
                    <span className="text-xs text-ink-muted">
                      {subjectName ?? 'No subject'} · {count} course{count === 1 ? '' : 's'}
                    </span>
                  </div>
                  <h2 dir="auto" className="text-base font-medium text-ink">
                    {track.title}
                  </h2>
                  <p className="text-xs text-ink-muted">/tracks/{track.slug}</p>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  {track.status === 'published' && (
                    <Link
                      href={`/tracks/${track.slug}`}
                      className="text-ink-muted hover:text-ink"
                    >
                      View
                    </Link>
                  )}
                  <Link
                    href={`/admin/tracks/${track.id}`}
                    className="rounded-lg border border-line px-3 py-1.5 text-ink hover:border-gold"
                  >
                    Edit
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
