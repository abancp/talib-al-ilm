# Validation — Phase 1: MVP (Core Learning Loop)

**Branch:** `feat/phase-1-mvp`  
**Merge Target:** `main`

---

## 1. Automated Checks (Must Pass)

Run from the project root after the final edit:

1. **TypeScript check:**
   ```bash
   npx tsc --noEmit
   ```
   - Exits `0` with zero type errors.
2. **Lint check:**
   ```bash
   npm run lint
   ```
   - Exits `0` with zero ESLint errors.
3. **Production build:**
   ```bash
   npm run build
   ```
   - Exits `0`; all routes (`/courses`, `/courses/[slug]`, `/learn/[slug]`, `/admin`, `/sign-in`, `/api/import-playlist`) compile cleanly.

---

## 2. End-to-End Manual Checklist

Verify against a connected Supabase project (with Phase 0 migrations applied) and a valid `YOUTUBE_API_KEY`:

1. **Auth & Roles**
   - Sign in via Email Magic Link or Google OAuth → `profiles` row is created automatically.
   - Non-curator user visiting `/admin` is redirected or denied; user with `role = 'admin'` or `'curator'` can access `/admin`.
2. **Playlist Import & Publishing**
   - Paste a real YouTube playlist URL in `/admin` → `courses` and `course_items` are populated with accurate titles, positions, and durations.
   - Publish the course → it appears in `/courses` catalog; `draft` courses remain hidden from visitors.
3. **Catalog, Search & Typography**
   - Filter by Subject, Level, Language, and Tag; search by English, Malayalam, and Arabic (including unvocalized Arabic search matching vocalized titles).
   - Verify Malayalam and Arabic course/lesson titles render cleanly with `dir="auto"` and no clipped diacritics or conjuncts.
4. **Player, Resume & Progress**
   - Open `/learn/[slug]` → video loads in YouTube IFrame Player.
   - Scrub/play for >20s, pause, reload page → player resumes at saved `last_item_id` and `last_position_sec`.
   - Toggle lesson completion or watch past 90% → `completed_item_ids` updates and progress percentage reflects the change.
5. **Private Timestamped Notes**
   - Create a Markdown note with a captured timestamp (including Arabic/Malayalam text).
   - Click the timestamp chip → player seeks to that exact second.
   - Verify raw HTML tags (e.g. `<script>`, `<img onerror=...>`) are neutralized in the rendered preview.
   - Edit and delete the note; confirm another user cannot read private notes.

---

## 3. Merge Readiness

- `tsc --noEmit`, `npm run lint`, and `npm run build` all pass after the final edit.
- All 5 manual checklist flows verified.
- No secrets (`.env.local`, service role keys, YouTube API keys) in `git status`.
- Ready to merge `feat/phase-1-mvp` into `main` and proceed to **Phase 2: Structure & Discovery**.
