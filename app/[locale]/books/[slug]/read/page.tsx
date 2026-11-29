import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { BookReader } from '@/components/BookReader';
import { EmptyState } from '@/components/EmptyState';
import { BookIcon } from '@/components/Icons';
import { Link } from '@/lib/i18n/routing';
import { driveOpenUrl, drivePreviewUrl } from '@/lib/book-library';
import { cardGlow, cardSurface } from '@/lib/ui';
import { formatBookPdfLanguage, type Book, type BookPdf } from '@/lib/types/database';

export default async function BookReadPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ pdf?: string; lang?: string }>;
}) {
  const { slug } = await params;
  const { pdf: pdfIdParam, lang: langParam } = await searchParams;
  const supabase = await createClient();
  const { data: bookData } = await supabase.from('books').select('*').eq('slug', slug).single();
  const book = bookData as Book | null;
  if (!book) notFound();

  const { data: pdfRowsData, error: pdfRowsError } = await supabase
    .from('book_pdfs')
    .select('*')
    .eq('book_id', book.id)
    .order('position');

  const rawPdfs = pdfRowsError ? [] : ((pdfRowsData as BookPdf[] | null) ?? []);
  const editions = rawPdfs
    .map((row) => ({
      id: row.id,
      language: row.language,
      label: row.label,
      previewUrl: drivePreviewUrl(row.pdf_url),
      openUrl: driveOpenUrl(row.pdf_url),
    }))
    .filter(
      (item): item is typeof item & { previewUrl: string; openUrl: string } =>
        Boolean(item.previewUrl && item.openUrl),
    );

  if (editions.length === 0) {
    const previewUrl = drivePreviewUrl(book.pdf_url);
    const openUrl = driveOpenUrl(book.pdf_url);
    if (previewUrl && openUrl) {
      editions.push({
        id: 'default',
        language: book.original_language || 'ar',
        label: null,
        previewUrl,
        openUrl,
      });
    }
  }

  const active =
    (pdfIdParam ? editions.find((item) => item.id === pdfIdParam) : undefined) ??
    (langParam
      ? editions.find((item) => item.language.toLowerCase() === langParam.toLowerCase())
      : undefined) ??
    editions[0] ??
    null;

  const back = (
    <Link href={`/books/${book.slug}`} className="text-sm font-medium text-green hover:underline">
      ← Back to kitab
    </Link>
  );

  if (!active) {
    return (
      <div className="max-w-3xl space-y-6">
        {back}
        <EmptyState
          title="No PDF linked for this kitab."
          description="Curators can add a public Google Drive link from the admin book editor."
        />
      </div>
    );
  }

  return (
    <div className="max-w-6xl space-y-6">
      <div className={`${cardSurface} ${cardGlow} flex flex-wrap items-center justify-between gap-4 p-4`}>
        <div className="flex items-center gap-3">
          <BookIcon className="h-6 w-6 text-gold" />
          <div className="space-y-0.5">
            <p className="meta-label text-gold">Kitab reader</p>
            <h1 dir="auto" className="font-en-display text-xl font-semibold text-ink">
              {book.title_en}
            </h1>
          </div>
        </div>
        {back}
      </div>

      {editions.length > 1 && (
        <nav
          aria-label="PDF language editions"
          className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0"
        >
          {editions.map((edition) => {
            const selected = edition.id === active.id;
            const langLabel = formatBookPdfLanguage(edition.language);
            return (
              <Link
                key={edition.id}
                href={`/books/${book.slug}/read?pdf=${edition.id}`}
                aria-current={selected ? 'page' : undefined}
                className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  selected
                    ? 'border-green bg-green text-surface'
                    : 'border-line bg-surface text-ink-muted hover:border-gold/60 hover:text-ink'
                }`}
              >
                {langLabel}
                {edition.label ? ` · ${edition.label}` : ''}
              </Link>
            );
          })}
        </nav>
      )}

      <BookReader title={book.title_en} previewUrl={active.previewUrl} openUrl={active.openUrl} />
    </div>
  );
}
