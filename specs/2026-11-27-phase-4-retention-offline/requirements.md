# Requirements — Phase 4: Retention & Offline

**Date:** 2026-11-27  
**Branch:** `feat/phase-4-retention-offline`  
**Status:** Spec only — no implementation yet.

---

## 1. Context

Phase 3 (Community & Curation Scale) is merged into `main`, but its migrations `0009`, `0010`, and `0011` remain user-owned manual steps. Phase 4 must be layered only after those are applied successfully.

The next roadmap phase is [Phase 4: Retention & Offline](../roadmap.md). The user supplied a detailed plan in [`specs/custom_plan_4.md`](../custom_plan_4.md); this spec translates that plan into the concrete, mergeable scope for this repository.

Guiding documents:

- [mission.md](../mission.md): organize, do not host; scholar-first attribution; tiny database; privacy-first; ₹0/month target.
- [tech-stack.md](../tech-stack.md): Next.js App Router, Supabase Free, RLS, TanStack Query, Zod, English-only UI, CSS logical properties.
- [custom_plan_4.md](../custom_plan_4.md): points, heatmap, streaks, goals, badges, profile, reminders, PWA and export.

Current code facts that shape this phase:

- UI is **English-only** (`lib/i18n/routing.ts` has only `en`; no locale switcher).
- Auth is email/password Supabase Auth; `profiles` exists; no public profile read policy today.
- `/me` exists with In Progress, Completed, and Bookmarks sections; `/me/profile` and `/me/settings` do not exist.
- `/learn/[slug]` already saves playback positions via `save_position` and marks lessons via `set_item_progress`; it does **not** record watch time.
- `enrollments.completed_at` can be nulled when a lesson is unmarked, so once-only course points need a durable marker.
- There are no tests, no PWA files, no export code, and no service-role key in use.

---

## 2. Clarified decisions

1. **Scope:** implement the **4a + 4b core** from `custom_plan_4.md`. Reminders, PWA/offline, notes export, and curated reminder texts (**4c**) are deferred.
2. **Streak policy:** **earned rest days, no monthly saver**. Every **6 consecutive active days earn 1 rest day**; 12 consecutive active days earn 2, and so on. One earned rest day automatically covers the next missed day without breaking the streak; an uncovered miss breaks it. Rest credits are derived from `daily_activity` and are not stored in a table. Gentle, non-guilt wording is still retained.
3. **Privacy:** private-first. The profile, heatmap, hours, notes, and activity are visible only to the student. Opt-in public display is limited to **badges and completed courses** through a narrow read-only RPC. No leaderboards, rankings, or public stats pages.
4. **Heatmap color:** green, using the five `--heat-*` tokens from the custom plan. Level 4 uses dark green, not gold, so completion/gold stays reserved for existing achievement accents.
5. **English only:** no locale switcher and no Malayalam/Arabic UI translations. Heatmap labels use `Intl.DateTimeFormat('en')`; badge copy is English. User-generated Arabic/Malayalam text still uses `dir="auto"` and existing script fonts.
6. **No elevated keys or jobs:** no `SUPABASE_SERVICE_ROLE_KEY`, no YouTube API key, no email/push provider, no scheduled sender, no background loops.
7. **Free-tier friendly:** one small `daily_activity` row per user per day; no event logs; no TanStack polling; player sampling stays local and flushes to Supabase only on thresholds, pause, or page hide.
8. **Manual migrations:** new schema goes in `supabase/migrations/0012_phase4_retention.sql`; the user applies it manually in order after `0011`.

---

## 3. Scope — 4a core

### 3.1 Points

| Activity | Points |
|---|---|
| Every 10 minutes watched | 1 |
| One qualifying note written | 1 |
| One lesson completed | 1 |
| One course completed | 10 |

Rules:

- Watch points are `floor(least(seconds_watched, 10800) / 600)`, maximum 18/day.
- A note counts only when `char_length(body_md) >= 20`. Stored `notes_written` is the raw qualifying count; the generated points column caps the note contribution at 5/day.
- Lesson completion points are inserted once per `(user, item)` via immutable `completed_lessons`; unmark/remark gives no extra point.
- Course completion points are awarded once per `(user, course)` via a durable `enrollments.completion_awarded_at` marker. Unmarking and re-completing gives no extra 10 points.
- Points have no spend/trade value. They only drive heatmap levels, streaks, and badges.

### 3.2 Activity capture

- Replace/augment `set_item_progress(course, item, done)` so a false→true transition inserts `completed_lessons` and adds one `daily_activity.lessons_completed` point in the student's saved timezone.
- Add `record_watch(p_course uuid, p_seconds int)`:
  - rejects `p_seconds < 0` or `p_seconds > 60`;
  - clamps the day total at 10800 seconds;
  - only accepts an enrolled/published course;
  - is `security definer` with fixed `search_path`.
- Add an `AFTER INSERT` trigger on `notes` that adds one `notes_written` for bodies of at least 20 chars. Editing/deleting a note never removes earned points.
- Add a `BEFORE UPDATE` trigger on `enrollments` that awards the one-time 10 course points when `completed_at` changes from null to a value and `completion_awarded_at` is still null.
- Client heartbeat:
  - `YouTubePlayer` emits local watched seconds only while `PLAYING`;
  - samples are capped at 5 seconds per 3-second tick so seeking far ahead earns nothing;
  - `LearnWorkspace` buffers seconds and flushes every 30 seconds, on pause/ended, and on `visibilitychange`;
  - no watch points while paused, hidden, offline, or after a large seek.
- One-time backfill in `0012`: existing `completed_item_ids`, `completed_at`, and qualifying notes create historical `completed_lessons`/`daily_activity` rows. Watch seconds are **not** backfilled because they cannot be reconstructed honestly.

### 3.3 Heatmap & profile

- New route `/me/profile`, private by default:
  1. header (avatar, display name, member since);
  2. stat tiles (hours, lessons, courses, notes, current streak, longest streak);
  3. heatmap with year selector;
  4. weekly goal ring;
  5. In Progress (with finish-by dates) and Completed shelves;
  6. badges;
  7. recent own notes with links;
  8. settings link.
- Heatmap: 53 week columns × 7 day rows, week start from profile setting, English month/weekday labels, legend, hover/tap/keyboard details, mobile horizontal scroll with current week visible.
- Levels: `0=0`, `1=1–2`, `2=3–5`, `3=6–9`, `4>=10`.
- Strict streak helpers compute current/longest from up to 365 daily rows; today not yet studied does not break a run that ended yesterday.

### 3.4 Streaks

- A day counts when `points >= 1`.
- Current streak ends today or yesterday; if neither is counted or rest-covered, it is 0.
- Longest streak is the best run in available `daily_activity`.
- Rest credits: `floor(active_days_in_current_run / 6)` earned; each missed day consumes one credit. Covered days still count as part of the streak chain and are marked in the heatmap with a small dot.
- No fixed weekly rest weekday and no `streak_savers` table; rest days are earned, not scheduled.
- Copy is encouraging: “Welcome back — continue from lesson 12”, never “You lost your streak”.

---

## 4. Scope — 4b core

### 4.1 Weekly goals

- `profiles.week_start` (0=Sunday … 6=Saturday), `weekly_goal_type` (`lessons|minutes|days`), `weekly_goal_target` (1–100).
- `/me/settings` lets the student set timezone, week start, weekly goal, and public visibility. Rest-day and reminder fields are absent.
- Ring is shown on `/me` and `/me/profile`:
  - lessons = sum `lessons_completed` in current week;
  - minutes = `floor(sum(seconds_watched)/60)` in current week;
  - days = count of days with `points >= 1` in current week.
- Changing the goal affects the current week only; historical weeks are not rewritten.

### 4.2 Finish-by dates & course motivation

- `enrollments.target_date` is optional and editable. Use `set_course_target_date(p_course uuid, p_date date)` so only the owner can change it.
- Course page and `/me` in-progress cards show gentle pace text, e.g. “12 lessons left, 18 days: about 1 lesson every 2 days” or “A lesson today brings you back on track”.
- Add `ProgressRing` (accessible SVG, `role="progressbar"`) to course cards and the course page; derive from existing `watchProgressPct()` and cached durations.
- Milestone toasts at 25/50/75/100% and on finishing a track level:
  - shown once per session when the threshold is crossed;
  - no table and no extra write;
  - distinct warm one-line copy.
- Top of `/me` gains a **Continue learning** card linking to the next unfinished item with the saved position.
- Completed course surfaces show **Next in track** using the existing `track_courses` order.
- Idle nudge: soft in-app banner when an in-progress enrollment has not been touched for 7 days. No email.
- Completion summary panel on the course page shows lessons, hours, and notes written after completion. Curator-selected dua/reminder text is deferred with 4c.

### 4.3 Badges

Definitions live in `lib/badges.ts`; only earned rows are stored in `user_badges`.

Keys: `first_lesson`, `first_note`, `streak_3`, `streak_7`, `streak_30`, `streak_100`, `hours_10`, `hours_50`, `hours_100`, `first_course`, `courses_5`, `track_level`, `track_complete`, `note_taker_50`, `early_return`.

- `check_badges(p_user uuid, p_course uuid default null)` is `security definer`, fixed `search_path`, uses `on conflict do nothing`, and is called after qualifying activity writes.
- Streak badges use the same earned-rest-day calculation as the client.
- `early_return` is awarded when a course is completed and it has a completed lesson older than 30 days.
- Badges are never removed.

### 4.4 Opt-in public showcase

- `profiles.profile_visibility`: `private` (default) or `badges_public`.
- `get_public_profile(p_user uuid)` returns only `display_name`, badge keys/dates, and completed course titles/dates when visibility is `badges_public`; otherwise no rows.
- Minimal server-rendered route `/u/[userId]` renders that narrow result. No heatmap, hours, notes, email, or activity leaks.

---

## 5. Migration `0012_phase4_retention.sql`

Must be re-runnable (`add column if not exists`, `create table if not exists`, `drop policy if exists`, `create or replace function`) and applied manually after `0011`.

Schema:

- `profiles`: add `timezone`, `week_start`, `weekly_goal_type`, `weekly_goal_target`, `profile_visibility`.
- `enrollments`: add `target_date`, `completion_awarded_at`.
- New tables: `daily_activity`, `user_badges`, `completed_lessons`; index `(user_id, day desc)`.

Functions/RPCs:

- internal `local_day(uuid)`;
- `record_watch(uuid, int)`;
- `set_item_progress(uuid, uuid, boolean)` replacement preserving its current return type;
- `set_course_target_date(uuid, date)`;
- `record_note_activity()` trigger function;
- `enrollments_completion_activity()` trigger function;
- `check_badges(uuid, uuid)`;
- `get_public_profile(uuid)`.

Security:

- RLS enabled on all three new tables; **select policies only** for the owner.
- No insert/update/delete policies: only definer functions/triggers write.
- Explicit grants to `authenticated`; `get_public_profile` also to `anon`.
- No service-role path and no changes to `guard_role_change()`.

---

## 6. Routes & components

| Path | Purpose |
|---|---|
| `/me` | Existing dashboard + Continue learning, weekly ring, pace, weekly summary |
| `/me/profile` | Own private profile, heatmap, stats, badges, recent notes |
| `/me/settings` | Timezone, week start, weekly goal, privacy |
| `/u/[userId]` | Opt-in badges + completed courses only |
| `/learn/[slug]` | Existing workspace + watch heartbeat |
| `/courses/[slug]` | Progress ring, pace, completion summary, next in track |

Reuse `ProgressBar`, `EmptyState`, `LearningCourseCard`, `CourseThumbnail`, and existing query/cache conventions. New scroll containers use existing themed scrollbar tokens.

---

## 7. Non-functional constraints

- **Supabase Free:** no polling, no realtime, no interval writes; bounded one-row-per-day storage.
- **Security:** only signed-in session writes; RLS blocks direct point writes; public showcase is narrow and opt-in.
- **CSS:** logical properties only; no physical `left/right` margins, padding, borders, text alignment, or positioning.
- **Accessibility:** labelled controls, focus rings, keyboard-navigable heatmap, accessible progress rings, `dir="auto"` on note text.
- **English only:** no locale switcher or new translation keys.
- **Quality gates:** `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build` must pass before merge.

---

## 8. Acceptance criteria

1. `0012` applies after `0011`, is re-runnable, and all three Phase 4 tables have RLS with owner-select-only policies.
2. Watch, note, lesson, and course points follow the exact formula and caps.
3. A student cannot insert/update/delete points or badges directly, and cannot read another student's activity.
4. Completing/unmarking/recompleting a lesson or course awards points only once.
5. `/me/profile` shows correct totals, current/longest streaks with earned rest days, and a 53×7 heatmap.
6. `/me/settings` saves timezone/week start/goal/privacy without changing `role`.
7. Weekly ring, finish-by pace, milestone toasts, Continue learning, and completion summary work from existing progress data.
8. Badges are awarded server-side, shown on own profile, and never removed.
9. With `profile_visibility='private'`, `get_public_profile` returns no rows; with `badges_public`, it returns only badges and completed courses.
10. 4c items (reminders, PWA, export, curated texts, email/push) are absent.
11. No service-role key, YouTube API key, scheduled job, or polling loop is introduced.
12. All quality gates and the CSS logical-property audit pass.
