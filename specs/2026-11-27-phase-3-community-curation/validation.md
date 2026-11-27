# Validation — Phase 3: Community & Curation Scale

Use this checklist after implementation. Do not merge until every applicable item passes.

---

## 1. Migration & schema

Run `supabase/migrations/0009_phase3_community.sql` in the Supabase SQL Editor after `0008`. It must apply cleanly and be safe to re-run.

Confirm with SQL:

```sql
-- Enum + columns
select enum_range(null::note_public_state);
select column_name, data_type
from information_schema.columns
where table_name = 'notes'
  and column_name in (
    'public_state', 'public_description', 'review_note', 'reviewed_by', 'reviewed_at'
  );

-- Guard trigger
select tgname from pg_trigger
where tgrelid = 'public.notes'::regclass and tgname = 'notes_public_guard';

-- Functions and view
select routine_name from information_schema.routines
where routine_schema = 'public'
  and routine_name in (
    'get_shared_note', 'search_public_notes', 'toggle_bookmark'
  );
select column_name from information_schema.columns
where table_name = 'public_notes' and column_name = 'public_description';

-- Index
select indexname from pg_indexes
where tablename = 'notes' and indexname = 'notes_public_description_trgm_idx';

-- Grants
select has_function_privilege('anon', 'public.search_public_notes(text, uuid, int, int)', 'execute');
select has_function_privilege('authenticated', 'public.toggle_bookmark(bookmark_target, uuid)', 'execute');
```

Expected:

- enum values: `none`, `requested`, `published`, `rejected`
- all five new note columns exist
- guard trigger exists
- all three functions exist, view exposes `public_description`, index exists
- search is executable by `anon`; bookmark toggle by `authenticated`
- `notes`, `bookmarks`, `suggestions`, `reports` still have RLS enabled

## 2. RLS & privacy negative checks

1. As a signed-out visitor, query `public_notes` → only published notes from published courses appear.
2. Call `get_shared_note()` with a private note’s token → zero rows.
3. Call it with a `link` note token → one row; with a published note token → one row.
4. As a student, attempt to set `visibility = 'public'` directly on their note → rejected by trigger/RLS.
5. As a student, attempt to set `public_state = 'published'` → rejected.
6. As a student, read another user’s private note → zero rows.
7. As a curator/admin, publish and reject requests successfully.
8. Revoke a link note back to `private` → old token no longer resolves.

## 3. Note authoring & sharing

1. Create a note in `/learn/[slug]` → `visibility = private`, `public_state = none`.
2. Add a timestamp and confirm clicking it seeks the player.
3. Toggle Share link → token URL appears; open it in a signed-out browser → note renders read-only with author name.
4. Request public with an empty description → blocked with a clear message.
5. Request public with 2 chars → blocked; with 3–160 chars → saved as `requested` and still invisible in `public_notes`.
6. In `/admin/reviews`, publish the request → note appears in the course Public Notes area.
7. Reject another request with a review note → student sees the state and feedback, note stays private.
8. Edit a rejected description and re-request → state returns to `requested`.
9. Unpublish a published note from admin → it disappears from public area but remains in the author’s private list.

## 4. Public notes search

1. Open `/courses/[slug]` on a course with several published notes.
2. Public Notes section lists only published notes for that course.
3. Type part of a note’s `public_description` → results filter after a short debounce.
4. Search text found only in `body_md` but not the description → no match (description-only search by design).
5. Confirm no network request is fired repeatedly while idle; search runs only after typing.
6. Confirm author display name and course attribution remain visible on each result.

## 5. Bookmarks

1. Bookmark a course from `/courses/[slug]` and confirm the action flips to bookmarked.
2. Bookmark a lesson from `/learn/[slug]`.
3. Bookmark a published note from the Public Notes area.
4. Attempt to bookmark a private note belonging to another user → blocked.
5. Open `/me` → Bookmarks tab groups the three saved items with working links.
6. Unbookmark each item → rows disappear from `/me`; exactly one write per click.

## 6. Suggestions & reports

1. Submit a playlist URL at `/suggest` with valid and invalid lengths; confirm Zod/DB validation messages.
2. Trigger more than 10 suggestions in an hour → rate-limit error from existing trigger.
3. Open a course and lesson, use Report with each type (`dead_video`, `wrong_order`, `wrong_attribution`, `other`).
4. Trigger more than 20 reports in an hour → rate-limit error.
5. Confirm students see only their own submissions.
6. In `/admin/reviews`, accept/reject/resolve a suggestion and a report; status updates on both sides.

## 7. Supabase Free-tier checks

1. No interval-based TanStack Query refetch or realtime channel exists in new code.
2. Search fires only after user typing with debounce; no background polling.
3. One RPC write per bookmark click or note moderation action; no batch rewrites on render.
4. Public pages are server-rendered; client queries fetch only on demand.
5. No service-role key, YouTube API key, sync route, or workflow file was added.

## 8. UI, accessibility & CSS

1. English-only UI: no locale switcher was added.
2. All new controls have labels and visible focus rings; empty states use `EmptyState`.
3. User-generated Markdown uses `dir="auto"` and renders no raw HTML.
4. Arabic/Malayalam note text in shared/public notes renders without clipping.
5. New scroll containers use themed scrollbar tokens in light and dark mode.
6. CSS audit finds no `margin-left/right`, `padding-left/right`, `border-left/right`, `text-left/right`, or physical `left/right` positioning.

---

## 9. Full note sets & admin roles

1. A student with at least one note can bundle it into a full note set, share it by link, and request public review.
2. Published full note sets appear on the course page (20 by default) and in the title/description search.
3. A curator or admin can publish/reject/unpublish full note sets in `/admin/reviews`; the student sees the state and reviewer feedback.
4. An admin can open `/admin/roles`, find an existing account by email, see its display name, and promote it to curator.
5. A non-admin cannot call `find_profile_by_email` and cannot promote another account.

---

## 10. Merge readiness

- ✅ Branch `feat/phase-3-community-curation` created from merged `main`.
- ✅ Spec written and user decisions recorded.
- ✅ Code implemented for 3.1–3.3, full note sets, admin promotion, and player cleanup hardening; 3.4 explicitly deferred.
- ⬜ Migrations `0009`, `0010`, and `0011` applied by user (in that order).
- ⬜ Sections 2–8 completed manually.
- ✅ `npx tsc --noEmit`, `npm run lint`, `npm run build` pass.
- ✅ CSS logical-property audit passes.
- ✅ Commit created on the branch.
- ⬜ User approves merge to `main`; then start Phase 4 on a new branch.
