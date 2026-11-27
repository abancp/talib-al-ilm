# Handover — Phase 2: Structure & Discovery

> Generated: 2026-11-27 · For the incoming agent taking over after Phase 2 implementation.
> Read this file together with the original [HANDOVER.md](./HANDOVER.md).
> Completion review: [specs/2026-11-27-phase-2-structure/completion.md](./specs/2026-11-27-phase-2-structure/completion.md).

---

## 1. Current State

| Item | Status |
|---|---|
| Branch | `feat/phase-2-structure` |
| Phase 2 code | ✅ Implemented |
| Spec docs | ✅ `specs/2026-11-27-phase-2-structure/` |
| TypeScript | ✅ `npx tsc --noEmit` passes |
| ESLint | ✅ `npm run lint` passes |
| Production build | ✅ `npm run build` passes |
| Migrations `0006`–`0008` | ⚠️ Created but **not yet applied** in Supabase |
| Manual E2E testing | ⚠️ Not yet performed |
| Commit | ✅ Checkpoint commit on `feat/phase-2-structure` |
| Merge to `main` | ⚠️ Pending review + manual testing |

**Next action for the incoming agent:** ask the user to run migrations
`0006`–`0008` in the Supabase SQL Editor, then work through the manual checklist in
`specs/2026-11-27-phase-2-structure/validation.md` before merging.

---

## 2. What Was Built

### 2.1 My Learning Dashboard (`/me`)
- Authenticated dashboard with **In Progress** and **Completed** sections.
- Cards show subject/level, progress bar, completed lesson count, last-watched
  lesson, and Continue/Review CTA.
- In Progress ordered by `enrollments.updated_at DESC`; Completed by
  `completed_at DESC`.
- Home page **Continue Learning** strip above Latest Courses for signed-in users
  only (up to 3 in-progress courses).

Key files:
- `app/[locale]/me/page.tsx`
- `components/LearningCourseCard.tsx`
- `components/ProgressBar.tsx`
- `lib/learning.ts`
- `app/[locale]/page.tsx` (updated)

### 2.2 Scholars, Books & Tags
- `/scholars` directory with published-course counts, bio excerpt, channel link.
- `/scholars/[slug]` with bio, curator notes, channel link, published courses
  grouped by attribution role, and related kitabs.
- `/books` directory with subject, author, description, and published-course
  count.
- `/books/[slug]` with multilingual titles, description, author, subject, and
  published courses grouped by format.
- `/tags` directory and `/tags/[slug]` public pages with descriptions and
  published courses.
- Draft courses are explicitly filtered out of all public pages.

Key files:
- `app/[locale]/scholars/page.tsx`
- `app/[locale]/scholars/[slug]/page.tsx`
- `app/[locale]/books/page.tsx`
- `app/[locale]/books/[slug]/page.tsx`
- `app/[locale]/tags/page.tsx`
- `app/[locale]/tags/[slug]/page.tsx`
- `lib/catalog.ts` (shared course-card enrichment)
- `components/EmptyState.tsx`

### 2.3 Learning Tracks
- `/tracks` lists published tracks with subject, course count, and aggregate
  progress for signed-in users.
- `/tracks/[slug]` renders an ordered ladder by `LEVEL_ORDER` then
  `track_courses.position`.
- Aggregate progress = completed courses / total courses.
- **Next up** highlights the first incomplete course; no auto-redirect.
- Curators can preview draft tracks; public users cannot.
- Admin builder:
  - `/admin/tracks` list
  - `/admin/tracks/new` create
  - `/admin/tracks/[id]` edit metadata + add/remove courses, assign level,
    reorder with up/down buttons.
- API routes use the user RLS session client; no service-role key.

Key files:
- `app/[locale]/tracks/page.tsx`
- `app/[locale]/tracks/[slug]/page.tsx`
- `app/[locale]/admin/tracks/page.tsx`
- `app/[locale]/admin/tracks/new/page.tsx`
- `app/[locale]/admin/tracks/[id]/page.tsx`
- `components/admin/TrackForm.tsx`
- `components/admin/TrackCoursesEditor.tsx`
- `app/api/admin/tracks/route.ts`
- `app/api/admin/tracks/[id]/route.ts`
- `app/api/admin/tracks/[id]/courses/route.ts`

### 2.4 Curator Taxonomy Manager
- Separate admin routes:
  - `/admin/subjects`
  - `/admin/scholars`
  - `/admin/books`
  - `/admin/tags`
- Full create, edit, and hard delete for each type.
- Delete is guarded by in-use checks:
  - Subject → courses, books, tracks
  - Scholar → `course_scholars`, `courses.scholar_id`
  - Book → courses
  - Tag → `course_tags`
- Returns HTTP `409` with a readable message when deletion is blocked.
- New descriptive fields are editable:
  - `subjects.description`
  - `scholars.bio` (existing) + `scholars.notes` (new)
  - `books.description`
  - `tags.description`
- Existing quick-add `POST /api/admin/taxonomy` contract used by
  `CourseImportForm` is preserved.
- Selecting a kitab on a course automatically adds its `books.author` as an
  `Author` scholar attribution, reusing an existing scholar record when present.
  See `lib/book-author.ts`.

Key files:
- `app/[locale]/admin/subjects/page.tsx`
- `app/[locale]/admin/scholars/page.tsx`
- `app/[locale]/admin/books/page.tsx`
- `app/[locale]/admin/tags/page.tsx`
- `components/admin/TaxonomyManager.tsx`
- `components/admin/AdminNav.tsx`
- `app/api/admin/taxonomy/route.ts` (extended with PATCH + DELETE)

### Navigation & Copy
- Header nav now includes Home, Courses, Tracks, Scholars, Books, Tags, and
  My Learning (the last only when signed in).
- `messages/en.json`, `messages/ml.json`, and `messages/ar.json` have the new
  nav keys. UI remains English-only; no locale switcher was added.

### 2.5 Follow-up Course UX Fixes
- Course thumbnails use `courses.cover_url`, upgrade YouTube URLs to
  `maxresdefault.jpg` with `sddefault.jpg`/`hqdefault.jpg` fallback, and crop 16:9.
- Admin thumbnail upload targets the public `course-thumbnails` bucket at
  `courses/{course_id}/thumbnail` (5 MB, JPG/PNG/WebP, curator/admin write).
- YouTube player keeps its native time bar with a 3px inset white outline.
- Course detail is two-column on `lg+` with a narrower sticky Lessons sidebar;
  the global container is `max-w-7xl`.
- Keyless playlist import parses both legacy `playlistVideoRenderer` and current
  `lockupViewModel` items. Verified with the user's 10-video playlist.
- Watch progress uses the furthest position per lesson. The player reports its
  real duration immediately and `0008` persists repairs for zero-duration
  legacy lessons.
- All site-owned scrollbars follow the light/dark tokens: rounded thumb, gold
  hover, green active, and stable document gutter.

Key files:
- `lib/youtube/client.ts`
- `components/CourseThumbnail.tsx`
- `components/YouTubePlayer.tsx`
- `components/LearnWorkspace.tsx`
- `components/admin/CourseEditForm.tsx`
- `lib/book-author.ts`
- `lib/progress.ts`
- `styles/tokens.css`, `app/globals.css`

---

## 3. Database Migration — MUST RUN

New files:

```
supabase/migrations/0006_phase2_discovery.sql
supabase/migrations/0007_course_thumbnail_storage.sql
supabase/migrations/0008_item_progress.sql
```

`0006` adds:

- `subjects.description text`
- `scholars.notes text`
- `books.description text`
- `tags.description text`
- `tracks.updated_at timestamptz not null default now()` + `tracks_touch` trigger
- Indexes:
  - `courses (book_id)` where not null
  - `courses (scholar_id)` where not null
  - `courses (subject_id)`
  - `tracks (status, position)`
  - `track_courses (course_id)`

`0007` creates the public `course-thumbnails` storage bucket with curator-only
insert/update/delete policies and public read. It is required for the
**Upload image** control in the course editor.

`0008` adds `item_progress` (per-lesson last/furthest YouTube position) and
replaces `save_position()` so each lesson resumes where the user stopped. The
function also accepts an optional fourth `p_duration` argument and repairs a
zero duration in the same call, so no second RPC is needed. Course progress
bars use the furthest watched position per lesson, while `completed_item_ids`
still marks a course as finished.

**Supabase free-tier optimisation:** the player paints progress locally every
3 seconds, but Supabase writes are throttled to at most one per 30 seconds (or
a 15-second forward jump), plus forced saves on pause, lesson switch, and
unmount. Identical positions are skipped entirely, and the enrollment row is
only touched when the resume point moves. Typical usage is ~2 writes/minute
per active student instead of 6.

**Tell the user:**

> Open the Supabase SQL Editor for `ebslogebzcimrfsobxwi`, paste
> `supabase/migrations/0006_phase2_discovery.sql`, then
> `supabase/migrations/0007_course_thumbnail_storage.sql`, then
> `supabase/migrations/0008_item_progress.sql`, then
> `supabase/migrations/0008_item_progress.sql`, and run them in that
> order after `0001`–`0005`.

Without `0006`, the admin tracks list will fail because it orders by
`tracks.updated_at`, and the new taxonomy description/notes fields will not
exist. Without `0007`, thumbnail uploads will be rejected by Storage RLS.
Without `0008`, lesson resume positions and watch-based progress bars will not
work, and observed durations will not be persisted.

---

## 4. Quality Gates — Already Passing

Run from `/home/abancp/Projects/Ilm`:

```bash
npx tsc --noEmit
npm run lint
npm run build
```

All three passed on 2026-11-27. Build output included all new routes:

```
/[locale]/me
/[locale]/scholars
/[locale]/scholars/[slug]
/[locale]/books
/[locale]/books/[slug]
/[locale]/tags
/[locale]/tags/[slug]
/[locale]/tracks
/[locale]/tracks/[slug]
/[locale]/admin/tracks
/[locale]/admin/tracks/new
/[locale]/admin/tracks/[id]
/[locale]/admin/subjects
/[locale]/admin/scholars
/[locale]/admin/books
/[locale]/admin/tags
/api/admin/tracks
/api/admin/tracks/[id]
/api/admin/tracks/[id]/courses
/api/admin/taxonomy
```

CSS logical-property audit also passed:

```bash
grep -RInE "(margin|padding|border)-(left|right)|text-(left|right)|\b(left|right)-[0-9]" app components lib
# no matches
```

---

## 5. Known Caveats / Risks

1. **No manual E2E testing yet.** All validation so far is compile/lint/build.
   The checklist in `specs/2026-11-27-phase-2-structure/validation.md` is the
   source of truth for manual verification.
2. **`0006`–`0008` are additive but required.** Apply them before testing admin
   tracks, taxonomy descriptions, thumbnails, resume positions, or duration repair.
3. **Build warning:** Next.js prints a pre-existing deprecation warning about
   the `middleware` file convention (`proxy` replacement). This was not
   introduced by Phase 2 and does not fail the build.
4. **Supabase env missing:** `createClient()` throws if
   `NEXT_PUBLIC_SUPABASE_URL` / publishable key are missing. `.env.local` exists
   in the project root; do not commit it.
5. **Taxonomy delete guard uses counts.** It checks references before deleting
   and returns 409. There is a small race window between the count and delete;
   acceptable for a curator-only admin tool.
6. **Track course save strategy:** upserts the submitted rows first, then
   deletes omitted rows. This avoids losing existing rows if a later step fails.
7. **Track order semantics:** public ladders sort by `LEVEL_ORDER` first, then
   `position`. The admin editor lets curators reorder across levels, but the
   public page will still group by level. This matches the agreed design.
8. **No service-role client is used.** All mutations rely on RLS and the user's
   session.
9. **No locale switcher** and no `ml`/`ar` additions to routing. UI is English.
10. **Tags have public pages** in this phase, as requested. They are reachable
    from the header nav and `/tags`.

---

## 6. Manual Validation Checklist

Run after applying `0006`–`0008`. The full checklist with follow-up items is in
`specs/2026-11-27-phase-2-structure/validation.md`.

### Dashboard
- [ ] Sign in with an enrollment → `/me` shows In Progress and Completed.
- [ ] Progress percentages are watch-based: furthest lesson position / lesson
       duration, with completed lessons counted as fully watched.
- [ ] Continue → `/learn/[slug]` resumes correctly.
- [ ] Signed out → `/me` redirects to `/sign-in`.
- [ ] Signed in with in-progress courses → home strip appears above Latest
      Courses.
- [ ] Signed out → no home strip.

### Scholars / Books / Tags
- [ ] `/scholars` lists scholars with course counts.
- [ ] Scholar detail shows bio, notes, channel link, role-grouped courses,
      related kitabs.
- [ ] `/books` lists books with subject/author/description/count.
- [ ] Book detail groups published courses by format.
- [ ] `/tags` lists descriptions and counts; tag detail lists published courses.
- [ ] Draft courses never appear publicly.
- [ ] Unknown slugs → 404.

### Tracks
- [ ] Curator creates a track with 3+ courses.
- [ ] Up/down reorder persists after save/reload.
- [ ] Publish → appears at `/tracks`.
- [ ] Ladder is ordered by level then position.
- [ ] Student progress and per-course completion appear.
- [ ] Completing a course moves Next Up.
- [ ] No auto-redirect.
- [ ] Draft track hidden from students, visible to curators.

### Taxonomy
- [ ] Create/edit/delete works on all four admin routes.
- [ ] Descriptions/notes persist and appear publicly.
- [ ] Deleting a referenced subject/scholar/book/tag is blocked with a clear
      message.
- [ ] Deleting an unused record succeeds.
- [ ] Quick-add still works inside `/admin/courses/new`.
- [ ] Non-curator cannot access `/admin/*`.

### Accessibility & Typography
- [ ] Keyboard focus visible on new links/buttons/inputs.
- [ ] Progress bars expose `role="progressbar"` and valid `aria-valuenow`.
- [ ] Arabic/Malayalam names render without clipping.
- [ ] Dark mode remains legible.

---

## 7. User Decisions Captured in This Phase

| Topic | Decision |
|---|---|
| Dashboard layout | Cards with progress bars |
| Home strip | Above Latest Courses; signed-in only |
| Scholar page | Bio + notes + channel + courses by role + related kitabs |
| Book grouping | Group by format |
| Tags | Public `/tags` and `/tags/[slug]` pages |
| Track progression | Progress + Next Up; no auto-redirect |
| Track builder | Metadata form + up/down reorder |
| Taxonomy admin | Separate routes, full CRUD, hard delete with in-use guard |
| Database | New migrations `0006`–`0008`; user runs them manually |
| Data access | User RLS session client; no service role |

---

## 8. Next Steps

1. **Apply `0006`–`0008`** in the Supabase SQL Editor.
2. **Run the manual checklist** in `specs/2026-11-27-phase-2-structure/validation.md`.
3. Fix any issues found, then re-run:
   ```bash
   npx tsc --noEmit && npm run lint && npm run build
   ```
4. **Merge** `feat/phase-2-structure` into `main`.
5. Update `HANDOVER.md` phase progress to mark Phase 2 complete.
6. Proceed to **Phase 3: Community & Curation Scale**:
   - Bookmarks
   - Shared/public notes
   - Suggestions & reports
   - Scheduled keep-alive and weekly sync jobs

---

## 9. Phase Completion Check

- ✅ All four Phase 2 sub-features and all follow-up fixes are implemented.
- ✅ Quality gates and CSS logical-property audit pass.
- ⚠️ `0006`–`0008` must be applied by the user in Supabase.
- ⚠️ Manual E2E checklist must be completed before merge.
- ⚠️ Merge to `main` is still pending.

Full review: [specs/2026-11-27-phase-2-structure/completion.md](./specs/2026-11-27-phase-2-structure/completion.md).

---

## 10. Useful Commands

```bash
cd /home/abancp/Projects/Ilm
git status
git branch
npm run dev          # http://localhost:3000
npx tsc --noEmit
npm run lint
npm run build
```

Make yourself admin after sign-up:

```sql
-- Supabase SQL Editor
UPDATE profiles SET role = 'admin' WHERE id = '<your-user-uuid>';
```

---

## 11. Non-Negotiables (Do Not Regress)

- English-only UI; no locale switcher; `locales: ['en']`.
- CSS logical properties only (`padding-inline`, `margin-inline`,
  `border-inline-start`; no `margin-left/right`, etc.).
- No YouTube API key; use `lib/youtube/client.ts` keyless helpers.
- No `SUPABASE_SERVICE_ROLE_KEY`; use the user's RLS session client.
- `npx tsc --noEmit && npm run lint && npm run build` must all pass before
  calling work done.
- Each phase gets its own branch; commit before moving on.
- Ask clarifying questions before writing spec files for the next phase.
