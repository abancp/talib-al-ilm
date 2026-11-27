# Plan — Phase 3: Community & Curation Scale

Implementation order. Each task group ends with a clean, runnable state; commit after groups that produce a coherent slice.

---

## Task Group 1: Branch & spec setup

1. Merge `feat/phase-2-structure` into `main` (done).
2. Create `feat/phase-3-community-curation` from `main` (done).
3. Ask the user the 3 grouped spec questions (done):
   - scope = 3.1–3.3, 3.4 deferred;
   - notes = private-first, public request with short description, admin/curator publishes, searchable description;
   - no scheduled jobs.
4. Write `requirements.md`, `plan.md`, and `validation.md` in `specs/2026-11-27-phase-3-community-curation/`.

## Task Group 2: Database migration `0009_phase3_community.sql`

1. Create `note_public_state` enum safely with a `DO $$ ... $$` guard.
2. Add `notes.public_state`, `public_description`, `review_note`, `reviewed_by`, `reviewed_at`.
3. Add partial trigram index on `public_description` for `public_state = 'published'`.
4. Add `notes_public_guard` trigger:
   - non-curator cannot set `visibility = 'public'`;
   - non-curator cannot set `public_state = 'published'` or mutate review fields.
5. Recreate `public_notes` view with `public_description`, author name, and published-only filters.
6. Replace `get_shared_note(uuid)` to allow token links and published notes only.
7. Add `search_public_notes(q, p_course, p_limit, p_offset)` and `toggle_bookmark(p_target, p_id)`.
8. Add/retain grants: search to `anon, authenticated`; bookmark and note actions to `authenticated`.
9. Document manual execution in `HANDOVER.md` and `HANDOVER-PHASE-3.md`.

## Task Group 3: Note types, queries, and client helpers

1. Extend `lib/types/database.ts`:
   - `NotePublicState` union;
   - `Note` fields for `public_state`, `public_description`, `review_note`, `reviewed_by`, `reviewed_at`;
   - `PublicNote` shape for the view/search RPC;
   - bookmark and submission types if needed.
2. Add `lib/notes.ts` with `notePublicStateLabel`, description validation, and share-url helper.
3. Update TanStack Query keys so note lists include moderation state and invalidate after publish/reject.
4. Ensure no interval refetch; use `staleTime` and explicit invalidation.

## Task Group 4: Note authoring — private-first + public request

1. In `components/NotesPanel.tsx`, keep the existing Markdown editor, preview, timestamp capture, edit, and delete flows.
2. Add per-note controls:
   - **Share link** toggles `visibility` between `private` and `link`;
   - **Request public** opens a small form requiring a 3–160 char `public_description`.
3. Show current state badge (`Private`, `Link shared`, `Public requested`, `Published`, `Rejected`) and curator `review_note` when present.
4. On request, update only `public_state = 'requested'` and `public_description`; never set `visibility = 'public'` from the client.
5. Allow editing a rejected description and re-requesting; allow unpublish request only by curator action.
6. Validate lengths client-side and server-side through RLS/check constraints.

## Task Group 5: Shared note page & public notes area

1. Create `app/[locale]/notes/share/[token]/page.tsx` using `get_shared_note`.
2. Render read-only Markdown with author name, course title if resolvable, timestamp chip, and a safe not-found state for invalid tokens.
3. Update `app/[locale]/courses/[slug]/page.tsx`:
   - add a Bookmark course action;
   - add a **Public Notes** section below course content.
4. Add `components/PublicNotesPanel.tsx`:
   - server-render initial published notes for the course;
   - client search input debounced (~250 ms) calling `search_public_notes`;
   - no polling;
   - empty state via `EmptyState`;
   - bookmark note action where allowed.
5. Keep course page server-rendered for SEO; only the panel search is client-side.

## Task Group 6: Curator review queue

1. Create `app/[locale]/admin/reviews/page.tsx` with tabs for Public notes, Suggestions, Reports.
2. Add `components/admin/ReviewQueue.tsx` (or three focused components) using existing admin table patterns.
3. Public notes tab:
   - list `requested`, `published`, `rejected` notes with description, author, course, body preview;
   - **Publish** sets `public_state='published'`, `visibility='public'`, `reviewed_by`, `reviewed_at`;
   - **Reject** sets `public_state='rejected'` with optional `review_note`;
   - **Unpublish** returns a published note to `none`.
4. Suggestions/reports tabs:
   - list by status with submitter and timestamps;
   - update status via `is_curator()`-protected RLS.
5. Add `/admin/reviews` to `components/admin/AdminNav.tsx`.

## Task Group 7: Bookmarks end to end

1. Add bookmark buttons to course cards/detail, lesson rows in `/learn/[slug]`, and public/shared notes.
2. Wire each button to `toggle_bookmark` and reflect state from a client query; one write per click.
3. Add a **Bookmarks** tab to `/me` grouping courses, lessons, and notes with links and empty states.
4. Verify `/me` continues to show Continue Learning and Completed tabs unchanged.

## Task Group 8: Suggestions & reports

1. Create `/suggest` form (playlist URL + note) writing to `suggestions`.
2. Create `/report` form (course, item, type, message), prefilled from query params on course/lesson pages.
3. Add entry points from `/courses/[slug]` and `/learn/[slug]`.
4. Validate with Zod and mirror DB constraints; rely on existing rate-limit triggers.
5. Confirm curator updates from Task Group 6 reflect on both student and admin views.

## Task Group 9: Docs, gates, and commit

1. Update `completion.md`, `HANDOVER-PHASE-3.md`, `HANDOVER.md`, and `specs/.../validation.md` with status.
2. Run `npx tsc --noEmit && npm run lint && npm run build`.
3. Run the CSS logical-property audit.
4. Commit on `feat/phase-3-community-curation`; leave merge to the user after manual validation.

---

## Explicitly excluded

- GitHub Actions workflows, keep-alive ping, `/api/sync`, `SYNC_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, `YOUTUBE_API_KEY`, weekly playlist re-sync.
- New locale switcher or translated UI strings.
- Realtime subscriptions or background polling.
