# Requirements — Phase 4.3: Browser Notes Export

**Date:** 2026-11-28  
**Branch:** `feat/ui-polish-navigation`  
**Status:** Approved — implement now.

---

## 1. Scope

Deliver the remaining in-scope Phase 4 item: a private, browser-side export of the signed-in student's own notes.

Phase 4.1 and 4.2 are already in `main`. Phase 4.4 (PWA/offline), service workers, push/email/SMS reminders, and scheduled jobs are explicitly **not implementing now** and are marked as such in `specs/roadmap.md`.

## 2. Decisions

- UI stays English-only.
- Export is available only to the signed-in owner. RLS remains the authorization boundary.
- Markdown is generated in the browser from rows fetched with the user's own session.
- PDF is produced from a dedicated print view using the browser's **Print → Save as PDF**. No PDF library, server render, upload, or email delivery is added.
- No new runtime dependency.
- No `SUPABASE_SERVICE_ROLE_KEY`, YouTube API key, scheduled job, polling loop, or service worker.
- Notes are grouped by course and ordered by lesson position, lesson title, timestamp, then update time.
- General notes (no linked lesson) are included by default and can be excluded.
- Course-specific export is available by course selection.
- Markdown and print output include course title, lesson title, timestamp, and raw Markdown body.
- Preserve script direction with `dir="auto"` in the print view. Malayalam and Arabic notes must not be transliterated.
- Use CSS logical properties only.

## 3. Routes

- `/me/notes/export` — export controls and course selection.
- `/me/notes/export/print` — print-ready view; accepts `course` and `general` query parameters.

A settings link points to the export page. No new top-level navigation item is added.

## 4. Files

- `lib/notes-export.ts` — pure grouping, filtering, sorting, and Markdown generation plus tests.
- `lib/notes-export-data.ts` — paginated owner-only note fetch and join mapping.
- `components/NotesExportControls.tsx` — course filter, Markdown download, PDF link.
- `components/PrintButton.tsx` — browser print trigger.
- `app/[locale]/me/notes/export/page.tsx` — controls page.
- `app/[locale]/me/notes/export/print/page.tsx` — print view.
- `app/[locale]/me/settings/page.tsx` — export entry point.
- `app/globals.css` — print-only styles.
- `specs/roadmap.md` — marks paused items.

## 5. Out of scope

- Service worker, PWA install prompt, offline cache, offline note queue.
- Email, SMS, push, or any message delivery.
- Scheduled jobs or cron.
- Public/shared export.
- Editing notes from the export view.
- New UI locales.

## 6. Acceptance

- Signed-out `/me/notes/export` and `/me/notes/export/print` redirect to `/sign-in`.
- Markdown download contains only the selected student's notes and respects filters.
- Save as PDF opens a clean print view and uses the browser print dialog.
- Empty accounts see a clear empty state.
- Tests, TypeScript, lint, and production build pass.
