# Handover — Phase 3: Community & Curation Scale

**Branch:** `feat/phase-3-community-curation`  
**Spec:** [specs/2026-11-27-phase-3-community-curation/](./specs/2026-11-27-phase-3-community-curation/)  
**Status:** Code complete. Migration `0009` and manual E2E still pending.

---

## 1. Scope implemented

- **3.1 Bookmarks** — `toggle_bookmark` RPC, bookmark buttons on courses/lessons/public notes, and a Bookmarks section on `/me`.
- **3.2 Shared & Public Notes** — private-first notes, token links, public request with short searchable description, `/notes/share/[token]`, public notes section on course pages, curator publish/reject.
- **3.3 Suggestions & Problem Reports** — `/suggest`, `/report`, and `/admin/reviews` queue.
- **3.4 Deferred** — no scheduled jobs, no `/api/sync`, no keep-alive workflow, no service-role key, no YouTube API key.

## 2. Migration — MUST RUN

The user has confirmed `0001`–`0008` are applied. Run this in the Supabase SQL Editor:

```
supabase/migrations/0009_phase3_community.sql
```

It is re-runnable. It adds:

- `note_public_state` enum and `notes.public_state`, `public_description`, `review_note`, `reviewed_by`, `reviewed_at`
- `notes_public_guard` trigger (students cannot publish or edit published notes)
- trigram index on published note descriptions
- updated `public_notes` view with `public_description`
- updated `get_shared_note(uuid)` (token links + published notes only)
- `search_public_notes(text, uuid, int, int)` (description-only search)
- `toggle_bookmark(bookmark_target, uuid)`

## 3. Key files

- `components/NotesPanel.tsx` — private/link state, public request form, review feedback display
- `components/PublicNotesPanel.tsx` — course page public notes + debounced description search
- `components/BookmarkButton.tsx` — one-write bookmark toggle
- `components/CommunityForms.tsx` — suggestion/report forms with Zod validation
- `components/admin/ReviewQueue.tsx` — curator actions for notes, suggestions, reports
- `app/[locale]/notes/share/[token]/page.tsx`
- `app/[locale]/suggest/page.tsx`
- `app/[locale]/report/page.tsx`
- `app/[locale]/admin/reviews/page.tsx`
- `app/[locale]/courses/[slug]/page.tsx`
- `app/[locale]/learn/[slug]/page.tsx`
- `app/[locale]/me/page.tsx`
- `lib/notes.ts`, `lib/types/database.ts`

## 4. Free-tier behavior

- No polling loops or realtime channels.
- Public notes search calls `search_public_notes` only after a 250 ms debounce.
- Bookmark toggle is one RPC write per click.
- Curator actions are one update per row.
- Public/shared pages are server-rendered; client queries fetch on demand with `staleTime`.

## 5. Quality gates

- `npx tsc --noEmit` — pass
- `npm run lint` — pass
- `npm run build` — pass (26 routes, including 5 new)
- CSS logical-property audit — pass

## 6. Before merge

1. User applies `0009_phase3_community.sql`.
2. User verifies the SQL/RLS checks and manual E2E in [validation.md](./specs/2026-11-27-phase-3-community-curation/validation.md).
3. Confirm test user has `profiles.role = 'curator'` or `'admin'` for `/admin/reviews`.
4. If fixes are needed, re-run all quality gates and amend this handover.
5. Merge `feat/phase-3-community-curation` into `main`, then start Phase 4 on its own branch.
