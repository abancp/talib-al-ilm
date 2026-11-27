# Talab al-Ilm — Agent Handover Document

> Generated: 2026-11-27 · For the incoming agent taking over development.
> Read this file top-to-bottom before touching anything.
>
> **Phase 2 is merged into `main`.** See [HANDOVER-PHASE-2.md](./HANDOVER-PHASE-2.md)
> for its branch history and completion review.
> **Phase 3 is implemented on `feat/phase-3-community-curation`.** See
> [HANDOVER-PHASE-3.md](./HANDOVER-PHASE-3.md) and
> [specs/2026-11-27-phase-3-community-curation/validation.md](./specs/2026-11-27-phase-3-community-curation/validation.md).

---

## 1. What This Project Is

**Talab al-Ilm** is a free Islamic learning platform. Curators (admins) import YouTube lecture playlists and organise them into structured courses. Students sign up, browse courses, watch lessons with auto-resume, track progress, and write private timestamped Markdown notes.

- **Stack:** Next.js 16 (App Router, TypeScript), Tailwind CSS v4, `next-intl`, Supabase (Auth + Postgres), Vercel free tier
- **Repo:** `/home/abancp/Projects/Ilm`
- **Supabase project URL:** `https://ebslogebzcimrfsobxwi.supabase.co`

---

## 2. Environment

`.env.local` already exists in the project root. It must contain:

```
NEXT_PUBLIC_SUPABASE_URL=https://ebslogebzcimrfsobxwi.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<the publishable key>
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

> **CRITICAL:** Supabase now calls the anon key `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, **not** `NEXT_PUBLIC_SUPABASE_ANON_KEY`. The codebase reads both for backward compat but `.env.local` uses the publishable key name.

**No YouTube API key is needed.** YouTube data is fetched keyless:
- oEmbed API (`https://www.youtube.com/oembed?url=...`) for video titles
- `ytInitialData` scraping (`lib/youtube/client.ts`) for playlist contents

**No `SUPABASE_SERVICE_ROLE_KEY` needed.** Admin/curator operations use the user's RLS session client, not a service role client.

---

## 3. Git State

```
Branches:
  feat/phase-0-foundations   ← done, merged
  feat/phase-1-mvp           ← done, merged
* feat/phase-2-structure     ← CURRENT BRANCH — all phase work committed
  main                       ← ca3ccf1, merge pending

Recent log (Phase 2):
  664c664  style: theme all scrollbars with light/dark tokens
  bf4bda3  fix(progress): report real lesson durations from player
  1eff469  fix(youtube): parse new playlist lockupViewModel
  db5c9f2  feat(courses): auto-attribute kitab author as scholar
  8f714b4  feat(progress): track per-lesson YouTube watch time
  7c09690  style(course): responsive two-column detail layout
  5e2c211  style(player): add inset white outline to YouTube player
  a8f3f56  feat(courses): high-res thumbnails and admin upload
  3d44653  feat(courses): display and edit course thumbnails
  f9d5cb5  feat(phase-2): structure & discovery — dashboard, scholar/book/tag pages, tracks, taxonomy CRUD

Earlier log:
  ca3ccf1  Merge feat/phase-1-mvp into main
  12df18e  feat(phase-1): MVP — auth, admin importer, catalog, player, progress, notes, multi-scholar
  42fb808  Merge feat/phase-0-foundations into main
  74a702f  feat(phase-0): scaffold
  a8de055  docs: add IDEA.md and specs constitution
```

**You are on `feat/phase-2-structure`.** All Phase 1 work is committed and merged; all Phase 2 work is committed. The branch is merge-pending after manual validation.

---

## 4. Supabase Database — Full Schema

All migrations live in `supabase/migrations/`. They must be **run manually in Supabase SQL Editor** (no Supabase CLI). The user has confirmed `0001`–`0008` are applied. `0009` hit a view-option error on its first run and must be re-run in full, then `0010` and `0011` must be applied.

### Migrations
| File | Status |
|---|---|
| `0001_initial_schema.sql` | May or may not be applied — user must confirm |
| `0002_functions_and_views.sql` | May or may not be applied |
| `0003_rls_policies.sql` | May or may not be applied |
| `0004_seed_taxonomy.sql` | May or may not be applied |
| `0005_course_scholars.sql` | **Phase 1 — user must confirm** |
| `0006_phase2_discovery.sql` | Applied by user |
| `0007_course_thumbnail_storage.sql` | Applied by user |
| `0008_item_progress.sql` | Applied by user |
| `0009_phase3_community.sql` | **New in Phase 3 — re-run required after view-option fix** |
| `0010_full_note_collections.sql` | **New in Phase 3 — not yet applied** |
| `0011_admin_role_lookup.sql` | **New in Phase 3 — not yet applied** |

**Tell the user:** "Open the Supabase SQL Editor for `ebslogebzcimrfsobxwi` and run `0009_phase3_community.sql`, then `0010_full_note_collections.sql`, then `0011_admin_role_lookup.sql`, in that order. All three are re-runnable."

### Enums
```sql
app_role:        student | curator | admin
course_level:    foundation | beginner | intermediate | advanced | specialist
course_status:   draft | published | archived
course_format:   sharh | lecture_series | qna | short_course | khutbah_series
note_visibility: private | link | public
scholar_role:    class_by | explanation_by | author | translator   -- added in 0005
bookmark_target: course | item | note
request_status:  open | accepted | rejected | resolved
report_type:     dead_video | wrong_order | wrong_attribution | other
```

### Key Tables
- **`profiles`** — `id` (FK → `auth.users`), `display_name`, `avatar_url`, `ui_lang`, `role`
- **`subjects`** — taxonomy root; `slug`, `name_en`, `name_ml`, `name_ar`
- **`scholars`** — `slug`, `name_en`, `name_ml`, `name_ar`, `bio`, `channel_url`
- **`books`** — Islamic books (kitabs); `slug`, `title_en`/`ml`/`ar`, `author`, `original_language`, `subject_id`
- **`tags`** — `slug`, `label_en`/`ml`/`ar`
- **`courses`** — main content entity. Has `scholar_id` (kept for backward compat but `course_scholars` is the source of truth now)
- **`course_scholars`** — join table; PK `(course_id, scholar_id, role)`. Roles: `class_by`, `explanation_by`, `author`, `translator`
- **`course_items`** — individual YouTube videos in a course; `position`, `youtube_video_id`, `duration_sec`
- **`course_tags`** — join table `(course_id, tag_id)`
- **`tracks`** — ordered sets of courses (e.g., Beginner → Advanced ladder)
- **`track_courses`** — `(track_id, course_id, level, position)`
- **`enrollments`** — PK `(user_id, course_id)`; tracks `completed_item_ids`, `last_item_id`, `last_position_sec`, `completed_at`
- **`notes`** — per-lesson Markdown notes; `timestamp_sec` for video-linked notes, `share_token` for sharing
- **`bookmarks`** — `(user_id, target_type, target_id)`
- **`suggestions`** — student playlist suggestions
- **`reports`** — dead video / wrong order / wrong attribution reports

### Key Database Functions
- `handle_new_user()` — trigger on `auth.users` INSERT; creates `profiles` row using `raw_user_meta_data->>'full_name'`
- `is_curator()` / `is_admin()` — security-definer helpers used in RLS policies
- `refresh_course_stats()` — trigger on `course_items`; keeps `courses.item_count` and `total_duration_sec` in sync
- `search_courses(query, subject_id, level, language, tag_ids, page, page_size)` — full-text RPC used by catalog page
- `set_item_progress(p_course_id, p_item_id, p_completed)` — upsert enrollment + mark item complete/incomplete
- `save_position(p_course_id, p_item_id, p_position_sec)` — save player resume position
- `get_shared_note(p_token)` — returns public/link notes by share token
- `normalize_ar(text)` — strips harakat, normalises alef forms for Arabic search

### Admin User Setup
After a user signs up for the first time, run this in Supabase SQL Editor to make them admin:
```sql
UPDATE profiles SET role = 'admin' WHERE id = '<the-user-uuid>';
```
Then to make someone a curator:
```sql
UPDATE profiles SET role = 'curator' WHERE id = '<uuid>';
```

### Supabase Auth Settings (must be configured in dashboard)
- **Email confirmation: DISABLED** — go to Supabase → Auth → Providers → Email → toggle off "Confirm email"
- No Google sign-in, no magic links — email + password only

---

## 5. File Structure

```
/home/abancp/Projects/Ilm/
├── app/
│   ├── [locale]/
│   │   ├── layout.tsx              ← root layout; loads fonts, QueryProvider, AuthControls
│   │   ├── page.tsx                ← home page (latest published courses)
│   │   ├── sign-in/page.tsx        ← email+pass sign in + register (name required)
│   │   ├── courses/
│   │   │   ├── page.tsx            ← catalog with search + filters
│   │   │   └── [slug]/page.tsx     ← course detail; scholar attributions; enroll CTA
│   │   ├── learn/[slug]/page.tsx   ← authenticated player + notes + lesson list
│   │   └── admin/
│   │       ├── page.tsx            ← curator dashboard (all courses list)
│   │       ├── courses/new/page.tsx   ← new course (CourseImportForm)
│   │       └── courses/[id]/page.tsx  ← edit course (CourseEditForm + editors)
│   ├── api/
│   │   ├── import-playlist/route.ts    ← POST: import YouTube playlist or manual videos
│   │   ├── admin/taxonomy/route.ts     ← POST: quick-add scholar | book | tag
│   │   └── admin/course-items/route.ts ← POST add / DELETE remove lesson
│   └── auth/callback/route.ts          ← PKCE exchange after OAuth (unused but required by Supabase)
├── components/
│   ├── AuthControls.tsx           ← sign in link / user menu / sign out
│   ├── CatalogFilters.tsx         ← subject/level/language/tag filter bar
│   ├── CourseCard.tsx             ← card with all scholar attributions + roles
│   ├── LearnWorkspace.tsx         ← client component: player + notes + lesson sidebar
│   ├── NotesPanel.tsx             ← Markdown textarea + react-markdown preview; timestamp capture
│   ├── QueryProvider.tsx          ← @tanstack/react-query root provider
│   ├── ThemeToggle.tsx            ← light/dark toggle using useSyncExternalStore (lint-safe)
│   ├── YouTubePlayer.tsx          ← IFrame API; saves position every 20s; auto-completes at 90%
│   └── admin/
│       ├── CourseImportForm.tsx   ← 2-mode: paste playlist URL OR add videos manually; multi-scholar; tags
│       ├── CourseEditForm.tsx     ← edit title/description/metadata
│       ├── CourseItemsEditor.tsx  ← add/remove individual lesson videos
│       └── CourseScholarsEditor.tsx ← add/remove scholar attributions with roles
├── lib/
│   ├── auth.ts                   ← getCurrentUser() / requireUser() / requireCurator()
│   ├── env.ts                    ← Zod-validated env (server-side only)
│   ├── fonts.ts                  ← next/font config: Inter, Source Serif 4, Anek Malayalam,
│   │                                Noto Serif Malayalam, Amiri, Aref Ruqaa
│   ├── i18n/
│   │   ├── routing.ts            ← locales: ['en'], localePrefix: 'as-needed'
│   │   └── request.ts            ← next-intl server config
│   ├── supabase/
│   │   ├── client.ts             ← browser client (reads process.env directly — no Zod, avoids bundling issues)
│   │   ├── server.ts             ← server client (reads publicEnv from lib/env.ts)
│   │   └── admin.ts              ← optional service-role client (not currently used)
│   ├── types/
│   │   └── database.ts           ← all TypeScript types + helper constants (SCHOLAR_ROLE_LABELS, etc.)
│   └── youtube/
│       └── client.ts             ← fetchVideoOEmbed() + fetchPlaylistKeyless() (no API key)
├── styles/
│   ├── tokens.css                ← CSS custom properties: --bg, --surface, --ink, --accent-gold, --accent-green
│   └── typography.css            ← script-specific font rules; dir="auto" for Arabic/Malayalam content
├── supabase/migrations/          ← 0001–0005 SQL files; run manually in Supabase SQL Editor
├── messages/
│   ├── en.json                   ← English UI strings (UI is English only)
│   ├── ml.json                   ← Malayalam (content typography support only — not UI)
│   └── ar.json                   ← Arabic (content typography support only — not UI)
├── specs/                        ← project specs (mission, tech-stack, roadmap, per-phase docs)
├── .env.local                    ← EXISTS; has Supabase URL + publishable key
├── .env.example                  ← template
├── next.config.ts                ← withNextIntl wrapper
├── middleware.ts                 ← Supabase session refresh + next-intl routing
└── HANDOVER.md                   ← this file
```

---

## 6. Architecture Decisions & Non-Negotiables

### i18n — English Only UI
- `next-intl` is configured with `locales: ['en']` and `localePrefix: 'as-needed'`
- **There is NO locale switcher** — it was deleted
- URLs are plain (no `/en/` prefix): `/courses`, `/learn/slug`, etc.
- Arabic and Malayalam are supported **only for content typography** via `dir="auto"` and CSS font rules in `styles/typography.css`
- Do NOT add a locale switcher. Do NOT add `ml` or `ar` to the locales array.

### Typography
- Fonts loaded via `next/font/google` in `lib/fonts.ts`
- **English UI:** Inter (sans) + Source Serif 4 (serif)
- **Malayalam content:** Anek Malayalam (sans) + Noto Serif Malayalam (serif) — triggered by `lang="ml"` or `dir="auto"` with Malayalam characters
- **Arabic content:** Amiri + Aref Ruqaa — triggered similarly
- CSS rules in `styles/typography.css` apply the right font family based on script detection
- **Never use `letter-spacing` or `text-transform: uppercase` on Arabic/Malayalam text**
- **Always use CSS logical properties** (`padding-inline`, `margin-inline`, `border-inline-start`, etc.) — never hardcoded `margin-left/right`

### Auth
- Email + password only. Name is required at registration.
- Registration form posts `full_name` in `signUp({ options: { data: { full_name } } })` metadata
- `handle_new_user()` DB trigger picks that up and writes to `profiles.display_name`
- **No Google sign-in. No magic links. No email confirmation.**

### Supabase Client
- **Browser client** (`lib/supabase/client.ts`): reads `process.env.NEXT_PUBLIC_SUPABASE_*` directly — **not** through the Zod schema. This was necessary to avoid Turbopack bundling the Zod schema into the client bundle.
- **Server client** (`lib/supabase/server.ts`): reads from `publicEnv` in `lib/env.ts`
- **Admin client** (`lib/supabase/admin.ts`): exists but is NOT used anywhere currently. Would require `SUPABASE_SERVICE_ROLE_KEY` which the user doesn't have.
- Supabase key env var name: `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Fallback: `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Both are checked.

### YouTube (No API Key)
- `lib/youtube/client.ts` has two functions:
  - `fetchVideoOEmbed(videoId)` → returns `{ title, thumbnail }` via YouTube's public oEmbed endpoint
  - `fetchPlaylistKeyless(playlistId)` → scrapes `ytInitialData` from the YouTube playlist page; returns array of `{ videoId, title, position }`
- These are fragile (scraping can break if YouTube changes HTML). That's acceptable for now.
- Playlist import endpoint: `POST /api/import-playlist`

### Code Quality Gates
**Before calling any implementation done, always run:**
```bash
cd /home/abancp/Projects/Ilm
npx tsc --noEmit && npm run lint && npm run build
```
All three must exit 0.

### CSS — No Violations
- Use `padding-inline-start` not `padding-left`
- Use `margin-inline` not `margin-left`/`margin-right`
- Use `border-inline-start` not `border-left`

---

## 7. Known Bugs & Past Fixes (Do NOT Regress These)

| Issue | Root Cause | Fix Applied |
|---|---|---|
| Turbopack ESM/CJS conflict on all `.tsx` files | `"type": "commonjs"` in `package.json` | Removed — package.json has no `"type"` field now |
| `Module not found: Can't resolve '../app/globals.css'` | Relative import in layout.tsx | Changed to `import '@/app/globals.css'` |
| ESLint `react-hooks/set-state-in-effect` | `setTheme` called inside `useEffect` in `ThemeToggle.tsx` | Rewrote with `useSyncExternalStore` and custom event dispatch |
| `eslint-config-next` circular JSON error | Flat config format incompatibility | Rewrote `eslint.config.mjs` using `defineConfig` from `eslint/config` |
| `Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` at sign-in | `.env.local` did not exist + Zod schema in browser bundle | Created `.env.local`; `client.ts` now reads `process.env` directly |
| Unused import error from `tsc` in admin edit page | Old import left after refactor | Fixed import to match actual usage |

---

## 8. Phase Progress

| Phase | Branch | Status |
|---|---|---|
| 0 — Foundations | `feat/phase-0-foundations` | ✅ Complete & merged |
| 1 — MVP | `feat/phase-1-mvp` | ✅ Complete & merged |
| 2 — Structure & Discovery | `feat/phase-2-structure` | ✅ Merged into `main` |
| 3 — Community & Curation | `feat/phase-3-community-curation` | ✅ **Code complete** — migration + manual E2E pending |
| 4 — Retention & Offline | — | Not started |
| 5 — Future Extensions | — | Not started |

---

## 9. Phase 2 — Implementation Summary

**Branch:** `feat/phase-2-structure` (all work committed)
**Spec directory:** `specs/2026-11-27-phase-2-structure/`
**Completion review:** [completion.md](./specs/2026-11-27-phase-2-structure/completion.md)

Phase 2 delivered:
- `/me` dashboard + home Continue Learning strip
- Public scholar/book/tag directories and detail pages
- Public learning tracks with Next Up + full admin track builder
- Curator taxonomy manager with guarded deletes
- Follow-ups: thumbnails, player/course polish, per-lesson watch progress, kitab author auto-attribution, keyless playlist parser, themed scrollbars

Automated gates pass. Phase 2 was merged after the user applied `0006`–`0008`. Remaining for Phase 3: apply `0009`, complete its manual checklist, then merge `feat/phase-3-community-curation` into `main`.

---

## 10. How the Import Flow Works

### Curator creates a course (two modes):

**Mode A — Playlist URL:**
1. Curator pastes YouTube playlist URL (e.g. `https://youtube.com/playlist?list=PLxxx`)
2. `CourseImportForm` POSTs to `/api/import-playlist` with `{ mode: 'playlist', playlistUrl, ...meta }`
3. Server calls `fetchPlaylistKeyless(playlistId)` to get all videos
4. Creates `courses` row, then bulk-inserts `course_items`; also inserts `course_scholars` for each selected scholar+role
5. Redirect to edit page for the new course

**Mode B — Manual Videos:**
1. Curator adds individual YouTube URLs one by one
2. For each URL, `fetchVideoOEmbed(videoId)` fetches the title
3. Same import API call but `mode: 'videos'` with `videos: [{videoId, title, duration}]`

### Quick-add taxonomy during import:
- Inline "New scholar", "New book", "New tag" buttons in `CourseImportForm`
- POSTs to `/api/admin/taxonomy` with `{ kind: 'scholar'|'book'|'tag', ...fields }`
- Returns the new record; the form adds it to its local state and auto-selects it

---

## 11. How the Player Works

`/learn/[slug]` loads `LearnWorkspace` (client component) which contains:
- `YouTubePlayer` — YouTube IFrame API; saves position every 20s via `save_position` RPC; marks lesson complete at 90% via `set_item_progress`
- `NotesPanel` — Markdown textarea; `react-markdown` preview; "Insert timestamp" button captures `player.getCurrentTime()` and writes `[2:34]` syntax; clicking timestamp seeks player
- Lesson list sidebar — clicking a lesson loads it in the player

Auto-enroll: `/learn/[slug]/page.tsx` calls `set_item_progress` on first load (upserts the enrollment row).

Auto-resume: enrollment's `last_item_id` and `last_position_sec` are passed to `LearnWorkspace` which starts the player at the saved position.

---

## 12. Design Tokens Reference

```css
/* Light theme (default) */
--bg: #f6f3ec          /* warm off-white page background */
--surface: #fffdf8     /* card/panel background */
--ink: #1b2a22         /* primary text (dark green-black) */
--ink-muted: #5d6b63   /* secondary text */
--accent-gold: #b08d3c /* gold accent (links, highlights) */
--accent-green: #1f4d3a /* deep green (primary buttons) */
--line: #e4ddcc        /* borders, dividers */
--radius: 14px

/* Dark theme ([data-theme='dark']) */
--bg: #0f1713
--surface: #16211b
--ink: #efeadb
--ink-muted: #a2ada5
--accent-gold: #d2ac5a
--accent-green: #6fb08f
--line: #24332b
```

---

## 13. Spec Documents

| File | Purpose |
|---|---|
| `specs/mission.md` | Project vision, audience, principles |
| `specs/tech-stack.md` | Full tech decisions with rationale |
| `specs/roadmap.md` | All 5 phases with sub-features |
| `specs/2026-11-27-phase-0-foundations/` | Phase 0 plan/requirements/validation |
| `specs/2026-11-27-phase-1-mvp/` | Phase 1 plan/requirements/validation |

---

## 14. User Preferences & Constraints Summary

| Topic | Decision |
|---|---|
| UI language | English only — no switcher |
| Arabic/Malayalam | Content typography only via CSS + `dir="auto"` |
| Auth | Email + password + name. No Google, no magic link, no email confirm |
| YouTube | No API key — keyless oEmbed + scraping |
| Supabase service role | Not needed — use user's RLS session |
| Scholar attribution | Multiple scholars per course via `course_scholars` join table |
| Scholar roles | `class_by`, `explanation_by`, `author`, `translator` |
| Tags | Quick-add inline in import form |
| Git workflow | Each phase = own branch from main; commit before next branch |
| Spec workflow | Always ask questions first (using ask_question tool); then write spec files; then implement |
| Code quality | `tsc --noEmit && lint && build` must all pass before "done" |
| Deployment | Vercel free tier + Supabase free tier — zero cost |
| Migrations | Manual copy-paste into Supabase SQL Editor (no CLI) |

---

## 15. Running the Dev Server

```bash
cd /home/abancp/Projects/Ilm
npm run dev
# → http://localhost:3000
```

After sign-up, make yourself admin:
```sql
-- In Supabase SQL Editor:
UPDATE profiles SET role = 'admin' WHERE id = '<your-user-uuid>';
```

Then go to `http://localhost:3000/admin` to import courses.
