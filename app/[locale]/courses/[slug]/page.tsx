import { notFound } from 'next/navigation';
import { CourseThumbnail } from '@/components/CourseThumbnail';
import { BookmarkButton } from '@/components/BookmarkButton';
import { PublicNotesPanel } from '@/components/PublicNotesPanel';
import { PublicNoteCollectionsPanel } from '@/components/PublicNoteCollectionsPanel';
import { ProgressRing } from '@/components/ProgressRing';
import { CourseTargetDate } from '@/components/CourseTargetDate';
import { DropCourseButton } from '@/components/DropCourseButton';
import { MilestoneToasts } from '@/components/MilestoneToasts';
import { ArrowIcon } from '@/components/Icons';
import { primaryButton } from '@/lib/ui';
import { createClient } from '@/lib/supabase/server';
import { getCurrentUser } from '@/lib/auth';
import { getTrackEntries } from '@/lib/learning';
import { paceMessage, todayInTimezone } from '@/lib/activity';
import { courseProgressPct } from '@/lib/progress';
import { Link } from '@/lib/i18n/routing';
import {
  FORMAT_LABELS,
  formatDuration,
  LANGUAGE_LABELS,
  LEVEL_LABELS,
  SCHOLAR_ROLE_LABELS,
  type Book,
  type Course,
  type CourseItem,
  type CourseScholar,
  type Enrollment,
  type PublicNote,
  type PublicNoteCollection,
  type Scholar,
  type Subject,
} from '@/lib/types/database';

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: courseData } = await supabase
    .from('courses')
    .select('*')
    .eq('slug', slug)
    .single();

  const course = courseData as Course | null;
  if (!course) notFound();

  const [itemsRes, subjectRes, scholarRes, bookRes, courseScholarsRes, publicNotesRes, publicCollectionsRes, currentUser] =
    await Promise.all([
      supabase.from('course_items').select('*').eq('course_id', course.id).order('position'),
      supabase.from('subjects').select('*').eq('id', course.subject_id).single(),
      course.scholar_id
        ? supabase.from('scholars').select('*').eq('id', course.scholar_id).single()
        : Promise.resolve({ data: null }),
      course.book_id
        ? supabase.from('books').select('*').eq('id', course.book_id).single()
        : Promise.resolve({ data: null }),
      supabase
        .from('course_scholars')
        .select('course_id, scholar_id, role, position, scholars(name_en)')
        .eq('course_id', course.id)
        .order('position'),
      supabase
        .from('public_notes')
        .select('*')
        .eq('course_id', course.id)
        .order('created_at', { ascending: false })
        .limit(50),
      supabase
        .from('public_note_collections')
        .select('*')
        .eq('course_id', course.id)
        .order('created_at', { ascending: false })
        .limit(20),
      getCurrentUser(),
    ]);

  const items = (itemsRes.data as CourseItem[] | null) ?? [];
  const subject = subjectRes.data as Subject | null;
  const scholar = scholarRes.data as Scholar | null;
  const book = bookRes.data as Book | null;
  const publicNotes = (publicNotesRes.data as PublicNote[] | null) ?? [];
  const publicCollections = (publicCollectionsRes.data as PublicNoteCollection[] | null) ?? [];

  type CourseScholarJoin = CourseScholar & { scholars: { name_en: string } | null };
  const joinedScholars = ((courseScholarsRes.data as CourseScholarJoin[] | null) ?? [])
    .filter((cs) => cs.scholars?.name_en)
    .map((cs) => ({ role: cs.role, name: cs.scholars!.name_en }));

  const attributions =
    joinedScholars.length > 0
      ? joinedScholars
      : scholar
        ? [{ role: 'class_by' as const, name: scholar.name_en }]
        : [];

  let enrollment: Enrollment | null = null;
  let watchPositions: { item_id: string; max_position_sec: number }[] = [];
  let savedCourse = false;
  let savedNoteIds: string[] = [];
  if (currentUser) {
    const [enrRes, progressRes, bookmarksRes] = await Promise.all([
      supabase
        .from('enrollments')
        .select('*')
        .eq('user_id', currentUser.userId)
        .eq('course_id', course.id)
        .maybeSingle(),
      supabase
        .from('item_progress')
        .select('item_id, max_position_sec')
        .eq('user_id', currentUser.userId)
        .eq('course_id', course.id),
      supabase
        .from('bookmarks')
        .select('target_type, target_id')
        .eq('user_id', currentUser.userId),
    ]);
    enrollment = enrRes.data as Enrollment | null;
    watchPositions = (progressRes.data as { item_id: string; max_position_sec: number }[] | null) ?? [];
    const bookmarkRows =
      (bookmarksRes.data as { target_type: string; target_id: string }[] | null) ?? [];
    savedCourse = bookmarkRows.some(
      (row) => row.target_type === 'course' && row.target_id === course.id,
    );
    savedNoteIds = bookmarkRows
      .filter((row) => row.target_type === 'note')
      .map((row) => row.target_id);
  }

  const completedSet = new Set(enrollment?.completed_item_ids ?? []);
  const progressPct = courseProgressPct(
    items,
    watchPositions,
    enrollment?.completed_item_ids ?? [],
    course.item_count,
  );
  const today = todayInTimezone(currentUser?.profile?.timezone ?? 'UTC');
  const remainingLessons = Math.max(0, course.item_count - completedSet.size);

  let nextCourseSlug: string | null = null;
  let trackLevelDone = false;
  let courseNotesCount = 0;
  if (currentUser && enrollment) {
    const [trackLinksRes, notesCountRes] = await Promise.all([
      supabase.from('track_courses').select('track_id').eq('course_id', course.id).limit(1),
      supabase
        .from('notes')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', currentUser.userId)
        .eq('course_id', course.id),
    ]);
    courseNotesCount = notesCountRes.count ?? 0;

    const trackId = (trackLinksRes.data as { track_id: string }[] | null)?.[0]?.track_id;
    if (trackId) {
      const entries = await getTrackEntries(supabase, trackId, currentUser.userId);
      const index = entries.findIndex((entry) => entry.course.id === course.id);
      const currentLevel = index >= 0 ? entries[index].trackCourse.level : null;
      nextCourseSlug =
        entries.slice(index + 1).find((entry) => !entry.completed)?.course.slug ?? null;
      trackLevelDone =
        currentLevel !== null &&
        entries
          .filter((entry) => entry.trackCourse.level === currentLevel)
          .every((entry) => entry.completed);
    }
  }

  const titleFontClass =
    course.language === 'ar'
      ? 'font-ar-display'
      : course.language === 'ml'
        ? 'font-ml-display'
        : 'font-en-display';

  return (
    <div className="space-y-8">
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-5 rounded-[var(--radius)] border border-line bg-surface p-6 sm:p-8">
          <CourseThumbnail
            src={course.cover_url}
            videoId={items[0]?.youtube_video_id}
            title={course.title}
            className="max-w-3xl"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="meta-label text-gold">
              {subject?.name_en ?? 'Subject'} · {LEVEL_LABELS[course.level]} ·{' '}
              {FORMAT_LABELS[course.format]}
            </span>
            <span className="rounded-full border border-line px-2.5 py-0.5 text-xs text-ink-muted">
              {LANGUAGE_LABELS[course.language]}
            </span>
          </div>

          <h1
            dir="auto"
            lang={course.language}
            className={`${titleFontClass} text-3xl font-semibold text-ink sm:text-4xl`}
          >
            {course.title}
          </h1>

          {course.description && (
            <p dir="auto" lang={course.language} className="max-w-3xl text-base text-ink-muted">
              {course.description}
            </p>
          )}

          <div className="flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-4 text-sm text-ink-muted">
            {attributions.map((attr, idx) => (
              <span key={`${attr.role}-${idx}`} dir="auto">
                {SCHOLAR_ROLE_LABELS[attr.role]}:{' '}
                <strong className="font-medium text-ink">{attr.name}</strong>
              </span>
            ))}
            {book && (
              <span dir="auto">
                Kitab: <strong className="font-medium text-ink">{book.title_en}</strong>
                {book.author ? ` (${book.author})` : ''}
              </span>
            )}
            <span>{course.item_count} lessons</span>
            <span>{formatDuration(course.total_duration_sec)} total</span>
            {!course.youtube_playlist_id.startsWith('custom-') && (
              <a
                href={`https://www.youtube.com/playlist?list=${course.youtube_playlist_id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-green hover:underline"
              >
                Original YouTube playlist ↗
              </a>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <ProgressRing value={progressPct} label={`${course.title} progress`} size={64} />
            <Link href={`/learn/${course.slug}`} className={primaryButton}>
              {enrollment ? `Continue Learning (${progressPct}%)` : 'Start Learning'}
              <ArrowIcon className="h-4 w-4" />
            </Link>
            {enrollment && (
              <span className="text-xs text-ink-muted">
                {completedSet.size} of {course.item_count} lessons completed
              </span>
            )}
            {currentUser && (
              <BookmarkButton
                targetType="course"
                targetId={course.id}
                initialSaved={savedCourse}
              />
            )}
            {currentUser && enrollment && !enrollment.completed_at && (
              <DropCourseButton courseId={course.id} progressPct={progressPct} />
            )}
            <Link href={`/report?course=${course.slug}`} className="text-xs text-ink-muted hover:text-ink">
              Report issue
            </Link>
            <Link href="/suggest" className="text-xs text-ink-muted hover:text-ink">
              Suggest a course
            </Link>
          </div>

          {currentUser && enrollment && (
            <div className="flex flex-wrap items-center gap-4 border-t border-line pt-4">
              <CourseTargetDate courseId={course.id} initialDate={enrollment.target_date} />
              <span className="text-xs text-ink-muted">
                {paceMessage(remainingLessons, enrollment.target_date, today)}
              </span>
            </div>
          )}

          {enrollment?.completed_at && (
            <div className="space-y-2 rounded-[var(--radius)] border border-line bg-bg p-4">
              <p className="meta-label text-gold">Course complete</p>
              <p className="text-sm text-ink">
                {course.item_count} lessons · {formatDuration(course.total_duration_sec)} watched ·{' '}
                {courseNotesCount} notes written
              </p>
              <p className="text-xs text-ink-muted">
                A calm summary of what you finished. Keep going only when you are ready.
              </p>
              {nextCourseSlug && (
                <Link href={`/courses/${nextCourseSlug}`} className="text-sm font-medium text-green hover:underline">
                  Next in track →
                </Link>
              )}
            </div>
          )}
        </div>

        <aside className="min-w-0 space-y-3 lg:sticky lg:top-6 lg:self-start">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-en-display text-xl font-semibold text-ink">Lessons</h2>
            <span className="text-xs text-ink-muted">{items.length} total</span>
          </div>

          <div className="divide-y divide-line rounded-[var(--radius)] border border-line bg-surface lg:max-h-[calc(100dvh-8rem)] lg:overflow-y-auto">
            {items.map((item) => {
              const done = completedSet.has(item.id);
              return (
                <Link
                  key={item.id}
                  href={`/learn/${course.slug}?item=${item.id}`}
                  className="flex items-center justify-between gap-3 px-4 py-3 text-sm transition-colors hover:bg-bg"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs ${
                        done
                          ? 'bg-green text-surface'
                          : 'border border-line text-ink-muted'
                      }`}
                    >
                      {done ? '✓' : item.position}
                    </span>
                    <span dir="auto" lang={course.language} className="min-w-0 truncate text-ink">
                      {item.title}
                    </span>
                  </div>
                  <span className="shrink-0 text-xs text-ink-muted">
                    {formatDuration(item.duration_sec)}
                  </span>
                </Link>
              );
            })}
          </div>

          {enrollment && (
            <p className="text-xs text-ink-muted">
              {completedSet.size} of {course.item_count} lessons completed
            </p>
          )}
        </aside>
      </div>

      <PublicNoteCollectionsPanel
        courseId={course.id}
        initialCollections={publicCollections}
      />

      <PublicNotesPanel
        courseId={course.id}
        initialNotes={publicNotes}
        savedNoteIds={savedNoteIds}
        canBookmark={Boolean(currentUser)}
      />

      <p className="text-xs text-ink-muted">
        Note: Talab al-Ilm provides educational organization only and does not issue religious
        rulings. Please refer personal or religious questions to qualified scholars.
      </p>

      <MilestoneToasts
        courseId={course.id}
        progressPct={progressPct}
        trackLevelDone={trackLevelDone}
      />
    </div>
  );
}
