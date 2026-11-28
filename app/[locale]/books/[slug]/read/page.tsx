import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { BookReader } from '@/components/BookReader';
import { EmptyState } from '@/components/EmptyState';
import { BookIcon } from '@/components/Icons';
import { Link } from '@/lib/i18n/routing';
import { driveOpenUrl, drivePreviewUrl } from '@/lib/book-library';
import { cardGlow, cardSurface } from '@/lib/ui';
import type { Book } from '@/lib/types/database';

export default async function BookReadPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: bookData } = await supabase.from('books').select('*').eq('slug', slug).single();
  const book = bookData as Book | null;
  if (!book) notFound();

  const previewUrl = drivePreviewUrl(book.pdf_url);
  const openUrl = driveOpenUrl(book.pdf_url);
  const back = (
    <Link href={`/books/${book.slug}`} className="text-sm font-medium text-green hover:underline">
      ← Back to kitab
    </Link>
  );

  if (!previewUrl || !openUrl) {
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

      <BookReader title={book.title_en} previewUrl={previewUrl} openUrl={openUrl} />
    </div>
  );
}
