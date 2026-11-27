# Validation — Phase 2: Structure & Discovery

**Branch:** `feat/phase-2-structure`
**Merge Target:** `main`

---

## 1. Migration Execution (Manual)

Before manual testing, open the Supabase SQL Editor for `ebslogebzcimrfsobxwi` and run, in order:

1. `supabase/migrations/0001_initial_schema.sql`
2. `supabase/migrations/0002_functions_and_views.sql`
3. `supabase/migrations/0003_rls_policies.sql`
4. `supabase/migrations/0004_seed_taxonomy.sql`
5. `supabase/migrations/0005_course_scholars.sql`
6. `supabase/migrations/0006_phase2_discovery.sql` ← **new in Phase 2**

Confirm `0006` adds:

- `subjects.description`
- `scholars.notes`
- `books.description`
- `tags.description`
- `tracks.updated_at` + touch trigger
- indexes on `courses (book_id)`, `courses (scholar_id)`, `courses (subject_id)`, `tracks (status, position)`, `track_courses (course_id)`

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

4. **CSS logical-property audit**
   ```bash
   grep -RInE "(margin|padding|border)-(left|right)|text-(left|right)|\b(left|right)-[0-9]" app components
   ```
   No matches in new/changed files.

---

## 3. End-to-End Manual Checklist

Verify with the Supabase project connected and `0006` applied.

### 3.1 My Learning Dashboard
1. Sign in as a student with at least one enrollment.
2. Visit `/me` → In Progress section lists enrolled, incomplete courses; Completed section lists finished courses.
3. Confirm progress percentages match `completed_item_ids.length / item_count`.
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

### 3.6 Accessibility & Typography
1. Tab through new pages → visible focus on links, buttons, and form fields.
2. Inspect progress bars → `role="progressbar"` with valid `aria-valuenow`.
3. Confirm Arabic and Malayalam text in scholar names, book titles, tag labels, and course titles renders without clipping.
4. Toggle dark mode → all new surfaces, borders, and progress bars remain legible.

---

## 4. Merge Readiness

- `0006_phase2_discovery.sql` created and documented for manual execution.
- `npx tsc --noEmit`, `npm run lint`, and `npm run build` all pass.
- All manual checklist flows verified.
- No secrets in `git status`; `.env.local` remains untracked.
- Commit created on `feat/phase-2-structure`.
- Ready to merge into `main` and proceed to **Phase 3: Community & Curation Scale**.
