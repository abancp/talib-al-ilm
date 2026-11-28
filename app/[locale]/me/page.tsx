import { requireUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { getLearningCourses } from '@/lib/learning';
import { getActivitySummary } from '@/lib/activity-data';
import { dayDifference } from '@/lib/activity';
import { LearningCourseCard } from '@/components/LearningCourseCard';
import { ContinueLearningCard } from '@/components/ContinueLearningCard';
import { CourseTargetDate } from '@/components/CourseTargetDate';
import { ProgressRing } from '@/components/ProgressRing';
import { EmptyState } from '@/components/EmptyState';
import { ArrowIcon } from '@/components/Icons';
import { cardGlow, cardSurface, primaryButton, secondaryButton } from '@/lib/ui';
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

  const [entries, summary] = await Promise.all([
    getLearningCourses(supabase, currentUser.userId),
    getActivitySummary(supabase, currentUser.userId, currentUser.profile ?? null),
  ]);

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
  const continueEntry = inProgress.find((entry) => entry.enrollment.last_item_id) ?? inProgress[0] ?? null;

  let nextItemId: string | null = null;
  let nextItemTitle: string | null = null;
  if (continueEntry) {
    const { data: itemRowsData } = await supabase
      .from('course_items')
      .select('id, title, position')
      .eq('course_id', continueEntry.course.id)
      .order('position', { ascending: true });
    const itemRows = (itemRowsData as { id: string; title: string; position: number }[] | null) ?? [];
    const done = new Set(continueEntry.enrollment.completed_item_ids ?? []);
    const firstUndone = itemRows.find((item) => !done.has(item.id)) ?? null;
    nextItemId = firstUndone?.id ?? continueEntry.enrollment.last_item_id ?? null;
    nextItemTitle = firstUndone?.title ?? continueEntry.lastItemTitle ?? null;
  }

  const nextSuggested = inProgress.find((entry) => entry.course.id !== continueEntry?.course.id) ?? null;
  const idleEntry =
    inProgress.find(
      (entry) => dayDifference(entry.enrollment.updated_at.slice(0, 10), summary.today) > 7,
    ) ?? null;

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
          <span className="rounded-full border border-line bg-surface px-3 py-1 text-ink-muted">
            <strong className="font-medium text-ink">{summary.streak.current}</strong> day streak
          </span>
        </div>
        <nav aria-label="My learning sections" className="flex flex-wrap gap-2 pt-2">
          <a href="#in-progress" className={secondaryButton}>In Progress</a>
          <a href="#completed" className={secondaryButton}>Completed</a>
          <a href="#bookmarks" className={secondaryButton}>Bookmarks</a>
          <Link href="/me/profile" className={secondaryButton}>Profile</Link>
          <Link href="/me/settings" className={secondaryButton}>Settings</Link>
          <Link href="/me/notes/export" className={secondaryButton}>Export notes</Link>
        </nav>
      </section>

      {idleEntry && (
        <div className={`${cardSurface} p-4 text-sm text-ink-muted`}>
          It has been a week since <span className="font-medium text-ink">{idleEntry.course.title}</span>.
          A short lesson today would be a gentle way back.
        </div>
      )}

      {continueEntry && (
        <ContinueLearningCard
          entry={continueEntry}
          today={summary.today}
          nextItemId={nextItemId}
          nextItemTitle={nextItemTitle}
        />
      )}

      <section className="grid gap-5 lg:grid-cols-[auto_minmax(0,1fr)]">
        <div className={`${cardSurface} ${cardGlow} flex items-center gap-4 p-5`}>
          <ProgressRing value={summary.weekly.pct} label="Weekly goal progress" size={84} />
          <div className="space-y-1">
            <p className="meta-label text-gold">This week</p>
            <p className="text-sm text-ink">
              {summary.weekly.target
                ? `${summary.weekly.current} of ${summary.weekly.target} ${currentUser.profile?.weekly_goal_type ?? 'lessons'}`
                : 'No weekly goal set'}
            </p>
            <p className="text-xs text-ink-muted">
              {(summary.totals.seconds / 3600).toFixed(1)} hours · {summary.totals.lessons} lessons ·{' '}
              {summary.streak.current}-day streak
            </p>
          </div>
        </div>
        <div className={`${cardSurface} ${cardGlow} p-5`}>
          <p className="meta-label text-gold">Suggested next step</p>
          <p className="mt-1 text-sm text-ink">
            {nextSuggested
              ? `Return to ${nextSuggested.course.title} for a short session.`
              : 'Keep your streak alive with one lesson or one note today.'}
          </p>
          {nextSuggested && (
            <Link
              href={`/learn/${nextSuggested.course.slug}`}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-green hover:text-gold"
            >
              Open {nextSuggested.course.title}
              <ArrowIcon className="h-3.5 w-3.5" />
            </Link>
          )}
          {continueEntry && (
            <div className="mt-3 border-t border-line pt-3">
              <CourseTargetDate
                courseId={continueEntry.course.id}
                initialDate={continueEntry.enrollment.target_date}
              />
            </div>
          )}
        </div>
      </section>

      {entries.length === 0 ? (
        <EmptyState
          title="You have not started a course yet."
          description="Browse the catalog, open a course, and your progress will appear here automatically."
          action={
            <Link href="/courses" className={primaryButton}>
              Browse Courses
              <ArrowIcon className="h-4 w-4" />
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
                  <LearningCourseCard key={entry.course.id} entry={entry} today={summary.today} />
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
                  <LearningCourseCard key={entry.course.id} entry={entry} today={summary.today} />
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
                    className={`${cardSurface} space-y-2 p-4`}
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
                    className={`${cardSurface} space-y-2 p-4`}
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
                      className={`${cardSurface} space-y-2 p-4`}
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
