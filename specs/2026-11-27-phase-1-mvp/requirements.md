# Requirements — Phase 1: MVP (Core Learning Loop)

**Branch:** `feat/phase-1-mvp`  
**Roadmap Reference:** Phase 1 (1.1 – 1.6) in [roadmap.md](file:///home/abancp/Projects/Ilm/specs/roadmap.md)  
**Guiding Specs:** [mission.md](file:///home/abancp/Projects/Ilm/specs/mission.md), [tech-stack.md](file:///home/abancp/Projects/Ilm/specs/tech-stack.md)

---

## 1. Scope

Deliver the core end-to-end learning loop so curators can import structured courses from YouTube playlists and students can sign in, discover courses, watch lessons with automatic resume, track completion, and take timestamped private notes.

### In Scope
1. **Auth & Profile (1.1)**
   - Supabase Auth with Google Sign-In and Email Magic Link (no passwords).
   - Auth callback route (`/auth/callback`) and sign-in/sign-out UI.
   - Profile reading/updating (`display_name`, `ui_lang`) backed by `profiles` table.
2. **Admin Playlist Importer & Course Editor (1.2)**
   - Role-gated `/admin` workspace (accessible only to `curator` / `admin` roles via `profiles.role`).
   - Server-side `/api/import-playlist` route handler calling YouTube Data API v3 (`playlistItems.list`, `videos.list`) using `YOUTUBE_API_KEY` + `SUPABASE_SERVICE_ROLE_KEY`.
   - Course creation/editing form: assign Subject, Level, Content Language (`ml`, `en`, `ar`), Format, Scholar, Book, Tags, Cover URL, and status (`draft`, `published`, `archived`).
   - Minimal inline creation/selection of Scholars and Books during course import so curators are never blocked.
3. **Course Catalog & Search (1.3)**
   - Public `/courses` catalog page backed by `search_courses` RPC.
   - Search input (supports Arabic normalization via `normalize_ar` + trigram matching) and filters for Subject, Level, Content Language, and Tag.
   - Course cards displaying scholar, book (if any), level, language, lesson count, and total duration with proper script typography.
4. **Course Detail Page (1.4)**
   - Public, server-rendered `/courses/[slug]` page for SEO and shareability.
   - Displays full scholar/book attribution, original YouTube playlist link, educational disclaimer (non-issuance of religious rulings), ordered lesson list, total duration, and Enroll / Continue Learning CTA.
5. **Embedded Player & Progress Tracking (1.5)**
   - Authenticated `/learn/[slug]` player view using the YouTube IFrame Player API.
   - Auto-save playback position (`save_position` RPC) every 15–30 seconds and on pause.
   - Resume from `last_item_id` and `last_position_sec` on return.
   - Mark lessons complete automatically at ~90% watched or via manual toggle (`set_item_progress` RPC), updating course progress percentage.
6. **Private Timestamped Notes (1.6)**
   - Notes panel beside the player on `/learn/[slug]` using a lightweight Markdown `<textarea>` + sanitized live preview (10,000 char cap, raw HTML disallowed).
   - Capture current video timestamp with one click; clicking a saved timestamp seeks the YouTube player.
   - Edit and delete own private notes.

### Out of Scope
- Full Malayalam and Arabic translations of all MVP UI chrome (English UI is sufficient for MVP; however, **all** course titles, descriptions, scholar/book names, video titles, and notes must render with proper `lang`, `dir="auto"`, and script-specific typography from Phase 0).
- Learning Tracks, dedicated Scholars/Books directory pages, and `/me` Dashboard (Phase 2).
- Public/link-shared notes, bookmarks, suggestions, reports, and weekly sync cron (Phase 3).

---

## 2. Key Decisions & Context

- **UI Language vs. Content Typography:** The interface stays in English for MVP while supporting English, Malayalam, and Arabic content seamlessly using `lang` attributes, `dir="auto"` on user/course text, and the Phase 0 font & line-height system.
- **Zero Client YouTube Data API Calls:** All playlist metadata fetching happens server-side during curator import; students only load the YouTube IFrame Player API.
- **Client Data & Validation:** Add `@tanstack/react-query` for client-side caching/optimistic updates (progress & notes) and `zod` for all API/form validation.
- **Sanitized Markdown:** Render notes via a safe Markdown parser (e.g., `marked` or `react-markdown` without raw HTML / `rehype-raw`) so no arbitrary HTML executes.
