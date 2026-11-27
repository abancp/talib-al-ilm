import { notFound } from 'next/navigation';
import { requireCurator } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { AdminNav } from '@/components/admin/AdminNav';
import { TrackForm } from '@/components/admin/TrackForm';
import { TrackCoursesEditor } from '@/components/admin/TrackCoursesEditor';
import { Link } from '@/lib/i18n/routing';
import type { Course, Subject, Track, TrackCourse } from '@/lib/types/database';

export default async function EditTrackPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  await requireCurator(locale);

  const supabase = await createClient();
  const [trackRes, subjectsRes, coursesRes, trackCoursesRes] = await Promise.all([
    supabase.from('tracks').select('*').eq('id', id).single(),
    supabase.from('subjects').select('id, name_en').order('name_en'),
    supabase
      .from('courses')
      .select('id, title, slug, level, language, status')
      .order('title'),
    supabase.from('track_courses').select('*').eq('track_id', id),
  ]);

  const track = trackRes.data as Track | null;
  if (!track) notFound();

  const subjects = (subjectsRes.data as Pick<Subject, 'id' | 'name_en'>[] | null) ?? [];
  const courses =
    (coursesRes.data as Pick<Course, 'id' | 'title' | 'slug' | 'level' | 'language' | 'status'>[] | null) ??
    [];
  const trackCourses = (trackCoursesRes.data as TrackCourse[] | null) ?? [];

  return (
    <div className="space-y-6">
      <AdminNav active="tracks" />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="meta-label text-gold">Learning Track</p>
          <h1 dir="auto" className="font-en-display mt-1 text-2xl font-semibold text-ink">
            {track.title}
          </h1>
          <p className="mt-1 text-xs text-ink-muted">/tracks/{track.slug}</p>
        </div>
        <div className="flex items-center gap-4 text-sm">
          {track.status === 'published' && (
            <Link href={`/tracks/${track.slug}`} className="text-green hover:underline">
              View public page →
            </Link>
          )}
          <Link href="/admin/tracks" className="text-ink-muted hover:text-ink">
            ← Back
          </Link>
        </div>
      </div>

      <TrackForm track={track} subjects={subjects} />

      <TrackCoursesEditor trackId={track.id} courses={courses} initial={trackCourses} />
    </div>
  );
}
