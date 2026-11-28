# Requirements — Phase 5.1: Book Library & Reader

**Date:** 2026-11-28  
**Branch:** `feat/ui-polish-navigation`  
**Status:** Approved — implement now.

---

## 1. Goal

Turn `books` from a title-only catalog into a feature-rich kitab library:

- curators can add books with a public Google Drive PDF link
- curators can upload a book thumbnail
- curators can select existing scholars as authors/translators
- curators can link explanation books (sharhs) and source kitabs
- students get a clean kitab detail page and a focused PDF reader view

## 2. Decisions

- UI remains English-only; no locale switcher or new `ml`/`ar` UI bundles.
- Google Drive links are validated and normalized to `https://drive.google.com/file/d/<id>/preview` for embedding. No Drive API key or service account.
- PDF files are never uploaded, proxied, or cached by the app.
- Thumbnails are uploaded to a public Supabase Storage bucket `book-thumbnails` under `books/<book-id>/thumbnail`. Bucket writes are curator-only by RLS.
- Authors and translators are selected from existing `scholars`; legacy `books.author` text remains for compatibility.
- Explanation relationships are stored in a `book_explanations` junction. The same rows power both:
  - **Explanation books** on a source kitab
  - **Explains these kitabs** on a sharh
- Both junctions are public-read and curator-write.
- Mixed-script titles/names use `dir="auto"` with `lang="ar"`/`lang="ml"` and script fonts.
- CSS uses logical properties only.
- No YouTube API key, `SUPABASE_SERVICE_ROLE_KEY`, scheduled jobs, email/SMS, or service worker.

## 3. Routes

- `/books` — filterable kitab library with covers and PDF indicator.
- `/books/[slug]` — rich kitab detail with authors, relations, courses, and read action.
- `/books/[slug]/read` — embedded Google Drive preview with reader controls.
- `/admin/books` — dedicated curator manager replacing the generic taxonomy form for books.

## 4. Data model

- `books.pdf_url`, `books.thumbnail_url`
- `book_authors(book_id, scholar_id, role, position)`
- `book_explanations(source_book_id, explanation_book_id, note, position)`
- Storage bucket and policies for `book-thumbnails`

## 5. Out of scope

- Uploading PDF files to storage.
- Server-side PDF rendering, text extraction, OCR, or offline PDF caching.
- Per-user book notes/bookmarks.
- New locale routing.
- Public write access.

## 6. Acceptance

- Migration `0013_book_library.sql` applies cleanly.
- Curator can create/edit a book with PDF link, thumbnail, authors, translators, sharhs, and source kitabs.
- Public detail page shows the new metadata and a **Read kitab** action only when a valid Drive link exists.
- Reader embeds Drive preview and has an **Open in Google Drive** fallback.
- Signed-out public routes work; admin routes remain curator-only.
- Tests, TypeScript, lint, and build pass.
