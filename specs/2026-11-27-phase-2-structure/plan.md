# Plan — Phase 2: Structure & Discovery

**Branch:** `feat/phase-2-structure`
**Requirements:** [requirements.md](./requirements.md)
**Validation:** [validation.md](./validation.md)
**Completion review:** [completion.md](./completion.md)

> **Implementation status:** code complete and committed on `feat/phase-2-structure`.
> Manual migration execution and end-to-end verification remain with the user.

---

## Task Group 1: Schema Migration, Types & Shared Helpers

1. Add `supabase/migrations/0006_phase2_discovery.sql`:
   - `subjects.description`, `scholars.notes`, `books.description`, `tags.description` (all nullable `text`).
   - `tracks.updated_at` + `tracks_touch` trigger (reuse `touch_updated_at()`).
   - Supporting indexes: `courses (book_id)`, `courses (scholar_id)`, `courses (subject_id)`, `tracks (status, position)`, `track_courses (course_id)`.
2. Update `lib/types/database.ts`:
   - Add new nullable fields to `Subject`, `Scholar`, `Book`, `Tag`.
   - Add `Track`, `TrackCourse`, `TrackCourseWithCourse`, `LearningCourseCard` types.
   - Add `LEVEL_ORDER` and `LEVEL_RANK` helpers for ordered ladders.
3. Add `lib/learning.ts` (server-only helpers):
   - `getLearningCourses(userId, options)` — joins `enrollments` + `courses`, computes progress %, completed lesson count, last lesson title, and filters in-progress / completed.
   - `getContinueLearning(userId, limit = 3)` — in-progress courses ordered by `enrollments.updated_at DESC`.
   - `getTrackProgress(userId, trackCourses)` — completed-course ratio and next-up course.

## Task Group 2: Shared UI Components

1. `components/ProgressBar.tsx` — accessible progress bar (`role="progressbar"`, `aria-valuenow`), tokens only, logical spacing.
2. `components/LearningCourseCard.tsx` — dashboard card: title, subject/level, progress bar, last lesson, Continue/Review CTA, completed badge.
3. `components/EmptyState.tsx` — reusable bordered empty panel.
4. `components/TrackProgress.tsx` — aggregate track progress bar with completed/total course counts.
5. Extend `components/CourseCard.tsx` only if needed; keep its existing public API stable.

## Task Group 3: My Learning Dashboard (2.1)

1. `app/[locale]/me/page.tsx` — authenticated via `requireUser(locale)`.
   - Header stats: in progress count, completed count, lessons completed.
   - **In Progress** section: cards ordered by `enrollments.updated_at DESC`.
   - **Completed** section: cards ordered by `completed_at DESC`.
   - Empty state with link to `/courses`.
2. Home page `app/[locale]/page.tsx`:
   - Load `getCurrentUser()` and `getContinueLearning(userId, 3)`.
   - Render a **Continue Learning** strip above **Latest Courses** for signed-in users only.
   - Signed-out visitors see no strip.
3. Add `/me` link to header navigation (`nav.myLearning` already exists in `messages/en.json`).

## Task Group 4: Scholars & Books (2.2)

1. `/scholars` — list all scholars with published-course counts, bio excerpt, channel link.
2. `/scholars/[slug]` — bio + notes, channel link, published courses grouped by attribution role, related kitabs (deduplicated from `course.book_id`).
3. `/books` — list all books with subject, author, description excerpt, and published-course count.
4. `/books/[slug]` — title in all available languages, author, description, subject, and published courses grouped by format (`sharh`, `lecture_series`, `qna`, `short_course`, `khutbah_series`).
5. `/tags` — public tag directory with descriptions and published-course counts.
6. `/tags/[slug]` — published courses carrying that tag.
7. Update header navigation: Home, Courses, Tracks, Scholars, Books, My Learning.

## Task Group 5: Learning Tracks (2.3)

1. `/tracks` — published tracks with subject, course count, aggregate progress for signed-in users.
2. `/tracks/[slug]`:
   - Ordered ladder sorted by `LEVEL_ORDER` then `track_courses.position`.
   - Each step shows course card, level badge, completion state.
   - Aggregate progress bar (`completed courses / total courses`).
   - **Next up** highlight on the first incomplete course; no auto-redirect.
   - Curators can preview draft tracks; the public sees published only.
3. Admin:
   - `/admin/tracks` — list all tracks with status, subject, course count, edit/new actions.
   - `/admin/tracks/new` — create form.
   - `/admin/tracks/[id]` — edit metadata + `TrackCoursesEditor` (add course, choose level, up/down reorder, remove).
4. API routes:
   - `POST /api/admin/tracks` — create track.
   - `PATCH /api/admin/tracks/[id]` — update track metadata.
   - `PATCH /api/admin/tracks/[id]/courses` — replace ordered course list (upsert then remove omitted rows, avoiding data loss on partial failure).
   - All routes use the user's RLS session client; no service role key.

## Task Group 6: Curator Taxonomy Manager (2.4)

1. Separate admin routes, each guarded by `requireCurator(locale)`:
   - `/admin/subjects`
   - `/admin/scholars`
   - `/admin/books`
   - `/admin/tags`
2. Shared client component `components/admin/TaxonomyManager.tsx`:
   - Table/list of records.
   - Create form with per-kind field definitions.
   - Inline edit form per row.
   - Delete with confirmation and clear in-use error message.
3. Extend `app/api/admin/taxonomy/route.ts`:
   - Keep existing `POST` quick-add contract used by `CourseImportForm`.
   - Add `PATCH` (update by `kind` + `id`) and `DELETE` (guarded by `kind` + `id`).
   - In-use checks:
     - Subject: `courses.subject_id`, `books.subject_id`, `tracks.subject_id`.
     - Scholar: `course_scholars.scholar_id`, `courses.scholar_id`.
     - Book: `courses.book_id`.
     - Tag: `course_tags.tag_id`.
   - Return `409` with a human-readable reason when deletion is blocked.
4. Admin dashboard `/admin`: add navigation cards/links for Courses, Tracks, Subjects, Scholars, Books, Tags.

## Task Group 7: Copy, Accessibility & Quality Gates

1. Add `nav.scholars`, `nav.books` to `messages/en.json` (and mirror keys in `ml.json` / `ar.json` for content-completeness, even though UI is English-only).
2. Verify:
   - All user/Arabic/Malayalam content uses `dir="auto"` and script-aware fonts.
   - No `margin-left/right`, `padding-left/right`, `border-left/right`, `text-left/right`, or `left/right` positioning.
   - Progress bars have accessible names and values.
   - Links and buttons have visible focus states.
3. Run `npx tsc --noEmit && npm run lint && npm run build`.
4. Commit on `feat/phase-2-structure` with a phase summary.
5. Tell the user to run `supabase/migrations/0006_phase2_discovery.sql`, `0007_course_thumbnail_storage.sql`, `0008_item_progress.sql`, and `0009_report_item_duration.sql` in order in the Supabase SQL Editor.

## Task Group 8: Follow-up Fixes (completed)

1. **Kitab author attribution** — `lib/book-author.ts` plus a curator-only route used by both import and edit flows; reuse existing scholar by case-insensitive `name_en` match; add role `author` only once. Key the attribution editor by assigned scholars so the new chip appears after save.
2. **Keyless playlist parser** — support `lockupViewModel` in `lib/youtube/client.ts`; parse `contentId`, metadata title, and duration badge text; keep legacy `playlistVideoRenderer` support. Verified against the user's 10-video playlist.
3. **Watch-position progress** — `0008_item_progress.sql` + `0009_report_item_duration.sql`; `YouTubePlayer` reports real duration on ready/cue/play and polls every 10s; `LearnWorkspace` uses an immediate duration override and persists repairs via RPC.
4. **Course detail & player polish** — responsive two-column `lg+` layout, inset white player outline, high-res thumbnails with fallbacks, public `course-thumbnails` bucket and admin upload.
5. **Themed scrollbars** — tokens in `styles/tokens.css` and global scrollbar rules in `app/globals.css`; Firefox and WebKit support; stable document gutter.
6. Re-ran `npx tsc --noEmit && npm run lint && npm run build` after every follow-up; all passed.
