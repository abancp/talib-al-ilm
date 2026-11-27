import { requireUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { getLearningCourses } from '@/lib/learning';
import { LearningCourseCard } from '@/components/LearningCourseCard';
import { EmptyState } from '@/components/EmptyState';
import { Link } from '@/lib/i18n/routing';
import type { BookmarkTarget } from '@/lib/types/database';

export default async function MyLearningPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const currentUser = await requireUser(locale);
  const supabase = await createClient();

  const entries = await getLearningCourses(supabase, currentUser.userId);

  const { data: bookmarkRowsData } = await supabase
    .from('bookmarks')
    .select('target_type, target_id')
    .eq('user_id', currentUser.userId)
    .order('created_at', { ascending: false });
  const bookmarkRows = (bookmarkRowsData as { target_type: BookmarkTarget; target_id: string }[] | null) ?? [];
  const courseIds = bookmarkRows.filter((row) => row.target_type === 'course').map((row) => row.target_id);
  const itemIds = bookmarkRows.filter((row) => row.target_type === 'item').map((row) => row.target_id);
  const noteIds = bookmarkRows.filter((row) => row.target_type === 'note').map((row) => row.target_id);

  const [savedCoursesRes, savedItemsRes, savedNotesRes] = await Promise.all([
    courseIds.length > 0
      ? supabase.from('courses').select('id, slug, title').in('id', courseIds)
      : Promise.resolve({ data: [] }),
    itemIds.length > 0
      ? supabase
          .from('course_items')
          .select('id, course_id, position, title, courses(slug, title)')
          .in('id', itemIds)
      : Promise.resolve({ data: [] }),
    noteIds.length > 0
      ? supabase
          .from('notes')
          .select('id, course_id, share_token, body_md, public_description, public_state, courses(slug, title)')
          .in('id', noteIds)
      : Promise.resolve({ data: [] }),
  ]);

  type SavedCourse = { id: string; slug: string; title: string };
  type SavedItem = {
    id: string;
    course_id: string;
    position: number;
    title: string;
    courses: { slug: string; title: string } | null;
  };
  type SavedNote = {
    id: string;
    course_id: string;
    share_token: string;
    body_md: string;
    public_description: string | null;
    public_state: string;
    courses: { slug: string; title: string } | null;
  };

  const savedCourses = (savedCoursesRes.data as SavedCourse[] | null) ?? [];
  const savedItems = (savedItemsRes.data as SavedItem[] | null) ?? [];
  const savedNotes = (savedNotesRes.data as SavedNote[] | null) ?? [];
  const bookmarkCount = savedCourses.length + savedItems.length + savedNotes.length;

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
          <span className="rounded-full border border-line bg-surface px-3 py-1 text-ink-muted">
            <strong className="font-medium text-ink">{bookmarkCount}</strong> bookmarks
          </span>
        </div>
        <nav aria-label="My learning sections" className="flex flex-wrap gap-4 pt-2 text-sm">
          <a href="#in-progress" className="text-green hover:underline">In Progress</a>
          <a href="#completed" className="text-green hover:underline">Completed</a>
          <a href="#bookmarks" className="text-green hover:underline">Bookmarks</a>
        </nav>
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
          <section id="in-progress" className="space-y-4">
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

          <section id="completed" className="space-y-4">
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

          <section id="bookmarks" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-en-display text-2xl font-semibold text-ink">Bookmarks</h2>
              <span className="text-sm text-ink-muted">{bookmarkCount} saved</span>
            </div>
            {bookmarkCount === 0 ? (
              <EmptyState
                title="No bookmarks yet."
                description="Save a course, lesson, or public note to find it quickly here."
              />
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {savedCourses.map((course) => (
                  <article
                    key={`course-${course.id}`}
                    className="space-y-2 rounded-[var(--radius)] border border-line bg-surface p-4"
                  >
                    <p className="meta-label text-gold">Course</p>
                    <Link
                      href={`/courses/${course.slug}`}
                      className="font-medium text-ink hover:text-gold"
                    >
                      {course.title}
                    </Link>
                  </article>
                ))}
                {savedItems.map((item) => (
                  <article
                    key={`item-${item.id}`}
                    className="space-y-2 rounded-[var(--radius)] border border-line bg-surface p-4"
                  >
                    <p className="meta-label text-gold">Lesson {item.position}</p>
                    <Link
                      href={`/learn/${item.courses?.slug ?? ''}?item=${item.id}`}
                      className="font-medium text-ink hover:text-gold"
                    >
                      {item.title}
                    </Link>
                    <p className="text-xs text-ink-muted">{item.courses?.title}</p>
                  </article>
                ))}
                {savedNotes.map((note) => {
                  const href =
                    note.public_state === 'published'
                      ? `/notes/share/${note.share_token}`
                      : `/learn/${note.courses?.slug ?? ''}`;
                  return (
                    <article
                      key={`note-${note.id}`}
                      className="space-y-2 rounded-[var(--radius)] border border-line bg-surface p-4"
                    >
                      <p className="meta-label text-gold">Note</p>
                      <Link href={href} className="font-medium text-ink hover:text-gold">
                        {note.public_description || note.body_md.slice(0, 100)}
                      </Link>
                      <p className="text-xs text-ink-muted">{note.courses?.title}</p>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
