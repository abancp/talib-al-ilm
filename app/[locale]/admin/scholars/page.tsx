import { requireCurator } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { AdminNav } from '@/components/admin/AdminNav';
import { TaxonomyManager, type TaxonomyField, type TaxonomyRecord } from '@/components/admin/TaxonomyManager';
import type { Scholar } from '@/lib/types/database';

const fields: TaxonomyField[] = [
  { name: 'nameEn', label: 'Name (English)', type: 'text', required: true },
  { name: 'nameMl', label: 'Name (Malayalam)', type: 'text' },
  { name: 'nameAr', label: 'Name (Arabic)', type: 'text' },
  { name: 'channelUrl', label: 'YouTube channel URL', type: 'text', colSpan: 2 },
  { name: 'slug', label: 'Slug', type: 'text', help: 'Leave blank to generate automatically.' },
  { name: 'bio', label: 'Bio', type: 'textarea', colSpan: 3 },
  { name: 'notes', label: 'Curator notes', type: 'textarea', colSpan: 3 },
];

export default async function AdminScholarsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  await requireCurator(locale);

  const supabase = await createClient();
  const { data } = await supabase.from('scholars').select('*').order('name_en');
  const scholars = (data as Scholar[] | null) ?? [];

  const records: TaxonomyRecord[] = scholars.map((scholar) => ({
    id: scholar.id,
    slug: scholar.slug,
    nameEn: scholar.name_en,
    nameMl: scholar.name_ml,
    nameAr: scholar.name_ar,
    channelUrl: scholar.channel_url,
    bio: scholar.bio,
    notes: scholar.notes,
  }));

  return (
    <div className="space-y-6">
      <AdminNav active="scholars" />
      <TaxonomyManager
        kind="scholar"
        singular="Scholar"
        plural="Scholars"
        description="Teachers, explainers, authors, and translators attributed on courses."
        records={records}
        fields={fields}
        primaryField="nameEn"
        secondaryField="bio"
        emptyMessage="No scholars yet. Create one, then attach them to courses."
        previewBase="/scholars"
      />
    </div>
  );
}
