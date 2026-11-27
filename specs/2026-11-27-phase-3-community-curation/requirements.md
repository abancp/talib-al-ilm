# Requirements — Phase 3: Community & Curation Scale

**Date:** 2026-11-27  
**Branch:** `feat/phase-3-community-curation`  
**Status:** Spec only — no implementation yet.

---

## 1. Context

Phase 2 delivered the structured learning loop: dashboard, scholars/books/tags/tracks discovery, curator taxonomy CRUD, thumbnails, and watch-based progress. The repository is now clean on `main` after merging `feat/phase-2-structure`.

Guiding documents:

- [mission.md](../mission.md): organize, do not host; scholar-first attribution; tiny database; privacy-first; free tier target of ₹0/month.
- [tech-stack.md](../tech-stack.md): Next.js App Router, Supabase Free, RLS on every table, TanStack Query, Zod, English-only UI, CSS logical properties.
- [roadmap.md](../roadmap.md): Phase 3 is “Community & Curation Scale”.

The base schema already contains `notes`, `bookmarks`, `suggestions`, `reports`, `get_shared_note(uuid)`, `public_notes`, and rate-limit triggers from `0001`–`0003`. This phase extends them; it does not replace them.

---

## 2. Clarified decisions

1. **Scope:** implement roadmap **3.1 Bookmarks**, **3.2 Shared & Public Notes**, and **3.3 Suggestions & Problem Reports**. Although the first answer selected all of 3.1–3.4, the later explicit answer was **“No scheduled jobs in Phase 3”**, so **3.4 is deferred** and documented as out of scope.
2. **Note privacy:** notes are **private first**. A student may request public visibility and must add a short public description (“what kind of notes are these?”). The note stays private until a curator/admin publishes it. Students then see published notes in a public area on the course page and can search them by that description.
3. **Roles:** curators **and** admins can publish/reject notes and review suggestions/reports, consistent with existing `is_curator()` policies. “Admin can public that” from the user is satisfied by the admin/curator review queue.
4. **No elevated keys:** no `SUPABASE_SERVICE_ROLE_KEY`, no YouTube API key. All writes use the signed-in user’s Supabase session and existing RLS/RPCs.
5. **No polling:** queries run on demand or after a user action; TanStack Query may cache but must not poll on an interval.
6. **English UI only:** no locale switcher, no new translation keys required. Existing `[locale]` routing remains untouched.

---

## 3. Scope

### 3.1 Bookmarks

- Students can bookmark a **course**, a **lesson item**, or a **note** from course/detail/learn pages and from public notes.
- A single `toggle_bookmark` RPC adds/removes the row for `(auth.uid(), target_type, target_id)` and returns the resulting state.
- The RPC validates that the target exists and is visible to the student:
  - course: published
  - item: belongs to a published course
  - note: owned by the student or `public_state = 'published'`
- `/me` gains a **Bookmarks** tab grouping saved courses, lessons, and notes with direct links.
- One write per click; no polling for bookmark state.

### 3.2 Shared & Public Notes

- `NotesPanel` keeps the existing private Markdown editor and timestamp seeking.
- Add a per-note action to:
  - copy/get a token link (`visibility = 'link'`), unlisted and revocable by returning to private;
  - request public publication with a required short `public_description` (3–160 characters).
- New moderation fields on `notes`:
  - `public_state` enum `('none', 'requested', 'published', 'rejected')`, default `none`
  - `public_description text`, nullable, 3–160 chars when present
  - `review_note text`, nullable, max 300 chars (curator feedback)
  - `reviewed_by uuid`, `reviewed_at timestamptz`
- Students cannot set `visibility = 'public'` directly. A trigger guards that transition; only `is_curator()` may publish.
- `/notes/share/[token]` renders a read-only shared note using `get_shared_note(p_token)`. The function accepts token links and published notes; it never exposes unreviewed/private notes.
- Course detail pages gain a **Public Notes** section. It lists published notes for that course and includes a description search box.
- `public_notes` view is updated to expose `public_description` and filter on `public_state = 'published'` plus published course status.
- `search_public_notes(q text, p_course uuid, p_limit int, p_offset int)` RPC searches `public_description` with `pg_trgm`; no body-text search, no polling, debounced client input only.
- Rejected notes can be edited and re-requested. Published notes can be unpublished by a curator.

### 3.3 Suggestions & Problem Reports

- Student form for playlist suggestions: `playlist_url` (≤300 chars) and optional `note` (≤1000 chars), using the existing `suggestions` table.
- Student report form on course/lesson pages: `course_id`, optional `item_id`, `type` (`dead_video`, `wrong_order`, `wrong_attribution`, `other`), optional `message` (≤1000 chars), using existing `reports` table.
- Existing `limit_writes` triggers remain in force: 10 suggestions/hour, 20 reports/hour, 100 notes/hour.
- Curator queue at `/admin/reviews` with tabs:
  - **Suggestions** — open/accepted/rejected/resolved
  - **Reports** — open/accepted/rejected/resolved
  - **Public notes** — requested/published/rejected with approve/reject controls
- All review actions require `is_curator()`; students can only read their own submissions.

### 3.4 Deferred (not in this phase)

- `.github/workflows/keep-alive.yml`
- `/api/sync` and `.github/workflows/weekly-sync.yml`
- `SYNC_SECRET` and dead/reordered-video detection

These remain on the roadmap for a later phase. Free-tier inactivity pause risk is accepted and can be monitored manually.

---

## 4. Migration

Create `supabase/migrations/0009_phase3_community.sql` (manual execution by the user, in order after `0008`). It must:

1. Create `note_public_state` enum and add the moderation columns above with `if not exists` guards.
2. Add a partial trigram index on `notes (public_description)` where `public_state = 'published'`.
3. Add a guard trigger preventing non-curators from setting `visibility = 'public'` or changing `public_state` to `published`.
4. Recreate `public_notes` with `public_description` and published-only filtering.
5. Replace `get_shared_note(uuid)` to allow `visibility = 'link'` or `public_state = 'published'`.
6. Add `search_public_notes(text, uuid, int, int)` and `toggle_bookmark(bookmark_target, uuid)` RPCs with narrow grants to `authenticated` (search also to `anon`).
7. Keep existing RLS policies; add no service-role-only path.

The migration must be idempotent enough to re-run safely (`create type` guarded by DO block, `create or replace function`, `drop view if exists ... cascade` only where required, `drop policy if exists` before recreate).

---

## 5. Routes & components

| Path | Purpose |
|---|---|
| `/notes/share/[token]` | Read-only shared note |
| `/courses/[slug]` | Existing detail page + Bookmarks action + Public Notes section/search |
| `/learn/[slug]` | Existing workspace + Bookmark lesson + note public-request controls |
| `/me` | Existing dashboard + Bookmarks tab |
| `/suggest` | Playlist suggestion form |
| `/report` | Problem report form (prefilled from query params) |
| `/admin/reviews` | Curator queue for notes, suggestions, reports |

Reuse `components/ProgressBar.tsx`, `components/EmptyState.tsx`, `components/CourseThumbnail.tsx`, and existing form/table patterns from Phase 2. All new scroll containers must use the themed scrollbar tokens from `app/globals.css` and `styles/tokens.css`.

---

## 6. Non-functional constraints

- **Supabase Free:** no interval polling, no realtime channels, no redundant writes; debounced search; one RPC per user action.
- **Security:** RLS on all tables; published content only on public pages; raw HTML stripped (Markdown only, existing `react-markdown` usage).
- **Attribution:** public/shared notes always show the author’s display name and course context.
- **Accessibility:** labelled controls, focus rings, `dir="auto"` on user-generated Markdown, valid empty states.
- **CSS:** logical properties only; no physical `left/right` positioning or `margin-left/right`, `padding-left/right`, `border-left/right`, `text-left/right`.
- **Quality gates:** `npx tsc --noEmit`, `npm run lint`, `npm run build` must pass before commit.

---

## 7. Acceptance criteria

1. `0009_phase3_community.sql` applies in order after `0008` and is re-runnable.
2. A new note is private by default and never appears in `public_notes` until published.
3. A student can request public visibility only with a 3–160 char description; the row becomes `requested`, not `public`.
4. A curator/admin can publish or reject the request; the student sees the resulting state and any review note.
5. A token link renders via `get_shared_note` only for `link` or published notes; private note tokens return no data.
6. The course page Public Notes area lists only published notes and description search filters them.
7. Public notes show author display name and remain tied to a published course.
8. Students can bookmark/unbookmark courses, lessons, and allowed notes; `/me` lists them grouped by type.
9. Students can submit playlist suggestions and problem reports within rate limits; curators can review both in `/admin/reviews`.
10. No scheduled-job files, service-role key, YouTube API key, or polling loops are introduced.
11. All new pages work in English only with logical CSS and pass the three quality gates.
