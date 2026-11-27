import { requireCurator } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { AdminNav } from '@/components/admin/AdminNav';
import { TaxonomyManager, type TaxonomyField, type TaxonomyRecord } from '@/components/admin/TaxonomyManager';
import type { Tag } from '@/lib/types/database';

const fields: TaxonomyField[] = [
  { name: 'labelEn', label: 'Label (English)', type: 'text', required: true },
  { name: 'labelMl', label: 'Label (Malayalam)', type: 'text' },
  { name: 'labelAr', label: 'Label (Arabic)', type: 'text' },
  { name: 'description', label: 'Description', type: 'textarea', colSpan: 3 },
  { name: 'slug', label: 'Slug', type: 'text', help: 'Leave blank to generate automatically.' },
];

export default async function AdminTagsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  await requireCurator(locale);

  const supabase = await createClient();
  const { data } = await supabase.from('tags').select('*').order('label_en');
  const tags = (data as Tag[] | null) ?? [];

  const records: TaxonomyRecord[] = tags.map((tag) => ({
    id: tag.id,
    slug: tag.slug,
    labelEn: tag.label_en,
    labelMl: tag.label_ml,
    labelAr: tag.label_ar,
    description: tag.description,
  }));

  return (
    <div className="space-y-6">
      <AdminNav active="tags" />
      <TaxonomyManager
        kind="tag"
        singular="Tag"
        plural="Tags"
        description="Themes and study focuses used to filter and discover courses."
        records={records}
        fields={fields}
        primaryField="labelEn"
        secondaryField="description"
        emptyMessage="No tags yet. Create one to help students discover related courses."
        previewBase="/tags"
      />
    </div>
  );
}
