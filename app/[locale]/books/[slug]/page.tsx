import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { enrichCourses } from '@/lib/catalog';
import { CourseCard } from '@/components/CourseCard';
import { EmptyState } from '@/components/EmptyState';
import { Link } from '@/lib/i18n/routing';
import {
  FORMAT_LABELS,
  type Book,
  type Course,
  type CourseFormat,
  type Subject,
} from '@/lib/types/database';

const FORMAT_ORDER = Object.keys(FORMAT_LABELS) as CourseFormat[];

export default async function BookDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: bookData } = await supabase.from('books').select('*').eq('slug', slug).single();
  const book = bookData as Book | null;
  if (!book) notFound();

  const [subjectRes, coursesRes] = await Promise.all([
    book.subject_id
      ? supabase.from('subjects').select('id, name_en').eq('id', book.subject_id).single()
      : Promise.resolve({ data: null }),
    supabase
      .from('courses')
      .select('*')
      .eq('book_id', book.id)
      .eq('status', 'published')
      .order('level'),
  ]);

  const subject = subjectRes.data as Pick<Subject, 'id' | 'name_en'> | null;
  const courses = (coursesRes.data as Course[] | null) ?? [];
  const enriched = await enrichCourses(supabase, courses);

  const groups = FORMAT_ORDER.map((format) => ({
    format,
    courses: enriched.filter((course) => course.format === format),
  })).filter((group) => group.courses.length > 0);

  return (
    <div className="space-y-10">
      <div className="space-y-4 rounded-[var(--radius)] border border-line bg-surface p-6 sm:p-8">
        <Link href="/books" className="text-sm text-ink-muted hover:text-ink">
          ← All books
        </Link>

        <div className="space-y-2">
          <p className="meta-label text-gold">{subject?.name_en ?? 'Kitab'}</p>
          <h1 dir="auto" className="font-en-display text-3xl font-semibold text-ink sm:text-4xl">
            {book.title_en}
          </h1>
          {book.title_ar && (
            <p dir="rtl" lang="ar" className="font-ar-display text-2xl text-ink-muted">
              {book.title_ar}
            </p>
          )}
          {book.title_ml && (
            <p dir="ltr" lang="ml" className="font-ml-display text-xl text-ink-muted">
              {book.title_ml}
            </p>
          )}
        </div>

        {book.description && (
          <p dir="auto" className="max-w-3xl whitespace-pre-line text-base text-ink-muted">
            {book.description}
          </p>
        )}

        <div className="flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-4 text-sm text-ink-muted">
          {book.author && (
            <span dir="auto">
              Author: <strong className="font-medium text-ink">{book.author}</strong>
            </span>
          )}
          <span>Original language: {book.original_language}</span>
          <span>
            {courses.length} published course{courses.length === 1 ? '' : 's'}
          </span>
        </div>
      </div>

      {groups.length === 0 ? (
        <EmptyState
          title="No published explanations yet."
          description="Courses about this kitab will appear here once they are published."
        />
      ) : (
        groups.map((group) => (
          <section key={group.format} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-en-display text-2xl font-semibold text-ink">
                {FORMAT_LABELS[group.format]}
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
    </div>
  );
}
