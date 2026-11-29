import { createClient } from '@/lib/supabase/server';
import { Link } from '@/lib/i18n/routing';
import { BookCover } from '@/components/BookCover';
import { EmptyState } from '@/components/EmptyState';
import { ArrowIcon, PdfIcon } from '@/components/Icons';
import { cardSurface } from '@/lib/ui';
import { drivePreviewUrl } from '@/lib/book-library';
import type { Book, BookAuthorRole, Scholar, Subject } from '@/lib/types/database';

interface AuthorLinkRow {
  book_id: string;
  scholar_id: string;
  role: BookAuthorRole;
}

export default async function BooksPage({
  searchParams,
}: {
  searchParams: Promise<{ subject?: string }>;
}) {
  const { subject: subjectFilter } = await searchParams;
  const supabase = await createClient();

  const [booksRes, subjectsRes, coursesRes, authorsRes, scholarsRes, pdfsRes] = await Promise.all([
    supabase.from('books').select('*').order('title_en'),
    supabase.from('subjects').select('id, name_en').order('name_en'),
    supabase.from('courses').select('id, book_id').eq('status', 'published'),
    supabase.from('book_authors').select('book_id, scholar_id, role'),
    supabase.from('scholars').select('id, name_en'),
    supabase.from('book_pdfs').select('book_id, language'),
  ]);

  const pdfCountMap = new Map<string, number>();
  for (const row of (pdfsRes.error ? [] : (pdfsRes.data as { book_id: string }[] | null)) ?? []) {
    pdfCountMap.set(row.book_id, (pdfCountMap.get(row.book_id) ?? 0) + 1);
  }

  const books = (booksRes.data as Book[] | null) ?? [];
  const subjects = (subjectsRes.data as Pick<Subject, 'id' | 'name_en'>[] | null) ?? [];
  const scholars = (scholarsRes.data as Pick<Scholar, 'id' | 'name_en'>[] | null) ?? [];
  const scholarMap = new Map(scholars.map((scholar) => [scholar.id, scholar.name_en]));
  const authorMap = new Map<string, string[]>();
  for (const link of (authorsRes.data as AuthorLinkRow[] | null) ?? []) {
    const name = scholarMap.get(link.scholar_id);
    if (!name) continue;
    const names = authorMap.get(link.book_id) ?? [];
    names.push(name);
    authorMap.set(link.book_id, names);
  }

  const courseCounts = new Map<string, number>();
  for (const course of (coursesRes.data as Pick<{ id: string; book_id: string | null }, 'id' | 'book_id'>[] | null) ?? []) {
    if (!course.book_id) continue;
    courseCounts.set(course.book_id, (courseCounts.get(course.book_id) ?? 0) + 1);
  }

  const filteredBooks = subjectFilter
    ? books.filter((book) => book.subject_id === subjectFilter)
    : books;
  const subjectName = subjects.find((subject) => subject.id === subjectFilter)?.name_en ?? null;

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <p className="meta-label text-gold">Library</p>
        <h1 className="font-en-display text-3xl font-semibold text-ink sm:text-4xl">Books</h1>
        <p className="max-w-2xl text-sm text-ink-muted">
          Browse kitabs, open their PDFs, and find every course that explains them.
        </p>
      </div>

      {subjects.length > 0 && (
        <nav
          aria-label="Filter by subject"
          className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0"
        >
          <Link
            href="/books"
            className={`shrink-0 rounded-full border px-3 py-1.5 text-xs ${
              subjectFilter ? 'border-line text-ink-muted hover:text-ink' : 'border-gold bg-gold/15 text-gold'
            }`}
          >
            All subjects
          </Link>
          {subjects.map((subject) => (
            <Link
              key={subject.id}
              href={`/books?subject=${subject.id}`}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-xs ${
                subjectFilter === subject.id
                  ? 'border-gold bg-gold/15 text-gold'
                  : 'border-line text-ink-muted hover:text-ink'
              }`}
            >
              {subject.name_en}
            </Link>
          ))}
        </nav>
      )}

      {filteredBooks.length === 0 ? (
        <EmptyState
          title={subjectName ? `No books in ${subjectName}.` : 'No books listed yet.'}
          description="Curators can add kitabs with PDF links, covers, authors, and sharhs from the admin library manager."
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredBooks.map((book) => {
            const count = courseCounts.get(book.id) ?? 0;
            const subjectLabel = subjects.find((subject) => subject.id === book.subject_id)?.name_en;
            const names = authorMap.get(book.id) ?? [];
            const preview = drivePreviewUrl(book.pdf_url);
            const pdfCount = pdfCountMap.get(book.id) ?? (preview ? 1 : 0);

            return (
              <article key={book.id} className={`${cardSurface} flex flex-col gap-4 p-4`}>
                <div className="flex gap-4">
                  <div className="w-24 shrink-0">
                    <BookCover src={book.thumbnail_url} title={book.title_en} />
                  </div>
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="meta-label text-gold">{subjectLabel ?? 'Kitab'}</span>
                      {pdfCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-green/40 px-2 py-0.5 text-[10px] text-green">
                          <PdfIcon className="h-3 w-3" />
                          {pdfCount > 1 ? `${pdfCount} PDFs` : 'PDF'}
                        </span>
                      )}
                    </div>
                    <h2 dir="auto" className="font-en-display text-lg font-semibold text-ink">
                      {book.title_en}
                    </h2>
                    {book.title_ar && (
                      <p dir="rtl" lang="ar" className="font-ar-display text-base text-ink-muted">
                        {book.title_ar}
                      </p>
                    )}
                    {book.title_ml && (
                      <p dir="ltr" lang="ml" className="font-ml-display text-sm text-ink-muted">
                        {book.title_ml}
                      </p>
                    )}
                  </div>
                </div>

                {(names.length > 0 || book.author) && (
                  <p dir="auto" className="text-xs text-ink-muted">
                    {names.length > 0 ? names.join(' · ') : book.author}
                  </p>
                )}
                {book.description && (
                  <p dir="auto" className="line-clamp-2 text-sm text-ink-muted">
                    {book.description}
                  </p>
                )}

                <div className="mt-auto flex items-center justify-between border-t border-line pt-3 text-sm">
                  <Link
                    href={`/books/${book.slug}`}
                    className="inline-flex items-center gap-1.5 font-medium text-green hover:underline"
                  >
                    View kitab
                    <ArrowIcon className="h-3.5 w-3.5" />
                  </Link>
                  <span className="text-xs text-ink-muted">
                    {count} course{count === 1 ? '' : 's'}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
