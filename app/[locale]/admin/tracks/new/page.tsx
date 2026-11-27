import { requireCurator } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { AdminNav } from '@/components/admin/AdminNav';
import { TrackForm } from '@/components/admin/TrackForm';
import { Link } from '@/lib/i18n/routing';
import type { Subject } from '@/lib/types/database';

export default async function NewTrackPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  await requireCurator(locale);

  const supabase = await createClient();
  const { data } = await supabase.from('subjects').select('id, name_en').order('name_en');
  const subjects = (data as Pick<Subject, 'id' | 'name_en'>[] | null) ?? [];

  return (
    <div className="space-y-6">
      <AdminNav active="tracks" />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="meta-label text-gold">Learning Tracks</p>
          <h1 className="font-en-display mt-1 text-3xl font-semibold text-ink">New Track</h1>
          <p className="mt-1 max-w-2xl text-sm text-ink-muted">
            Create the track first, then add and order its courses.
          </p>
        </div>
        <Link href="/admin/tracks" className="text-sm text-ink-muted hover:text-ink">
          ← Back to tracks
        </Link>
      </div>

      <TrackForm subjects={subjects} />
    </div>
  );
}
