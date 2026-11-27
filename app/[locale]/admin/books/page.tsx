import { requireCurator } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { AdminNav } from '@/components/admin/AdminNav';
import { TaxonomyManager, type TaxonomyField, type TaxonomyRecord } from '@/components/admin/TaxonomyManager';
import type { Book, Subject } from '@/lib/types/database';

export default async function AdminBooksPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  await requireCurator(locale);

  const supabase = await createClient();
  const [booksRes, subjectsRes] = await Promise.all([
    supabase.from('books').select('*').order('title_en'),
    supabase.from('subjects').select('id, name_en').order('name_en'),
  ]);

  const books = (booksRes.data as Book[] | null) ?? [];
  const subjects = (subjectsRes.data as Pick<Subject, 'id' | 'name_en'>[] | null) ?? [];

  const fields: TaxonomyField[] = [
    { name: 'titleEn', label: 'Title (English)', type: 'text', required: true },
    { name: 'titleMl', label: 'Title (Malayalam)', type: 'text' },
    { name: 'titleAr', label: 'Title (Arabic)', type: 'text' },
    { name: 'author', label: 'Author', type: 'text' },
    {
      name: 'originalLanguage',
      label: 'Original language',
      type: 'text',
      placeholder: 'ar',
      help: 'Defaults to ar when left blank.',
    },
    {
      name: 'subjectId',
      label: 'Subject',
      type: 'select',
      options: [{ value: '', label: 'No subject' }, ...subjects.map((s) => ({ value: s.id, label: s.name_en }))],
    },
    { name: 'slug', label: 'Slug', type: 'text', help: 'Leave blank to generate automatically.' },
    { name: 'description', label: 'Description', type: 'textarea', colSpan: 3 },
  ];

  const records: TaxonomyRecord[] = books.map((book) => ({
    id: book.id,
    slug: book.slug,
    titleEn: book.title_en,
    titleMl: book.title_ml,
    titleAr: book.title_ar,
    author: book.author,
    originalLanguage: book.original_language,
    subjectId: book.subject_id,
    description: book.description,
  }));

  return (
    <div className="space-y-6">
      <AdminNav active="books" />
      <TaxonomyManager
        kind="book"
        singular="Book"
        plural="Books"
        description="Kitabs and classical texts explained by the courses in the catalog."
        records={records}
        fields={fields}
        primaryField="titleEn"
        secondaryField="author"
        emptyMessage="No books yet. Create a kitab, then link courses to it."
        previewBase="/books"
      />
    </div>
  );
}
