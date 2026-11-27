import { requireCurator } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { AdminNav } from '@/components/admin/AdminNav';
import { TaxonomyManager, type TaxonomyField, type TaxonomyRecord } from '@/components/admin/TaxonomyManager';
import type { Subject } from '@/lib/types/database';

const fields: TaxonomyField[] = [
  { name: 'nameEn', label: 'Name (English)', type: 'text', required: true },
  { name: 'nameMl', label: 'Name (Malayalam)', type: 'text' },
  { name: 'nameAr', label: 'Name (Arabic)', type: 'text' },
  { name: 'description', label: 'Description', type: 'textarea', colSpan: 3 },
  { name: 'position', label: 'Position', type: 'number', help: 'Lower numbers appear first.' },
  { name: 'slug', label: 'Slug', type: 'text', help: 'Leave blank to generate automatically.' },
];

export default async function AdminSubjectsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  await requireCurator(locale);

  const supabase = await createClient();
  const { data } = await supabase.from('subjects').select('*').order('position').order('name_en');
  const subjects = (data as Subject[] | null) ?? [];

  const records: TaxonomyRecord[] = subjects.map((subject) => ({
    id: subject.id,
    slug: subject.slug,
    nameEn: subject.name_en,
    nameMl: subject.name_ml,
    nameAr: subject.name_ar,
    description: subject.description,
    position: subject.position,
  }));

  return (
    <div className="space-y-6">
      <AdminNav active="subjects" />
      <TaxonomyManager
        kind="subject"
        singular="Subject"
        plural="Subjects"
        description="Top-level taxonomy used by courses, books, and tracks."
        records={records}
        fields={fields}
        primaryField="nameEn"
        secondaryField="description"
        emptyMessage="No subjects yet. Create the first one to organise the catalog."
      />
    </div>
  );
}
