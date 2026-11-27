import { requireCurator } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { AdminNav } from '@/components/admin/AdminNav';
import { Link } from '@/lib/i18n/routing';
import { formatDuration, LANGUAGE_LABELS, LEVEL_LABELS, type Course } from '@/lib/types/database';

export default async function AdminDashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  await requireCurator(locale);

  const supabase = await createClient();
  const { data: courses } = await supabase
    .from('courses')
    .select('*')
    .order('updated_at', { ascending: false });

  const list = (courses as Course[] | null) ?? [];

  return (
    <div className="space-y-8">
      <AdminNav active="courses" />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="meta-label text-gold">Curator Workspace</p>
          <h1 className="font-en-display mt-1 text-3xl font-semibold text-ink">Courses</h1>
        </div>
        <Link
          href="/admin/courses/new"
          className="rounded-lg bg-green px-4 py-2 text-sm font-medium text-surface transition-opacity hover:opacity-90"
        >
          + Import YouTube Playlist
        </Link>
      </div>

      {list.length === 0 ? (
        <div className="rounded-[var(--radius)] border border-line bg-surface p-8 text-center text-sm text-ink-muted">
          No courses yet. Import your first YouTube playlist to get started.
        </div>
      ) : (
        <div className="divide-y divide-line rounded-[var(--radius)] border border-line bg-surface">
          {list.map((course) => (
            <div
              key={course.id}
              className="flex flex-wrap items-center justify-between gap-4 p-4 sm:px-6"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      course.status === 'published'
                        ? 'bg-green/15 text-green'
                        : 'bg-line text-ink-muted'
                    }`}
                  >
                    {course.status}
                  </span>
                  <span className="text-xs text-ink-muted">
                    {LEVEL_LABELS[course.level]} · {LANGUAGE_LABELS[course.language]}
                  </span>
                </div>
                <h2 dir="auto" className="text-base font-medium text-ink">
                  {course.title}
                </h2>
                <p className="text-xs text-ink-muted">
                  {course.item_count} lessons · {formatDuration(course.total_duration_sec)}
                </p>
              </div>
              <div className="flex items-center gap-3">
                {course.status === 'published' && (
                  <Link
                    href={`/courses/${course.slug}`}
                    className="text-sm text-ink-muted hover:text-ink"
                  >
                    View
                  </Link>
                )}
                <Link
                  href={`/admin/courses/${course.id}`}
                  className="rounded-lg border border-line px-3 py-1.5 text-sm text-ink hover:border-gold"
                >
                  Edit
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
