import { formatTimestamp } from './types/database';

export interface ExportNoteRow {
  id: string;
  courseId: string;
  courseTitle: string;
  courseSlug: string | null;
  itemId: string | null;
  itemTitle: string | null;
  itemPosition: number | null;
  timestampSec: number | null;
  bodyMd: string;
  updatedAt: string;
}

export interface ExportOptions {
  courseId?: string | null;
  includeGeneral?: boolean;
}

export interface ExportNote {
  id: string;
  itemTitle: string | null;
  timestampSec: number | null;
  bodyMd: string;
  updatedAt: string;
}

export interface ExportSection {
  courseId: string;
  courseTitle: string;
  courseSlug: string | null;
  notes: ExportNote[];
}

function headingText(value: string): string {
  const normalized = value.replace(/[\r\n]+/g, ' ').replace(/\\/g, '\\\\').trim();
  return normalized.replace(/^#+/, (hashes) => `\\${hashes}`) || 'Untitled';
}

function compareNotes(a: ExportNoteRow, b: ExportNoteRow): number {
  const positionDiff = (a.itemPosition ?? Number.MAX_SAFE_INTEGER) - (b.itemPosition ?? Number.MAX_SAFE_INTEGER);
  if (positionDiff !== 0) return positionDiff;

  const titleDiff = (a.itemTitle ?? '').localeCompare(b.itemTitle ?? '');
  if (titleDiff !== 0) return titleDiff;

  const timeDiff = (a.timestampSec ?? Number.MAX_SAFE_INTEGER) - (b.timestampSec ?? Number.MAX_SAFE_INTEGER);
  if (timeDiff !== 0) return timeDiff;

  return a.updatedAt.localeCompare(b.updatedAt);
}

export function buildExportSections(
  rows: ExportNoteRow[],
  options: ExportOptions = {},
): ExportSection[] {
  const selectedCourse = options.courseId?.trim() || null;
  const includeGeneral = options.includeGeneral !== false;

  const filtered = rows.filter((row) => {
    const matchesCourse = !selectedCourse || row.courseId === selectedCourse;
    const matchesGeneral = includeGeneral || row.itemId !== null;
    return matchesCourse && matchesGeneral;
  });

  const grouped = new Map<string, ExportSection>();
  for (const row of [...filtered].sort(compareNotes)) {
    const courseTitle = row.courseTitle.trim() || 'Untitled course';
    let section = grouped.get(row.courseId);
    if (!section) {
      section = {
        courseId: row.courseId,
        courseTitle,
        courseSlug: row.courseSlug,
        notes: [],
      };
      grouped.set(row.courseId, section);
    }
    section.notes.push({
      id: row.id,
      itemTitle: row.itemTitle?.trim() || null,
      timestampSec: row.timestampSec,
      bodyMd: row.bodyMd.trim(),
      updatedAt: row.updatedAt,
    });
  }

  return [...grouped.values()].sort((a, b) => a.courseTitle.localeCompare(b.courseTitle));
}

export function buildMarkdownExport(
  rows: ExportNoteRow[],
  options: ExportOptions,
  exportedOn: string,
): string {
  const sections = buildExportSections(rows, options);
  const lines = ['# My notes', '', `Exported ${exportedOn}. Private copy.`, ''];

  if (sections.length === 0) {
    lines.push('No notes match this export.', '');
    return `${lines.join('\n').trimEnd()}\n`;
  }

  for (const section of sections) {
    lines.push(`## ${headingText(section.courseTitle)}`, '');
    for (const note of section.notes) {
      lines.push(`### ${headingText(note.itemTitle ?? 'General note')}`, '');
      if (note.timestampSec !== null) {
        lines.push(`**Time:** ${formatTimestamp(note.timestampSec)}`, '');
      }
      lines.push(note.bodyMd, '');
    }
  }

  return `${lines.join('\n').trimEnd()}\n`;
}
