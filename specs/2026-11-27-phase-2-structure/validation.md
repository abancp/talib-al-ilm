# Validation — Phase 2: Structure & Discovery

**Branch:** `feat/phase-2-structure`
**Merge Target:** `main`
**Status:** ✅ Code complete · ✅ Automated gates pass · ⚠️ Manual E2E pending user

See [completion.md](./completion.md) for the full phase completion review.

---

## 1. Migration Execution (Manual)

Before manual testing, open the Supabase SQL Editor for `ebslogebzcimrfsobxwi` and run, in order:

1. `supabase/migrations/0001_initial_schema.sql`
2. `supabase/migrations/0002_functions_and_views.sql`
3. `supabase/migrations/0003_rls_policies.sql`
4. `supabase/migrations/0004_seed_taxonomy.sql`
5. `supabase/migrations/0005_course_scholars.sql`
6. `supabase/migrations/0006_phase2_discovery.sql` ← **new in Phase 2**
7. `supabase/migrations/0007_course_thumbnail_storage.sql` ← **new in Phase 2**
8. `supabase/migrations/0008_item_progress.sql` ← **new in Phase 2**

Confirm `0006` adds:

- `subjects.description`
- `scholars.notes`
- `books.description`
- `tags.description`
- `tracks.updated_at` + touch trigger
- indexes on `courses (book_id)`, `courses (scholar_id)`, `courses (subject_id)`, `tracks (status, position)`, `track_courses (course_id)`

Confirm `0007` creates the public `course-thumbnails` bucket and the four
`course_thumbnails_*` storage policies.

Confirm `0008` creates `item_progress` and replaces `save_position()`.

Confirm `0008` replaces `save_position()` with a 4-argument version whose fourth argument `p_duration` defaults to null. The app still falls back to the old 3-argument function until `0008` is applied.

---

## 2. Automated Checks (Must Pass)

Run from the project root after the final edit:

1. **TypeScript**
   ```bash
   npx tsc --noEmit
   ```
   Exits `0` with zero type errors.

2. **Lint**
   ```bash
   npm run lint
   ```
   Exits `0` with zero ESLint errors.

3. **Production build**
   ```bash
   npm run build
   ```
   Exits `0`; all new routes compile:
   - `/me`
   - `/scholars`, `/scholars/[slug]`
   - `/books`, `/books/[slug]`
   - `/tags`, `/tags/[slug]`
   - `/tracks`, `/tracks/[slug]`
   - `/admin/tracks`, `/admin/tracks/new`, `/admin/tracks/[id]`
   - `/admin/subjects`, `/admin/scholars`, `/admin/books`, `/admin/tags`
   - `/api/admin/tracks`, `/api/admin/tracks/[id]`, `/api/admin/tracks/[id]/courses`
   - `/api/admin/taxonomy` (POST/PATCH/DELETE)
   - `/api/admin/courses/[id]/book-author`
   - `/api/import-playlist` (keyless playlist parser)

4. **CSS logical-property audit**
   ```bash
   grep -RInE "(margin|padding|border)-(left|right)|text-(left|right)|\b(left|right)-[0-9]" app components styles
   ```
   No matches in new/changed files.

All four checks currently pass on `feat/phase-2-structure`.

---

## 3. End-to-End Manual Checklist

Verify with the Supabase project connected and `0006`–`0008` applied.

### 3.1 My Learning Dashboard
1. Sign in as a student with at least one enrollment.
2. Visit `/me` → In Progress and Completed sections list the correct courses.
3. Confirm progress percentages are watch-based: furthest watched position per lesson divided by lesson duration, with completed lessons counting as fully watched.
4. Click Continue → lands on `/learn/[slug]` and resumes correctly.
5. Visit `/me` signed out → redirected to `/sign-in`.
6. Visit `/` signed in with in-progress courses → Continue Learning strip appears above Latest Courses.
7. Sign out and visit `/` → no Continue Learning strip.

### 3.2 Scholars & Books
1. Visit `/scholars` → all scholars listed with course counts.
2. Open a scholar → bio, notes, channel link, courses grouped by role, related kitabs.
3. Open a related kitab → `/books/[slug]` shows courses grouped by format.
4. Visit `/books` → all books with subject, author, description, and course counts.
5. Confirm draft courses never appear on any public scholar/book/tag page.
6. Visit an unknown scholar/book/tag slug → 404 page.

### 3.3 Tags
1. Visit `/tags` → tag descriptions and published-course counts render.
2. Open a tag → only published courses carrying that tag appear.
3. Confirm Arabic/Malayalam tag labels render with `dir="auto"` and correct fonts.

### 3.4 Learning Tracks
1. As a curator, create a track at `/admin/tracks/new` with 3+ courses across levels.
2. Reorder courses with up/down controls; save; reload → order persists.
3. Publish the track → it appears at `/tracks`.
4. Open `/tracks/[slug]` → ladder ordered by level then position.
5. Sign in as a student → aggregate progress and per-course completion states appear.
6. Complete one course → track progress updates; Next Up moves to the first incomplete course.
7. Confirm no automatic redirect occurs.
8. Set the track back to draft → it disappears for students but remains visible to curators.

### 3.5 Taxonomy Manager
1. As a curator, visit each of `/admin/subjects`, `/admin/scholars`, `/admin/books`, `/admin/tags`.
2. Create a record → it appears in the list and on the corresponding public directory.
3. Edit name/labels, descriptions/notes, and slug → changes persist.
4. Try deleting a subject referenced by a course → blocked with a clear message.
5. Try deleting a scholar assigned to a course → blocked with a clear message.
6. Try deleting a book used by a course → blocked with a clear message.
7. Try deleting a tag used by a course → blocked with a clear message.
8. Delete an unused record → succeeds and disappears from the public directory.
9. Confirm quick-add still works inside `/admin/courses/new` (scholar, book, tag).
10. Confirm a non-curator cannot access any `/admin/*` route.

### 3.6 Kitab Author Auto-Attribution
1. Create a book with `author` set, or use an existing one.
2. Import a new course with that kitab selected → an `Author` scholar chip appears in the attribution editor.
3. Repeat with a kitab whose author is already registered as a scholar → the same scholar is reused, with no duplicate scholar record.
4. Select the same kitab on an existing course, save → the attribution appears after the editor refreshes.
5. Change the course to no book, save → existing attribution is left intact (no destructive removal).
6. Select a kitab with no author → no attribution is added.

### 3.7 Keyless Playlist Import
1. Paste `https://youtube.com/playlist?list=PL3523jgHxjka1yI2vqg0vFL-Lz3irZb31` into `/admin/courses/new`.
2. Confirm all 10 public videos are found — not “No public videos found”.
3. Confirm titles and durations are populated, e.g. `1:19:32` becomes `4772` seconds.
4. Confirm no YouTube API key is configured anywhere.

### 3.8 Watch Progress & Duration Repair
1. Open a lesson with `duration_sec > 0`, move the YouTube time bar forward, wait a few seconds → the course progress bar increases locally; a DB write follows within ~30 seconds or on pause.
2. Pause after seeking → position is saved immediately.
3. Open a legacy lesson with `duration_sec = 0`, play it → the lesson list shows a real duration and the progress bar moves immediately.
4. Reload `/learn/[slug]` → the repaired duration and progress persist (requires `0008`).
5. Confirm the dashboard and course-detail progress bars reflect the same watch-based percentage.
6. Confirm `Mark Complete` still marks the lesson complete and counts as fully watched.
7. **Free-tier load check:** play a lesson for 2 minutes and confirm Supabase
   Database logs show roughly 2–4 `save_position` calls, not one every 3 seconds;
   pausing or switching lessons adds one immediate save.

### 3.9 Course Thumbnails & Scrollbars
1. On `/admin/courses/[id]`, upload a JPG/PNG/WebP under 5 MB → thumbnail saves and displays in 16:9 crop.
2. Paste a YouTube URL → high-res variants are used with fallback.
3. Scroll the page, a long lesson list, and an admin table → themed track and rounded thumb appear in both light and dark mode.
4. Hover a scrollbar thumb → gold; drag it → green.
5. Check that no native square/gray scrollbar remains in site-owned containers.

### 3.10 Accessibility & Typography
1. Tab through new pages → visible focus on links, buttons, and form fields.
2. Inspect progress bars → `role="progressbar"` with valid `aria-valuenow`.
3. Confirm Arabic and Malayalam text in scholar names, book titles, tag labels, and course titles renders without clipping.
4. Toggle dark mode → all new surfaces, borders, progress bars, and scrollbars remain legible.

---

## 4. Merge Readiness

- ✅ Migrations `0006`–`0008` created and documented for manual execution.
- ✅ `npx tsc --noEmit`, `npm run lint`, and `npm run build` all pass.
- ✅ Follow-up fixes documented in [completion.md](./completion.md).
- ⚠️ User must apply migrations `0006`–`0008` in the Supabase SQL Editor.
- ⚠️ Manual checklist above not yet performed by the user.
- ✅ Commits created on `feat/phase-2-structure`; working tree clean apart from user-local notes.
- ⚠️ **Not ready to merge until the two ⚠️ items above are cleared.**
- Then merge into `main`, update `HANDOVER.md` phase progress, and proceed to **Phase 3: Community & Curation Scale**.
