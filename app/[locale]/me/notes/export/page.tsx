import { EmptyState } from '@/components/EmptyState';
import { NotesExportControls } from '@/components/NotesExportControls';
import { Link } from '@/lib/i18n/routing';
import { loadNotesExport } from '@/lib/notes-export-data';

export default async function NotesExportPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const { rows } = await loadNotesExport(locale);
  const exportedOn = new Date().toISOString().slice(0, 10);
  const courseCount = new Set(rows.map((row) => row.courseId)).size;

  return (
    <div className="max-w-3xl space-y-6">
      <div className="space-y-2">
        <p className="meta-label text-gold">Your data</p>
        <h1 className="font-en-display text-3xl font-semibold text-ink">Export notes</h1>
        <p className="max-w-2xl text-sm text-ink-muted">
          Only your own notes are included. Export happens in this browser — nothing is uploaded,
          emailed, or sent anywhere.
        </p>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title="No notes to export yet."
          description="Write a note while watching a lesson, then come back to download it."
        />
      ) : (
        <>
          <div className="flex flex-wrap gap-2 text-xs text-ink-muted">
            <span className="rounded-full border border-line bg-surface px-3 py-1">
              {rows.length} notes
            </span>
            <span className="rounded-full border border-line bg-surface px-3 py-1">
              {courseCount} courses
            </span>
          </div>

          <NotesExportControls rows={rows} exportedOn={exportedOn} />
        </>
      )}

      <Link href="/me/settings" className="text-sm font-medium text-green hover:underline">
        ← Back to settings
      </Link>
    </div>
  );
}
