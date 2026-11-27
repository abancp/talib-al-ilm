# Plan — Phase 1: MVP (Core Learning Loop)

**Branch:** `feat/phase-1-mvp`  
**Requirements:** [requirements.md](file:///home/abancp/Projects/Ilm/specs/2026-11-27-phase-1-mvp/requirements.md)

---

## Task Group 1: Dependencies, Query Provider & Auth
1. Install `@tanstack/react-query` and a safe Markdown renderer (`react-markdown` or `marked` + `isomorphic-dompurify`).
2. Add `components/QueryProvider.tsx` and wire it in `app/[locale]/layout.tsx`.
3. Implement Supabase Auth session refresh in `middleware.ts` (preserving `next-intl` locale routing) and create `/auth/callback/route.ts` for Google OAuth + Magic Link PKCE exchange.
4. Build `/sign-in` page (Google Sign-In + Email Magic Link form) and update the header navigation with Sign In / User menu + Sign Out.
5. Add server helper `lib/auth.ts` (`getCurrentUser()`, `requireCurator()`) reading `profiles.role`.

## Task Group 2: Admin YouTube Playlist Importer & Course Editor
1. Create `lib/youtube/client.ts` to parse playlist IDs from YouTube URLs, call `playlistItems.list` (paginated) and `videos.list` (durations), and parse ISO 8601 durations (`PT1H2M3S` → seconds).
2. Create Zod-validated server route `app/api/import-playlist/route.ts` (curator/admin only, uses `SUPABASE_SERVICE_ROLE_KEY` + `YOUTUBE_API_KEY`) to insert/upsert `courses` and `course_items`.
3. Build `/admin` dashboard and `/admin/courses/new` + `/admin/courses/[id]` editor:
   - Paste YouTube playlist URL → preview/import items.
   - Select Subject, Level, Language (`en`/`ml`/`ar`), Format, Tags, Scholar (with quick-add), Book (with quick-add), and Status (`draft`/`published`/`archived`).

## Task Group 3: Course Catalog & Detail Page
1. Build `/courses` catalog page calling `search_courses` RPC with URL-synced search query (`q`) and filters (Subject, Level, Content Language, Tag).
2. Build `components/CourseCard.tsx` displaying scholar, book, level, language badge, item count, and formatted duration with `dir="auto"` and script-aware typography.
3. Build server-rendered `/courses/[slug]` page:
   - Full attribution header (Scholar, Book, Subject, Level, Language, original YouTube playlist link).
   - Non-ruling educational disclaimer per `specs/mission.md`.
   - Ordered lesson list (`course_items`) with durations and Enroll / Continue Learning CTA.

## Task Group 4: Embedded YouTube Player & Progress Tracking
1. Build `components/YouTubePlayer.tsx` wrapping the YouTube IFrame Player API with `seekTo()`, `getCurrentTime()`, `getDuration()`, and state-change listeners.
2. Build `/learn/[slug]` page (authenticated; auto-enrolls or resumes from `enrollments.last_item_id` and `last_position_sec`).
3. Implement periodic position saving (`save_position` RPC every 20s + on pause/item switch) and completion toggling (`set_item_progress` RPC at ≥90% watched or manual checkbox).
4. Display live course progress bar/percentage (`completed_item_ids.length / item_count`) and lesson sidebar.

## Task Group 5: Private Timestamped Notes
1. Build `components/NotesPanel.tsx` beside the player on `/learn/[slug]`:
   - Markdown `<textarea>` (10,000 char limit) + sanitized live preview tab.
   - "Capture timestamp" button reading current player seconds and formatting `[mm:ss]`.
   - List of notes for the current lesson/course with clickable timestamp chips that call `player.seekTo(timestamp_sec)`.
   - Create, edit, and delete mutations via Supabase client + TanStack Query invalidation.
2. Update Home page (`app/[locale]/page.tsx`) to link to `/courses` and show a featured/latest published courses preview.
