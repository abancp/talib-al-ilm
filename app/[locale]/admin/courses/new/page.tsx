import { requireCurator } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { Link } from '@/lib/i18n/routing';
import { CourseImportForm } from '@/components/admin/CourseImportForm';
import type { Book, Scholar, Subject, Tag } from '@/lib/types/database';

export default async function NewCoursePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  await requireCurator(locale);

  const supabase = await createClient();
  const [subjectsRes, scholarsRes, booksRes, tagsRes] = await Promise.all([
    supabase.from('subjects').select('*').order('position'),
    supabase.from('scholars').select('*').order('name_en'),
    supabase.from('books').select('*').order('title_en'),
    supabase.from('tags').select('*').order('label_en'),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="meta-label text-gold">Curator Workspace</p>
          <h1 className="font-en-display mt-1 text-3xl font-semibold text-ink">
            Import YouTube Playlist
          </h1>
        </div>
        <Link href="/admin" className="text-sm text-ink-muted hover:text-ink">
          ← Back to courses
        </Link>
      </div>

      <CourseImportForm
        subjects={(subjectsRes.data as Subject[] | null) ?? []}
        scholars={(scholarsRes.data as Scholar[] | null) ?? []}
        books={(booksRes.data as Book[] | null) ?? []}
        tags={(tagsRes.data as Tag[] | null) ?? []}
      />
    </div>
  );
}
