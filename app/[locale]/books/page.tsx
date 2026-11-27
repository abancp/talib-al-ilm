import { createClient } from '@/lib/supabase/server';
import { Link } from '@/lib/i18n/routing';
import { EmptyState } from '@/components/EmptyState';
import type { Book, Subject } from '@/lib/types/database';

export default async function BooksPage() {
  const supabase = await createClient();

  const [booksRes, subjectsRes, coursesRes] = await Promise.all([
    supabase.from('books').select('*').order('title_en'),
    supabase.from('subjects').select('id, name_en'),
    supabase.from('courses').select('id, book_id').eq('status', 'published'),
  ]);

  const books = (booksRes.data as Book[] | null) ?? [];
  const subjectMap = new Map(
    ((subjectsRes.data as Pick<Subject, 'id' | 'name_en'>[] | null) ?? []).map((subject) => [
      subject.id,
      subject.name_en,
    ]),
  );
  const courseCounts = new Map<string, number>();
  for (const course of (coursesRes.data as Pick<{ id: string; book_id: string | null }, 'id' | 'book_id'>[] | null) ?? []) {
    if (!course.book_id) continue;
    courseCounts.set(course.book_id, (courseCounts.get(course.book_id) ?? 0) + 1);
  }

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <p className="meta-label text-gold">Library</p>
        <h1 className="font-en-display text-3xl font-semibold text-ink sm:text-4xl">Books</h1>
        <p className="max-w-2xl text-sm text-ink-muted">
          Kitabs and classical texts explained across courses, languages, and levels.
        </p>
      </div>

      {books.length === 0 ? (
        <EmptyState
          title="No books listed yet."
          description="Curators can add kitabs from the admin taxonomy manager."
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {books.map((book) => {
            const count = courseCounts.get(book.id) ?? 0;
            const subjectName = book.subject_id ? subjectMap.get(book.subject_id) : null;
            return (
              <article
                key={book.id}
                className="flex flex-col gap-3 rounded-[var(--radius)] border border-line bg-surface p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <span className="meta-label text-gold">{subjectName ?? 'Kitab'}</span>
                  <span className="rounded-full border border-line px-2 py-0.5 text-xs text-ink-muted">
                    {count} course{count === 1 ? '' : 's'}
                  </span>
                </div>

                <h2 dir="auto" className="font-en-display text-xl font-semibold text-ink">
                  {book.title_en}
                </h2>
                {book.title_ar && (
                  <p dir="rtl" lang="ar" className="font-ar-display text-lg text-ink-muted">
                    {book.title_ar}
                  </p>
                )}
                {book.title_ml && (
                  <p dir="ltr" lang="ml" className="font-ml-display text-base text-ink-muted">
                    {book.title_ml}
                  </p>
                )}

                {book.author && (
                  <p dir="auto" className="text-sm text-ink-muted">
                    Author: <span className="text-ink">{book.author}</span>
                  </p>
                )}
                {book.description && (
                  <p dir="auto" className="line-clamp-3 text-sm text-ink-muted">
                    {book.description}
                  </p>
                )}

                <div className="mt-auto flex items-center justify-between border-t border-line pt-3 text-sm">
                  <Link
                    href={`/books/${book.slug}`}
                    className="font-medium text-green hover:underline"
                  >
                    View kitab →
                  </Link>
                  <span className="text-xs text-ink-muted">{book.original_language}</span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
