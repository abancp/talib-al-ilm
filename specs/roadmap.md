# Roadmap — Talab al-Ilm

Implementation is organized into **small, verifiable phases**. Each phase should leave the repository in a clean, runnable state before moving to the next.

---

## Phase 0: Foundations
*Goal: Visual identity, multilingual/RTL skeleton, and database schema are ready before any feature code.*

- **0.1 Project Scaffold**
  - Initialize Next.js (App Router, TypeScript, Tailwind CSS) with `npm`.
  - Configure ESLint, Prettier, Zod env validation, and base folder structure (`app/`, `components/`, `lib/`, `messages/`, `styles/`, `supabase/`).
- **0.2 Design Tokens & Typography**
  - Implement `styles/tokens.css` (light `#f6f3ec` and dark `#0f1713` themes, gold/green accents).
  - Configure `next/font` for English, Malayalam, and Arabic with script-specific line-height and sizing rules.
- **0.3 i18n & RTL Skeleton**
  - Set up `next-intl` with `[locale]` routing (`en`, `ml`, `ar`).
  - Set `dir="rtl"` for `ar`, verify CSS logical properties, and create initial `messages/{en,ml,ar}.json` files with locale switcher + theme toggle.
- **0.4 Database Schema, RLS & Seed Data**
  - Create versioned SQL migration files in `supabase/migrations/` for enums, helper functions (`normalize_ar`, `is_curator`, `is_admin`), tables, triggers, RPCs (`search_courses`, `set_item_progress`, `save_position`, `get_shared_note`), RLS policies, and seed `subjects` + `tags`.

---

## Phase 1: MVP (Core Learning Loop)
*Goal: A student can sign in, browse/search courses in all 3 UI languages, watch lessons with auto-resume, track progress, and take timestamped private notes. Curators can import courses from YouTube playlists.*

- **1.1 Auth & Profile**
  - Wire Supabase Auth with the current email/password flow and add sign-in/sign-out UI.
  - Auto-create `profiles` row and sync saved preferences.
  - **Not implementing now:** Google Sign-In, email magic link, and SMS sign-in.
- **1.2 Admin Playlist Importer & Course Editor**
  - Build server-side `/api/import-playlist` route using YouTube Data API v3 (`playlistItems.list`, `videos.list`).
  - Build `/admin` course creation/edit form (assign subject, level, language, format, scholar, book, tags; publish/archive).
- **1.3 Course Catalog & Search**
  - Build `/courses` catalog page using `search_courses` RPC with filters (subject, level, language, tag) and debounced search.
- **1.4 Course Detail Page**
  - Build `/courses/[slug]` displaying title, scholar, book, level, language, total duration, lesson list, and Enroll / Continue button.
- **1.5 Embedded Player & Progress Tracking**
  - Build `/learn/[slug]` with YouTube IFrame Player API.
  - Capture playback position every 15–30s and on pause (`save_position`); mark lessons complete at ~90% or via manual toggle (`set_item_progress`).
- **1.6 Private Timestamped Notes**
  - Add Markdown `<textarea>` + sanitized live preview panel beside the player.
  - Support capturing current video timestamp and clicking timestamp links to seek the player.
- **1.7 MVP Multilingual & Visual QA**
  - Complete `en.json`, `ml.json`, and `ar.json` translations for all MVP screens.
  - Verify RTL layout, font rendering, and WCAG AA contrast across all 3 locales in light and dark themes.

---

## Phase 2: Structure & Discovery
*Goal: Deliver the full structured learning experience with Learning Tracks, Scholar/Book pages, and a personal dashboard.*

- **2.1 My Learning Dashboard & Home Strip**
  - Build `/me` with In Progress, Completed, and "Continue Learning" strip on the Home page.
- **2.2 Scholars & Books Pages**
  - Build `/scholars` and `/scholars/[slug]` listing each scholar's bio, channel link, and courses.
  - Build `/books` and `/books/[slug]` grouping explanations of the same kitab across languages and levels.
- **2.3 Learning Tracks**
  - Build `/tracks` and `/tracks/[slug]` displaying ordered levels (vertical/horizontal ladder) and track-level progress.
  - Add Track builder to `/admin` (assign courses to levels and positions).
- **2.4 Curator Taxonomy Manager**
  - Add `/admin` CRUD views for Subjects, Scholars, Books, and Tags (with `en`, `ml`, `ar` labels).

---

## Phase 3: Community & Curation Scale
*Goal: Enable safe note sharing, student-driven curation, and automated link health.*

- **3.1 Bookmarks**
  - Allow students to bookmark courses, items, and notes, and view them in `/me`.
- **3.2 Shared & Public Notes**
  - Add visibility selector (`private`, `link`, `public`) on notes.
  - Implement `/notes/share/[token]` (`get_shared_note` RPC) and public notes section on course pages (`public_notes` view).
- **3.3 Suggestions & Problem Reports**
  - Build student forms for playlist suggestions and issue reports (`dead_video`, `wrong_order`, `wrong_attribution`, `other`).
  - Build curator review queues and note moderation controls in `/admin`.
- **3.4 Scheduled Jobs (Keep-Alive & Weekly Sync)**
  - Add `.github/workflows/keep-alive.yml` for daily Supabase ping.
  - Implement `/api/sync` route handler + `.github/workflows/weekly-sync.yml` to detect dead/reordered YouTube videos and flag courses for curator review.

---

## Phase 4: Retention & Notes Export
*Goal: Help students build consistent study habits and keep a private, browser-generated copy of their notes.*

- **4.1 Streaks & Weekly Goals** — Delivered.
  - Track daily study activity and configurable weekly goals.
- **4.2 Completion Badges** — Delivered.
  - Award and display completion badges for finished courses.
- **4.3 Notes Export** — Implement now.
  - Export personal notes to Markdown.
  - Save notes as PDF using a dedicated print view and the browser's print dialog.
  - Keep export fully browser-side; no upload, messaging, or server job.
- **4.4 PWA & Offline — Not implementing now**
  - Service worker, install prompt, offline caching, and offline note queue are paused.
  - No offline course outline or cached profile view is planned in this phase.

---

## Phase 5: Future Extensions (Demand-Driven)
*Goal: Features to consider after real student feedback.*

- Curator-written self-quiz review questions per course.
- **5.1 Book Library & Reader** — Implement now.
  - Curators add books with a public Google Drive PDF link, uploaded thumbnail, selected authors/translators, and linked explanation books (sharhs).
  - Students get a filterable kitab library, rich book detail pages, and a focused PDF reader view.
- Study groups with shared progress.
- **Not implementing now:** email, SMS, and push study reminders. No provider or scheduled job is planned.
- Moderated per-course discussions and public read-only API.

---

## Phase 6: UI/UX Polish, Navigation Speed & Full Responsiveness
*Goal: Eliminate route navigation lag with instant skeleton loading states and auth/query deduplication, and audit/upgrade every page for clean, responsive UI/UX across mobile, tablet, and large desktop screens.*

- **6.1 Navigation Speed & Auth/Query Optimization**
  - Wrap `getCurrentUser()` and server `createClient()` in React `cache()` to eliminate duplicate Supabase Auth calls per request.
  - Optimize `middleware.ts` so Supabase session refresh skips unnecessary auth round-trips when no auth cookie is present.
  - Add a subtle top navigation progress bar (`NavigationProgress`) for immediate feedback on every `<Link>` click.
- **6.2 Route-Level Skeleton Loading Screens**
  - Add `loading.tsx` skeleton screens across all major routes (`/`, `/courses`, `/courses/[slug]`, `/learn/[slug]`, `/me`, `/me/profile`, `/books`, `/books/[slug]`, `/books/[slug]/read`, `/scholars`, `/tracks`, `/tags`, `/admin/*`) with zero layout shift.
- **6.3 Global Navigation & Responsive Shell**
  - Upgrade mobile navigation from a small floating dropdown to an accessible, full-height slide-out mobile drawer with backdrop, escape-key close, and active-route highlighting.
  - Polish sticky header, footer, and max-width container spacing from 320px mobile up to 2xl desktop screens.
- **6.4 Page-by-Page UI & Responsive Audit**
  - Audit and refine Home, Catalog (`CatalogFilters`, `CourseCard`), Course Detail, Learn Workspace (`LearnWorkspace`, `NotesPanel`), My Learning & Profile (`ActivityHeatmap`, `ProfileCourseSwitcher`), Book Library & Reader (`BookReader`), Scholars/Tracks/Tags, and Admin (`AdminNav`, `BookManager`, forms/lists) for consistent spacing, clean hierarchy, touch targets, and zero horizontal overflow.
