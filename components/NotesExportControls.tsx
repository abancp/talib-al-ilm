'use client';

import { useMemo, useState } from 'react';
import { Link } from '@/lib/i18n/routing';
import {
  buildExportSections,
  buildMarkdownExport,
  type ExportNoteRow,
} from '@/lib/notes-export';
import { cardGlow, cardSurface, primaryButton, secondaryButton } from '@/lib/ui';

interface NotesExportControlsProps {
  rows: ExportNoteRow[];
  exportedOn: string;
}

function filenamePart(value: string | null): string {
  const slug = (value ?? 'all-courses')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return slug || 'all-courses';
}

export function NotesExportControls({ rows, exportedOn }: NotesExportControlsProps) {
  const [courseId, setCourseId] = useState('');
  const [includeGeneral, setIncludeGeneral] = useState(true);
  const [message, setMessage] = useState('');

  const courses = useMemo(
    () =>
      [...new Map(rows.map((row) => [row.courseId, row])).values()]
        .map((row) => ({ id: row.courseId, title: row.courseTitle }))
        .sort((a, b) => a.title.localeCompare(b.title)),
    [rows],
  );

  const options = { courseId: courseId || null, includeGeneral };
  const selectedSections = buildExportSections(rows, options);
  const selectedCount = selectedSections.reduce((total, section) => total + section.notes.length, 0);
  const selectedSlug = courses.find((course) => course.id === courseId)?.title ?? null;

  function downloadMarkdown() {
    const markdown = buildMarkdownExport(rows, options, exportedOn);
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `ilm-notes-${filenamePart(selectedSlug)}-${exportedOn}.md`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    setMessage('Markdown downloaded.');
  }

  const printHref = `/me/notes/export/print?course=${encodeURIComponent(courseId)}&general=${
    includeGeneral ? '1' : '0'
  }`;

  return (
    <section className={`${cardSurface} ${cardGlow} space-y-4 p-4`}>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block space-y-1 text-xs font-medium text-ink">
          Course
          <select
            value={courseId}
            onChange={(event) => {
              setCourseId(event.target.value);
              setMessage('');
            }}
            className="w-full rounded-lg border border-line bg-bg px-2 py-2 text-sm text-ink focus:border-gold focus:outline-none"
          >
            <option value="">All courses</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.title}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center gap-2 self-end rounded-lg border border-line bg-bg px-3 py-2 text-xs text-ink">
          <input
            type="checkbox"
            checked={includeGeneral}
            onChange={(event) => {
              setIncludeGeneral(event.target.checked);
              setMessage('');
            }}
            className="accent-green"
          />
          Include general notes
        </label>
      </div>

      {selectedCount === 0 ? (
        <p className="text-sm text-ink-muted">No notes match these filters.</p>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={downloadMarkdown} className={primaryButton}>
            Download Markdown
          </button>
          <Link href={printHref} className={secondaryButton}>
            Save as PDF
          </Link>
          <span className="text-xs text-ink-muted">{selectedCount} notes selected</span>
        </div>
      )}

      {message && (
        <p className="text-xs text-green" aria-live="polite">
          {message}
        </p>
      )}
    </section>
  );
}
