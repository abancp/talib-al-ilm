import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { enrichCourses } from '@/lib/catalog';
import { CourseCard } from '@/components/CourseCard';
import { EmptyState } from '@/components/EmptyState';
import { Link } from '@/lib/i18n/routing';
import {
  SCHOLAR_ROLE_LABELS,
  type Book,
  type Course,
  type CourseScholar,
  type Scholar,
  type ScholarRole,
} from '@/lib/types/database';

const ROLE_ORDER: ScholarRole[] = ['class_by', 'explanation_by', 'author', 'translator'];

export default async function ScholarDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: scholarData } = await supabase
    .from('scholars')
    .select('*')
    .eq('slug', slug)
    .single();

  const scholar = scholarData as Scholar | null;
  if (!scholar) notFound();

  const { data: linkData } = await supabase
    .from('course_scholars')
    .select('course_id, scholar_id, role, position')
    .eq('scholar_id', scholar.id)
    .order('position');

  const links = (linkData as CourseScholar[] | null) ?? [];
  const courseIds = [...new Set(links.map((link) => link.course_id))];

  const { data: courseData } =
    courseIds.length > 0
      ? await supabase.from('courses').select('*').in('id', courseIds).eq('status', 'published')
      : { data: [] as Course[] };

  const courses = (courseData as Course[] | null) ?? [];
  const enriched = await enrichCourses(supabase, courses);
  const courseMap = new Map(courses.map((course) => [course.id, course]));

  const rolesByCourse = new Map<string, ScholarRole[]>();
  for (const link of links) {
    if (!courseMap.has(link.course_id)) continue;
    const roles = rolesByCourse.get(link.course_id) ?? [];
    roles.push(link.role);
    rolesByCourse.set(link.course_id, roles);
  }

  const groups = ROLE_ORDER.map((role) => ({
    role,
    courses: enriched.filter((course) => rolesByCourse.get(course.id)?.includes(role)),
  })).filter((group) => group.courses.length > 0);

  const bookIds = [
    ...new Set(
      courses
        .map((course) => course.book_id)
        .filter((id): id is string => Boolean(id)),
    ),
  ];

  const { data: bookData } =
    bookIds.length > 0
      ? await supabase.from('books').select('*').in('id', bookIds).order('title_en')
      : { data: [] as Book[] };

  const books = (bookData as Book[] | null) ?? [];
  const bookCourseCounts = new Map<string, number>();
  for (const course of courses) {
    if (!course.book_id) continue;
    bookCourseCounts.set(course.book_id, (bookCourseCounts.get(course.book_id) ?? 0) + 1);
  }

  return (
    <div className="space-y-10">
      <div className="space-y-4 rounded-[var(--radius)] border border-line bg-surface p-6 sm:p-8">
        <Link href="/scholars" className="text-sm text-ink-muted hover:text-ink">
          ← All scholars
        </Link>

        <div className="space-y-2">
          <p className="meta-label text-gold">Scholar</p>
          <h1 dir="auto" className="font-en-display text-3xl font-semibold text-ink sm:text-4xl">
            {scholar.name_en}
          </h1>
          {scholar.name_ar && (
            <p dir="rtl" lang="ar" className="font-ar-display text-2xl text-ink-muted">
              {scholar.name_ar}
            </p>
          )}
          {scholar.name_ml && (
            <p dir="ltr" lang="ml" className="font-ml-display text-xl text-ink-muted">
              {scholar.name_ml}
            </p>
          )}
        </div>

        {scholar.bio && (
          <p dir="auto" className="max-w-3xl whitespace-pre-line text-base text-ink-muted">
            {scholar.bio}
          </p>
        )}

        {scholar.notes && (
          <div className="rounded-lg border border-line bg-bg p-4">
            <p className="meta-label text-gold">Curator notes</p>
            <p dir="auto" className="mt-1 whitespace-pre-line text-sm text-ink-muted">
              {scholar.notes}
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-4 border-t border-line pt-4 text-sm">
          <span className="text-ink-muted">
            {courses.length} published course{courses.length === 1 ? '' : 's'}
          </span>
          {scholar.channel_url && (
            <a
              href={scholar.channel_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-green hover:underline"
            >
              YouTube channel ↗
            </a>
          )}
        </div>
      </div>

      {groups.length === 0 ? (
        <EmptyState
          title="No published courses yet."
          description="Courses attributed to this scholar will appear here once they are published."
        />
      ) : (
        groups.map((group) => (
          <section key={group.role} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-en-display text-2xl font-semibold text-ink">
                {SCHOLAR_ROLE_LABELS[group.role]}
              </h2>
              <span className="text-sm text-ink-muted">{group.courses.length} course(s)</span>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {group.courses.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          </section>
        ))
      )}

      {books.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-en-display text-2xl font-semibold text-ink">Related Kitabs</h2>
            <Link href="/books" className="text-sm text-green hover:underline">
              All books →
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {books.map((book) => (
              <Link
                key={book.id}
                href={`/books/${book.slug}`}
                className="rounded-[var(--radius)] border border-line bg-surface p-5 transition-colors hover:border-gold"
              >
                <p dir="auto" className="font-en-display text-lg font-semibold text-ink">
                  {book.title_en}
                </p>
                {book.title_ar && (
                  <p dir="rtl" lang="ar" className="font-ar-display mt-1 text-base text-ink-muted">
                    {book.title_ar}
                  </p>
                )}
                {book.author && (
                  <p dir="auto" className="mt-2 text-xs text-ink-muted">
                    Author: {book.author}
                  </p>
                )}
                <p className="mt-3 text-xs text-ink-muted">
                  {bookCourseCounts.get(book.id) ?? 0} course(s)
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
