import { requireCurator } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { AdminNav } from '@/components/admin/AdminNav';
import { BookManager } from '@/components/admin/BookManager';
import type {
  Book,
  BookAuthorLink,
  BookExplanationLink,
  BookPdf,
  Scholar,
  Subject,
} from '@/lib/types/database';

export default async function AdminBooksPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  await requireCurator(locale);

  const supabase = await createClient();
  const [booksRes, subjectsRes, scholarsRes, authorsRes, explanationsRes, pdfsRes] =
    await Promise.all([
      supabase.from('books').select('*').order('title_en'),
      supabase.from('subjects').select('id, name_en').order('name_en'),
      supabase.from('scholars').select('id, name_en').order('name_en'),
      supabase.from('book_authors').select('book_id, scholar_id, role, position'),
      supabase
        .from('book_explanations')
        .select('source_book_id, explanation_book_id, note, position'),
      supabase.from('book_pdfs').select('*').order('position'),
    ]);

  return (
    <div className="space-y-6">
      <AdminNav active="books" />
      <div className="space-y-2">
        <p className="meta-label text-gold">Library admin</p>
        <h1 className="font-en-display text-3xl font-semibold text-ink">Books</h1>
        <p className="max-w-2xl text-sm text-ink-muted">
          Add kitabs with public Google Drive PDFs in multiple languages, upload a cover, select
          authors and translators, and link explanation books.
        </p>
      </div>

      <BookManager
        books={(booksRes.data as Book[] | null) ?? []}
        subjects={(subjectsRes.data as Pick<Subject, 'id' | 'name_en'>[] | null) ?? []}
        scholars={(scholarsRes.data as Pick<Scholar, 'id' | 'name_en'>[] | null) ?? []}
        authorLinks={(authorsRes.data as BookAuthorLink[] | null) ?? []}
        explanationLinks={(explanationsRes.data as BookExplanationLink[] | null) ?? []}
        bookPdfs={(pdfsRes.error ? [] : (pdfsRes.data as BookPdf[] | null)) ?? []}
      />
    </div>
  );
}
