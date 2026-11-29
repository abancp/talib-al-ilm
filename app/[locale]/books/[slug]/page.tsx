import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { BookCover } from '@/components/BookCover';
import { CourseCard } from '@/components/CourseCard';
import { EmptyState } from '@/components/EmptyState';
import { ArrowIcon, BookIcon, ExternalLinkIcon, PdfIcon } from '@/components/Icons';
import { Link } from '@/lib/i18n/routing';
import { getBookLibrary, type BookPerson } from '@/lib/book-library-data';
import { driveOpenUrl, drivePreviewUrl } from '@/lib/book-library';
import { cardGlow, cardSurface } from '@/lib/ui';
import {
  FORMAT_LABELS,
  formatBookPdfLanguage,
  type Book,
  type BookPdf,
  type CourseFormat,
} from '@/lib/types/database';

const FORMAT_ORDER = Object.keys(FORMAT_LABELS) as CourseFormat[];

function roleLabel(role: BookPerson['role']) {
  return role === 'translator' ? 'Translated by' : 'Author';
}

function RelationCard({ book }: { book: Book }) {
  return (
    <Link
      href={`/books/${book.slug}`}
      className={`${cardSurface} ${cardGlow} flex items-center gap-3 p-3 transition-colors hover:border-gold/60`}
    >
      <div className="w-16 shrink-0">
        <BookCover src={book.thumbnail_url} title={book.title_en} className="aspect-square" />
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <p dir="auto" className="truncate font-en-display text-sm font-semibold text-ink">
          {book.title_en}
        </p>
        {book.title_ar && (
          <p dir="rtl" lang="ar" className="truncate font-ar-display text-xs text-ink-muted">
            {book.title_ar}
          </p>
        )}
        {book.author && <p className="truncate text-xs text-ink-muted">{book.author}</p>}
      </div>
      <ArrowIcon className="h-4 w-4 shrink-0 text-green" />
    </Link>
  );
}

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

  const [library, pdfsRes] = await Promise.all([
    getBookLibrary(supabase, book),
    supabase.from('book_pdfs').select('*').eq('book_id', book.id).order('position'),
  ]);
  const rawPdfs = pdfsRes.error ? [] : ((pdfsRes.data as BookPdf[] | null) ?? []);
  const pdfEditions = rawPdfs
    .map((pdf) => ({
      id: pdf.id,
      language: pdf.language,
      label: pdf.label,
      preview: drivePreviewUrl(pdf.pdf_url),
      openUrl: driveOpenUrl(pdf.pdf_url),
    }))
    .filter((item): item is typeof item & { preview: string } => Boolean(item.preview));

  const fallbackPreview = drivePreviewUrl(book.pdf_url);
  const fallbackOpenUrl = driveOpenUrl(book.pdf_url);
  if (pdfEditions.length === 0 && fallbackPreview) {
    pdfEditions.push({
      id: 'default',
      language: book.original_language || 'ar',
      label: null,
      preview: fallbackPreview,
      openUrl: fallbackOpenUrl,
    });
  }

  const groups = FORMAT_ORDER.map((format) => ({
    format,
    courses: library.courses.filter((course) => course.format === format),
  })).filter((group) => group.courses.length > 0);

  return (
    <div className="space-y-10">
      <section className={`${cardSurface} ${cardGlow} space-y-6 p-6 sm:p-8`}>
        <Link href="/books" className="text-sm text-ink-muted hover:text-ink">
          ← All books
        </Link>

        <div className="grid gap-6 md:grid-cols-[minmax(0,180px)_minmax(0,1fr)]">
          <BookCover src={book.thumbnail_url} title={book.title_en} />

          <div className="space-y-4">
            <div className="space-y-2">
              <p className="meta-label text-gold">{library.subjectName ?? 'Kitab'}</p>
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

            {library.people.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {library.people.map((person) => (
                  <Link
                    key={`${person.scholar.id}-${person.role}`}
                    href={`/scholars/${person.scholar.slug}`}
                    className="rounded-full border border-line bg-bg px-3 py-1 text-xs text-ink-muted hover:border-gold/60 hover:text-ink"
                  >
                    <span className="text-gold">{roleLabel(person.role)}:</span>{' '}
                    <span dir="auto">{person.scholar.name_en}</span>
                  </Link>
                ))}
              </div>
            )}

            {book.description && (
              <p dir="auto" className="max-w-3xl whitespace-pre-line text-sm text-ink-muted">
                {book.description}
              </p>
            )}

            <div className="flex flex-wrap gap-6 border-t border-line pt-4 text-sm text-ink-muted">
              <span>Original language: {book.original_language}</span>
              <span>
                {library.courses.length} published course
                {library.courses.length === 1 ? '' : 's'}
              </span>
            </div>

            {pdfEditions.length > 0 && (
              <div className="space-y-2.5">
                {pdfEditions.length > 1 && (
                  <p className="text-xs font-medium text-ink-muted">
                    Available PDF editions ({pdfEditions.length})
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-3">
                  {pdfEditions.map((edition) => {
                    const langName = formatBookPdfLanguage(edition.language);
                    const href =
                      edition.id === 'default'
                        ? `/books/${book.slug}/read`
                        : `/books/${book.slug}/read?pdf=${edition.id}`;
                    return (
                      <div key={edition.id} className="flex flex-wrap items-center gap-2">
                        <Link
                          href={href}
                          className="inline-flex items-center gap-2 rounded-full bg-green px-4 py-2 text-sm font-medium text-surface hover:bg-green/90"
                        >
                          <BookIcon className="h-4 w-4" />
                          <span>
                            {pdfEditions.length > 1 ? `Read ${langName}` : 'Read kitab'}
                            {edition.label ? ` · ${edition.label}` : ''}
                          </span>
                        </Link>
                        {edition.openUrl && pdfEditions.length === 1 && (
                          <a
                            href={edition.openUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 text-sm text-green hover:underline"
                          >
                            <ExternalLinkIcon className="h-4 w-4" />
                            Open in Google Drive
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {library.explanations.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <PdfIcon className="h-5 w-5 text-gold" />
            <h2 className="font-en-display text-2xl font-semibold text-ink">Explanation books</h2>
          </div>
          <p className="text-sm text-ink-muted">Sharhs and commentaries linked to this kitab.</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {library.explanations.map((entry) => (
              <RelationCard key={entry.id} book={entry} />
            ))}
          </div>
        </section>
      )}

      {library.sources.length > 0 && (
        <section className="space-y-4">
          <div className="space-y-1">
            <h2 className="font-en-display text-2xl font-semibold text-ink">Explains these kitabs</h2>
            <p className="text-sm text-ink-muted">This book is linked as an explanation of these texts.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {library.sources.map((entry) => (
              <RelationCard key={entry.id} book={entry} />
            ))}
          </div>
        </section>
      )}

      {groups.length === 0 ? (
        <EmptyState
          title="No published explanations yet."
          description="Courses about this kitab will appear here once they are published."
        />
      ) : (
        groups.map((group) => (
          <section key={group.format} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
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
