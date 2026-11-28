# Plan — Phase 5.1: Book Library & Reader

## 1. Roadmap

1. Mark **5.1 Book Library & Reader** as implement now.
2. Keep PWA/offline and email/SMS/push marked not implementing now.

## 2. Migration

Create `supabase/migrations/0013_book_library.sql`:

1. Add `pdf_url` and `thumbnail_url` to `books`, with a Drive-host check.
2. Create `book_authors` and `book_explanations` with RLS and indexes.
3. Create public `book-thumbnails` bucket with curator-only object policies.

## 3. Pure helpers

Add `lib/book-library.ts`:

1. `driveFileId(url)` accepts Drive file/view/open/uc links and returns the id.
2. `drivePreviewUrl(url)` and `driveOpenUrl(url)` normalize to stable links.
3. `isDriveLink(url)` for API validation.
4. Unit tests for valid, invalid, query-only, and non-Drive links.

## 4. Types and data

1. Extend `Book` with optional `pdf_url`, `thumbnail_url`.
2. Add `BookAuthorRole`, `BookAuthorLink`, `BookExplanationLink`.
3. Add `lib/book-library-data.ts` to load a kitab with:
   - subject
   - linked authors/translators
   - explanation books
   - source kitabs
   - published courses

## 5. Admin API

Add `/api/admin/books`:

- curator guard
- Zod validation for titles, slug, subject, language, description, Drive URL, thumbnail URL
- atomic-ish create/update with junction replacement
- 409 when deleting a book referenced by courses
- delete junction rows via cascade

## 6. Admin UI

Replace `/admin/books` generic form with `BookManager`:

- list with covers and metadata
- create/edit/delete
- thumbnail upload to `book-thumbnails`
- author/translator checkbox lists from scholars
- explanation/source book checkbox lists
- Drive URL validation feedback

## 7. Public UI

1. `/books`: subject filter, cover thumbnails, PDF badge, author preview.
2. `/books/[slug]`: cover hero, script-aware titles, author chips, description, read CTA, explanation/source sections, existing course groups.
3. `/books/[slug]/read`: `BookReader` client iframe with height modes and Drive fallback.
4. Add small icons to `components/Icons.tsx`.

## 8. Validation

1. Parse migration SQL.
2. `npm test -- --run`
3. `npx tsc --noEmit`
4. `npm run lint`
5. `npm run build`
6. Browser-only checks in `manual-checks.md`.
