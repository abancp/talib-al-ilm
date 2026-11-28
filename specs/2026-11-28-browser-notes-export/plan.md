# Plan — Phase 4.3: Browser Notes Export

## 1. Roadmap first

1. Mark PWA/offline and service worker as **not implementing now**.
2. Mark email, SMS, and push reminders as **not implementing now**.
3. Rename Phase 4 to reflect retention plus notes export.

## 2. Pure export logic

1. Add `ExportNoteRow`, `ExportOptions`, `ExportSection`.
2. `buildExportSections(rows, options)`:
   - filter by `courseId`
   - drop general notes when `includeGeneral` is false
   - group by course
   - sort sections by title
   - sort notes by lesson position, lesson title, timestamp, then update time
3. `buildMarkdownExport(rows, options, exportedOn)` using `formatTimestamp`.
4. Unit tests for filtering, grouping, ordering, timestamp labels, and heading escaping.

## 3. Data loading

1. Paginate `notes` with the signed-in user's session (250 rows per page).
2. Select `courses(slug, title)` and `course_items(title, position)`.
3. Normalize joined rows into `ExportNoteRow`.
4. Fall back to short IDs if joined titles are unavailable.
5. No service role key and no server-side rendering of note bodies into downloadable files.

## 4. UI

1. `/me/notes/export`
   - privacy note
   - course select with "All courses"
   - general-notes checkbox
   - Markdown download button
   - Save as PDF link carrying filters
   - empty state
2. `/me/notes/export/print`
   - server-rendered sections
   - `react-markdown` for note bodies
   - `dir="auto"` on note content
   - print button hidden in print output
3. `/me/settings`
   - small "Your data" card with an export link.
4. `app/globals.css`
   - scoped `@media print` styles for the print sheet.

## 5. Validation

1. `npm test -- --run`
2. `npx tsc --noEmit`
3. `npm run lint`
4. `npm run build`
5. Browser-only checklist in `manual-checks.md`.
