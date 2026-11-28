import { describe, expect, it } from 'vitest';
import {
  buildExportSections,
  buildMarkdownExport,
  type ExportNoteRow,
} from './notes-export';

function row(overrides: Partial<ExportNoteRow> = {}): ExportNoteRow {
  return {
    id: 'note-1',
    courseId: 'course-b',
    courseTitle: 'Beta course',
    courseSlug: 'beta',
    itemId: 'item-2',
    itemTitle: 'Lesson two',
    itemPosition: 2,
    timestampSec: 75,
    bodyMd: 'A note in Markdown.',
    updatedAt: '2026-11-28T10:00:00Z',
    ...overrides,
  };
}

describe('buildExportSections', () => {
  it('groups by course and orders lessons, timestamps, then updates', () => {
    const sections = buildExportSections([
      row({ id: 'later', courseId: 'course-a', courseTitle: 'Alpha course', itemPosition: 2, timestampSec: 30 }),
      row({ id: 'general', courseId: 'course-b', itemId: null, itemTitle: null, itemPosition: null, timestampSec: null }),
      row({ id: 'first', courseId: 'course-b', itemPosition: 1, timestampSec: 90 }),
      row({ id: 'earlier', courseId: 'course-b', itemPosition: 2, timestampSec: 10 }),
    ]);

    expect(sections.map((section) => section.courseTitle)).toEqual([
      'Alpha course',
      'Beta course',
    ]);
    expect(sections[1].notes.map((note) => note.id)).toEqual([
      'first',
      'earlier',
      'general',
    ]);
  });

  it('filters by course and can exclude general notes', () => {
    const rows = [
      row({ id: 'keep', courseId: 'course-b' }),
      row({
        id: 'general',
        courseId: 'course-b',
        itemId: null,
        itemTitle: null,
        itemPosition: null,
        timestampSec: null,
      }),
      row({ id: 'drop', courseId: 'course-a', courseTitle: 'Alpha course' }),
    ];

    expect(buildExportSections(rows, { courseId: 'course-b' }).flatMap((s) => s.notes.map((n) => n.id))).toEqual([
      'keep',
      'general',
    ]);
    expect(
      buildExportSections(rows, { courseId: 'course-b', includeGeneral: false }).flatMap((s) =>
        s.notes.map((n) => n.id),
      ),
    ).toEqual(['keep']);
  });
});

describe('buildMarkdownExport', () => {
  it('renders course, lesson, timestamp, and body with escaped headings', () => {
    const markdown = buildMarkdownExport(
      [row({ courseTitle: '# Beta\\course', itemTitle: '# Lesson two', bodyMd: '**Keep me bold.**' })],
      {},
      '2026-11-28',
    );

    expect(markdown).toContain('# My notes');
    expect(markdown).toContain('Exported 2026-11-28. Private copy.');
    expect(markdown).toContain('## \\# Beta\\\\course');
    expect(markdown).toContain('### \\# Lesson two');
    expect(markdown).toContain('**Time:** 1:15');
    expect(markdown).toContain('**Keep me bold.**');
  });

  it('renders a clear message when no notes match', () => {
    expect(buildMarkdownExport([], {}, '2026-11-28')).toContain(
      'No notes match this export.',
    );
  });
});
