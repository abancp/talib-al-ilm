# Requirements — Phase 2: Structure & Discovery

**Branch:** `feat/phase-2-structure`
**Roadmap Reference:** Phase 2 (2.1 – 2.4) in [roadmap.md](../roadmap.md)
**Guiding Specs:** [mission.md](../mission.md), [tech-stack.md](../tech-stack.md)

---

## 1. Scope

Deliver the structured discovery layer: a personal learning dashboard, public scholar/book/tag directories, ordered learning tracks with progress, and a full curator taxonomy manager.

### In Scope

1. **My Learning Dashboard (2.1)**
   - Authenticated `/me` page with **In Progress** and **Completed** course sections.
   - Cards include course title, subject/level, progress bar, completed lesson count, last-watched lesson, and a Continue/Review CTA.
   - In Progress ordered by `enrollments.updated_at DESC`; Completed ordered by `completed_at DESC`.
   - **Continue Learning** strip on the home page above Latest Courses, showing up to 3 in-progress courses for signed-in users only.
2. **Scholars & Books (2.2)**
   - `/scholars` directory and `/scholars/[slug]` detail page.
   - Scholar detail: bio, curator notes, channel link, published courses grouped by attribution role, related kitabs.
   - `/books` directory and `/books/[slug]` detail page.
   - Book detail: multilingual titles, author, description, subject, published courses grouped by format.
   - `/tags` directory and `/tags/[slug]` detail page with tag descriptions and published courses.
   - Draft courses are never shown publicly.
3. **Learning Tracks (2.3)**
   - `/tracks` directory and `/tracks/[slug]` ordered ladder.
   - Ladder ordered by `LEVEL_ORDER` then `track_courses.position`.
   - Aggregate track progress = completed courses / total courses.
   - "Next up" highlights the first incomplete course; no automatic redirect.
   - Admin track builder at `/admin/tracks`, `/admin/tracks/new`, `/admin/tracks/[id]`.
   - Add/remove courses, assign level, reorder with up/down controls.
4. **Curator Taxonomy Manager (2.4)**
   - Separate admin routes: `/admin/subjects`, `/admin/scholars`, `/admin/books`, `/admin/tags`.
   - Full create, edit, and hard delete for each type.
   - Delete is blocked when the record is referenced by a course, book, or track, with a clear message.
   - Editable descriptions:
     - `subjects.description`
     - `scholars.bio` (existing) and `scholars.notes` (new)
     - `books.description`
     - `tags.description`
5. **Schema Migrations**
   - `0006_phase2_discovery.sql` — nullable description/notes columns, `tracks.updated_at`, supporting indexes.
   - `0007_course_thumbnail_storage.sql` — public `course-thumbnails` bucket and curator write policies.
   - `0008_item_progress.sql` — per-lesson watch positions and updated `save_position()`.
   - All migrations are executed manually by the user in the Supabase SQL Editor.
6. **Follow-up Course UX & Discovery Fixes**
   - Selecting a kitab on a course automatically adds its `books.author` as an `Author` scholar attribution, reusing an existing scholar when present.
   - Keyless playlist import supports YouTube's current `lockupViewModel` items, with durations parsed from thumbnail badges.
   - Course progress uses furthest watched seconds per lesson; the YouTube player reports its real duration so zero-duration legacy lessons update live and are repaired for later loads.
   - All site-owned scroll containers use themed scrollbars that follow the light/dark palette.

### Out of Scope
- Bookmarks, note sharing/moderation, suggestions, reports, scheduled sync (Phase 3).
- Streaks, badges, exports, PWA/offline (Phase 4).
- Auto-advancing students through a track.
- Public author pages or a `books.author` foreign key (`books.author` remains free text). Auto-attribution creates/reuses a scholar only for course attribution.
- Locale switcher or non-English UI chrome.

---

## 2. Key Decisions

| Topic | Decision |
|---|---|
| Dashboard layout | Responsive cards with progress bars for both In Progress and Completed |
| Home strip placement | Above Latest Courses; hidden for signed-out visitors |
| Scholar page | Bio + notes + channel + published courses by role + related kitabs |
| Book grouping | Group published courses by format |
| Tag pages | Public `/tags` and `/tags/[slug]` included in this phase |
| Track progression | Progress + Next Up suggestion; no auto-redirect |
| Track builder | Metadata form + ordered course list with up/down buttons |
| Taxonomy admin | Separate routes, full CRUD, hard delete with in-use guard |
| Database | Additive migrations `0006`–`0008`, no service-role usage, throttled progress writes |
| Data access | User RLS session client for all reads/writes |

---

## 3. Functional Requirements

### 3.1 `/me`
- `GET /me` requires authentication; signed-out users are redirected to `/sign-in`.
- Only the current user's enrollments are visible (enforced by RLS and explicit `user_id` filters).
- Progress percentage = watched seconds / total lesson duration, using the furthest saved position in `item_progress` per lesson and treating completed lessons as fully watched; clamped to 0–100.
- If a lesson has `duration_sec = 0`, the player reports the real YouTube duration; the live bar updates immediately and `0008` persists the repair in the same throttled call.
- A course counts as completed when `enrollments.completed_at IS NOT NULL`.
- Missing/deleted courses must not crash the page; skip or render safely.
- The page shows an empty state with a link to `/courses` when the user has no enrollments.

### 3.2 Home Continue Learning
- Rendered only when `getCurrentUser()` returns a user.
- Shows up to 3 in-progress courses, ordered by `enrollments.updated_at DESC`.
- Each item links to `/learn/[slug]`.
- If the user has no in-progress courses, the strip is omitted (not an empty box).

### 3.3 Scholar pages
- `/scholars` lists every scholar row (RLS permits public read).
- Each row shows name (English + optional Arabic/Malayalam), bio excerpt, channel link, and published-course count.
- `/scholars/[slug]` resolves by slug; unknown slug → `notFound()`.
- Courses are grouped by `course_scholars.role` using `SCHOLAR_ROLE_LABELS`.
- Related kitabs are the unique books referenced by that scholar's published courses.
- If a scholar has no published courses, show an empty state, not an error.

### 3.4 Book pages
- `/books` lists every book with subject, author, description excerpt, and published-course count.
- `/books/[slug]` resolves by slug; unknown slug → `notFound()`.
- Published courses are grouped by `course.format` in `FORMAT_LABELS` order.
- Each course card shows level and language badges.
- Books with no published courses show an empty state.

### 3.5 Tag pages
- `/tags` lists every tag with its description and published-course count.
- `/tags/[slug]` resolves by slug; unknown slug → `notFound()`.
- Shows published courses linked through `course_tags`.
- Tag labels render with `dir="auto"`.

### 3.6 Track pages
- `/tracks` lists tracks with `status = 'published'`.
- Each track shows title, subject, description excerpt, course count, and (for signed-in users) aggregate progress.
- `/tracks/[slug]` resolves by slug; draft/archived tracks are visible only to curators/admins.
- Ladder order: `LEVEL_ORDER[level]` ascending, then `position` ascending.
- A course step shows completion state for signed-in users.
- Aggregate progress = completed courses / total courses; 0% when the track has no courses.
- "Next up" is the first course with `completed_at IS NULL`; if all are complete, show a track-complete message.
- No automatic navigation occurs.

### 3.7 Admin track builder
- `/admin/tracks` requires curator/admin.
- Create form fields: title, slug (auto-generated, editable), description, subject, status, cover URL (optional).
- Track course editor:
  - Add a published or draft course.
  - Assign a level per track-course.
  - Reorder with up/down buttons.
  - Remove a course.
  - Save persists the full ordered list.
- Duplicate course in the same track is prevented by the `(track_id, course_id)` primary key.
- Track status controls public visibility.

### 3.8 Taxonomy manager
- `/admin/subjects`, `/admin/scholars`, `/admin/books`, `/admin/tags` require curator/admin.
- Create, edit, and delete are available for each type.
- Slug is auto-generated on create and editable on update; uniqueness violations return a clear error.
- Required fields:
  - Subject: `name_en`
  - Scholar: `name_en`
  - Book: `title_en`
  - Tag: `label_en`
- Optional fields:
  - Subject: `name_ml`, `name_ar`, `description`, `position`
  - Scholar: `name_ml`, `name_ar`, `bio`, `notes`, `channel_url`
  - Book: `title_ml`, `title_ar`, `author`, `original_language`, `subject_id`, `description`
  - Tag: `label_ml`, `label_ar`, `description`
- Delete guard messages must name the blocking relationship (e.g. "This scholar is assigned to 2 courses.").
- The existing quick-add `POST` contract used by `CourseImportForm` must keep working.

### 3.9 Kitab author auto-attribution
- On course create (playlist import) and course edit, selecting a book with `books.author` set ensures a scholar with that name exists.
- An existing scholar matching the author name is reused case-insensitively; a new scholar is created only when none matches.
- A `course_scholars` row with role `author` is added for that scholar; an existing attribution is not duplicated.
- When no book is selected or the book has no author, no attribution is added.

### 3.10 Keyless playlist import
- `fetchPlaylistKeyless()` reads `ytInitialData` without a YouTube API key.
- Both the legacy `playlistVideoRenderer` and current `lockupViewModel` item shapes are supported.
- `lockupViewModel` video IDs come from `contentId`, titles from `lockupMetadataViewModel`, and durations from thumbnail badge text such as `1:19:32`.

### 3.11 Watch-based progress
- The YouTube player saves the furthest watched position per lesson and resumes from the last position.
- Player polling runs every 3 seconds for local UI only; Supabase writes are throttled to at most one per 30 seconds (or a 15-second jump), plus forced saves on pause, lesson switch, and unmount.
- The real duration reported by the player overrides a stored zero duration in the current session and is persisted through the same throttled `save_position()` call when `0008` is applied.
- Unchanged positions do not write at all, keeping the free-tier database write count low.
- Course, dashboard, and track progress bars use the same watch-derived calculation.

### 3.12 Themed scrollbars
- Site-owned scroll containers use `scrollbar-color` (Firefox) and `::-webkit-scrollbar` pseudos (Chromium/Safari).
- Track, thumb, hover, and active colors come from light/dark theme tokens; hover uses gold and active uses green.
- `scrollbar-gutter: stable` prevents layout shift on the document scrollbar.
- CSS uses logical properties only; no physical `left`/`right` offset or spacing properties.

---

## 4. Non-Functional Requirements

- **English-only UI.** No locale switcher; no `ml`/`ar` additions to the routing locales.
- **Content typography.** All course/scholar/book/tag text uses `dir="auto"`, `lang` where known, and existing script font classes.
- **CSS logical properties only.** No `margin-left/right`, `padding-left/right`, `border-left/right`, `text-left/right`, or physical `left/right` positioning.
- **Accessibility.**
  - Progress bars expose `role="progressbar"`, `aria-valuemin`, `aria-valuemax`, `aria-valuenow`, and an accessible label.
  - All form controls have labels.
  - Focus states are visible.
  - Color contrast meets the existing token palette.
- **Resilience.** Public pages must degrade gracefully if Supabase is unreachable (empty state rather than a crash), matching the existing catalog page pattern.
- **Security.** No `SUPABASE_SERVICE_ROLE_KEY`; all mutations use the user session client and RLS.
- **Quality gates.** `npx tsc --noEmit`, `npm run lint`, and `npm run build` must all exit 0.

---

## 5. Acceptance Criteria Summary

1. A signed-in student sees their in-progress and completed courses at `/me`, with correct progress percentages and resume links.
2. The home page shows up to three in-progress courses above Latest Courses; signed-out visitors see none.
3. Every scholar, book, and tag has a working directory and detail page, with published courses grouped correctly.
4. Every published track renders an ordered ladder with aggregate progress and a Next Up marker.
5. Curators can create, edit, reorder, and publish tracks from `/admin/tracks`.
6. Curators can create, edit, and delete subjects/scholars/books/tags from four separate admin routes, with in-use deletion blocked.
7. `0006`–`0008` apply cleanly in order after `0001`–`0005` and are documented for manual execution.
8. All quality gates pass.
9. Selecting a kitab adds its author as an `Author` attribution without duplicating an already-registered scholar.
10. A current-format YouTube playlist imports all public videos with correct durations and no API key.
11. Moving the YouTube time bar and waiting updates the course progress bar, including for lessons imported with `duration_sec = 0`.
12. Scrollbars in both themes follow the palette, with gold hover and green active states.
