# Completion Review — Phase 3: Community & Curation Scale

**Branch:** `feat/phase-3-community-curation`
**Reviewed:** 2026-11-27
**Verdict:** ✅ **Implementation complete.** ⚠️ **Not yet merge-ready** — migration execution and manual E2E are user-owned.

---

## 1. Scope Check

| Requirement | Implementation | Status |
|---|---|---|
| 3.1 Bookmarks | `toggle_bookmark` RPC, `BookmarkButton`, course/lesson/note buttons, `/me#bookmarks` | ✅ Done |
| 3.2 Private-first notes | `notes_public_guard` trigger, link state, `get_shared_note(uuid)` | ✅ Done |
| 3.2 Public requests | `NotesPanel` request form with 3–160 char description, curator review feedback shown to student | ✅ Done |
| 3.2 Public notes discovery | `public_notes` view (owner-rights by default), `search_public_notes`, `PublicNotesPanel` on course pages | ✅ Done |
| 3.2 Shared note page | `/notes/share/[token]`, published courses only, Markdown with `dir="auto"` | ✅ Done |
| 3.3 Suggestions | `/suggest`, Zod validation, `suggestions` insert with user session | ✅ Done |
| 3.3 Problem reports | `/report`, prefill from course/lesson, `reports` insert with user session | ✅ Done |
| 3.2 Full note sets | `note_collections` + items, `FullNotesPanel`, `/notes/collections/share/[token]`, public discovery capped at 20 sets per course | ✅ Done |
| 3.3 Curator queue | `/admin/reviews`, publish/reject/unpublish notes and full note sets, triage suggestions and reports; admins included via `is_curator()` | ✅ Done |
| Admin curator promotion | `/admin/roles`, admin-only `find_profile_by_email`, name preview, promote to curator | ✅ Done |
| Player cleanup hardening | Safe position read/destroy guards during navigation | ✅ Done |
| 3.4 Deferred | No scheduled jobs, no `/api/sync`, no keep-alive workflow | ✅ Deferred per user decision |
| English-only, no locale switcher | Existing routing unchanged | ✅ Done |
| User session RLS client only | No service-role key, no YouTube API key | ✅ Done |
| CSS logical properties only | Audit command passes | ✅ Done |

---

## 2. Database & Migration

Run `0009_phase3_community.sql` (fixed after an unsupported view-option error), then `0010_full_note_collections.sql`, then `0011_admin_role_lookup.sql`, in that order. All three are re-runnable and assume `0001`–`0008` are already applied. `0009` adds:

- `note_public_state` enum and `notes.public_state`, `public_description`, `review_note`, `reviewed_by`, `reviewed_at`
- `notes_public_guard` trigger — students cannot publish directly, edit published content, or touch review fields
- Partial trigram index on published note descriptions
- `public_notes` view recreated with author/course attribution; default view owner rights expose only moderated notes on published courses while direct `notes` access stays behind RLS
- `get_shared_note(uuid)` recreated to serve link/public notes on published courses
- `search_public_notes(text, uuid, int, int)` — description-only, max 50 rows, no body-text search
- `toggle_bookmark(bookmark_target, uuid)` — one insert/delete per click with server-side target checks

`0010` adds full note set tables, RLS, publish guards, public/shared views and search RPCs. `0011` adds the admin-only email lookup RPC.

All app writes continue to use the signed-in user's session and existing RLS policies. No new service-role path was introduced.

---

## 3. Supabase Free Plan Behavior

- No polling loops, realtime channels, or scheduled jobs.
- Search is debounced 250 ms and only calls `search_public_notes` after the user types.
- Bookmark toggle is a single RPC write per click; `/me` and course pages read bookmarks once server-side.
- Curator queue actions issue one update per row and refresh the server component.
- Public note and shared note pages are server-rendered; client queries use `staleTime` and no window-focus refetch.

---

## 4. Automated Verification

- `npx tsc --noEmit` — pass
- `npm run lint` — pass
- `npm run build` — pass (26 routes)
- CSS logical-property audit — pass

---

## 5. Remaining User-Owned Work

1. Run `0009_phase3_community.sql` in the Supabase SQL Editor for `ebslogebzcimrfsobxwi`.
2. Complete sections 2–8 of [validation.md](./validation.md), especially RLS checks and the curator role check.
3. Approve the merge to `main`.
4. Start Phase 4 on a fresh branch from updated `main`.
