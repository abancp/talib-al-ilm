import ReactMarkdown from 'react-markdown';
import { PrintButton } from '@/components/PrintButton';
import { Link } from '@/lib/i18n/routing';
import { loadNotesExport } from '@/lib/notes-export-data';
import { buildExportSections } from '@/lib/notes-export';
import { formatTimestamp } from '@/lib/types/database';

export default async function NotesPrintPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ course?: string; general?: string }>;
}) {
  const { locale } = await params;
  const query = await searchParams;
  const { rows, displayName } = await loadNotesExport(locale);
  const exportedOn = new Date().toISOString().slice(0, 10);

  const courseId = typeof query.course === 'string' && query.course ? query.course : null;
  const includeGeneral = query.general !== '0';
  const sections = buildExportSections(rows, { courseId, includeGeneral });

  return (
    <article className="print-sheet mx-auto max-w-3xl space-y-8 p-4 sm:p-8">
      <header className="no-print flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius)] border border-line bg-surface p-4">
        <div className="space-y-1">
          <p className="meta-label text-gold">Save as PDF</p>
          <p className="text-xs text-ink-muted">Use your browser print dialog and choose Save as PDF.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PrintButton />
          <Link href="/me/notes/export" className="text-sm text-green hover:underline">
            ← Back to export
          </Link>
        </div>
      </header>

      <header className="space-y-2 border-b border-line pb-4">
        <p className="meta-label text-gold">My notes</p>
        <h1 className="font-en-display text-3xl font-semibold text-ink">
          Private export for {displayName}
        </h1>
        <p className="text-xs text-ink-muted">Exported {exportedOn}</p>
      </header>

      {sections.length === 0 ? (
        <p className="text-sm text-ink-muted">No notes match this export.</p>
      ) : (
        sections.map((section) => (
          <section key={section.courseId} className="space-y-5">
            <h2 className="font-en-display text-2xl font-semibold text-ink">{section.courseTitle}</h2>
            {section.notes.map((note) => (
              <div key={note.id} className="space-y-2 break-inside-avoid">
                <h3 className="text-base font-semibold text-ink">{note.itemTitle ?? 'General note'}</h3>
                {note.timestampSec !== null && (
                  <p className="text-xs text-ink-muted">Time: {formatTimestamp(note.timestampSec)}</p>
                )}
                <div
                  dir="auto"
                  className="space-y-2 text-sm leading-relaxed text-ink [&_a]:text-green [&_code]:rounded [&_code]:bg-surface [&_code]:px-1 [&_h1]:text-lg [&_h1]:font-semibold [&_h2]:text-base [&_h2]:font-semibold [&_h3]:text-sm [&_h3]:font-semibold [&_li]:ms-5 [&_ul]:list-disc"
                >
                  <ReactMarkdown>{note.bodyMd}</ReactMarkdown>
                </div>
              </div>
            ))}
          </section>
        ))
      )}
    </article>
  );
}
