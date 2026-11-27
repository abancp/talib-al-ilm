# Plan — Phase 4: Retention & Offline (4a + 4b core)

Implementation order. Each task group ends in a clean, runnable state; commit after groups that produce a coherent slice.

---

## Task Group 1: Branch & spec setup

1. Merge Phase 3 into `main` (done in `021da0b`).
2. Create `feat/phase-4-retention-offline` from `main` (done).
3. Read [`custom_plan_4.md`](../custom_plan_4.md), `mission.md`, `tech-stack.md`, and `roadmap.md` (done).
4. Ask the 3 grouped spec questions (done):
   - scope = **4a + 4b core**; 4c deferred;
   - privacy = private-first, opt-in badges + completed courses, no leaderboards;
   - later update: **earned rest days** — 6 consecutive active days earn 1 rest day, 12 earn 2; no fixed rest weekday or monthly saver;
   - validation = Vitest unit tests + manual RLS/E2E + quality gates.
5. Write `requirements.md`, `plan.md`, and `validation.md` in `specs/2026-11-27-phase-4-retention-offline/`.
6. Commit the spec on this branch before implementation.

## Task Group 2: Migration `0012_phase4_retention.sql`

1. Add `profiles` columns: `timezone`, `week_start`, `weekly_goal_type`, `weekly_goal_target`, `profile_visibility`. Do **not** add rest-day or reminder columns.
2. Add `enrollments.target_date` and `enrollments.completion_awarded_at`.
3. Create `daily_activity` with generated `points` column and `(user_id, day desc)` index.
4. Create `user_badges` and `completed_lessons`.
5. Add internal `local_day(uuid)` using the profile timezone with default `Asia/Kolkata`.
6. Add `record_watch(uuid, int)`: reject negative or `>60` seconds, clamp daily seconds at 10800, validate course/published enrollment, write one daily row, and call `check_badges` only when the day's first point is earned or an hour threshold is crossed.
7. Replace `set_item_progress(uuid, uuid, boolean)`:
   - preserve `returns enrollments`;
   - on false→true insert `completed_lessons` with `on conflict do nothing`;
   - add one `lessons_completed` only when a new row was inserted;
   - call `check_badges(auth.uid(), p_course)`;
   - keep the existing enrollment/return behavior.
8. Add `AFTER INSERT` trigger on `notes` for bodies >= 20 chars to add one `notes_written`; never decrement on edit/delete.
9. Add `BEFORE UPDATE` trigger on `enrollments` to award one `courses_completed` when `completed_at` flips null→value and `completion_awarded_at` is null; set the marker in `NEW` and call `check_badges`.
10. Add `set_course_target_date(uuid, date)` with ownership validation.
11. Add `check_badges(uuid, uuid default null)` for all badge keys in `requirements.md`, including earned-rest-day streaks and `early_return`.
12. Add `get_public_profile(uuid)` exposing only opt-in badges + completed courses.
13. Enable RLS on all three new tables with owner-select-only policies and no client write policies; revoke public grants and grant execute narrowly.
14. Add one-time idempotent backfill from existing `enrollments.completed_item_ids`, `enrollments.completed_at`, and qualifying `notes` into `completed_lessons`/`daily_activity`; do not backfill watch seconds; run badge checks for backfilled users.
15. Document manual execution after `0009`–`0011` in handover docs.

## Task Group 3: Types, pure logic & Vitest

1. Add Vitest as a dev dependency and a `test` script.
2. Extend `lib/types/database.ts`: `Profile` additions, `Enrollment.target_date/completion_awarded_at`, `DailyActivity`, `UserBadge`, `BadgeDefinition`, `PublicProfile`.
3. Create `lib/activity.ts` with pure helpers:
   - `pointsForDay(row)`;
   - `heatmapLevel(points)`;
   - `computeStreaks(days, today)` (earned rest credits: 1 per 6 consecutive active days);
   - `weekRange(today, weekStart)`;
   - `weeklyProgress(days, goal, weekStart)`;
   - `paceMessage(remainingLessons, targetDate, today)`.
4. Create `lib/badges.ts` with English key/label/description metadata only; no DB definitions.
5. Add unit tests covering all rows/caps in the points table, heatmap thresholds, earned-rest-day streaks (6/12 days, covered/uncovered gaps, today/yesterday, year boundary), week-start boundaries, and pace messages.
6. Run `npm test` until green.

## Task Group 4: Watch-time capture wiring

1. Extend `YouTubePlayer` props with an `onWatchedSeconds(seconds: number)` callback.
2. In the existing 3-second playing-state check, emit only the small positive time delta while `PLAYING`; cap each sample at 5 seconds and emit 0 after a large seek.
3. Stop emitting on pause, ended, hidden tab, and unmount.
4. In `LearnWorkspace`, buffer emitted seconds and call `record_watch` every 30 seconds, on pause/ended, and on `visibilitychange`; reset the buffer after each successful flush.
5. Keep the existing `save_position` throttle and 3-argument fallback untouched.
6. Do not optimistically overwrite server point totals; invalidate profile/heatmap queries only after a successful flush or progress mutation.

## Task Group 5: Own profile, heatmap & earned-rest streaks

1. Create `app/[locale]/me/profile/page.tsx` behind `requireUser`.
2. Query one `daily_activity` window (365 days + selected year history), one aggregate, own enrollments, recent notes, and badges; no polling.
3. Build `components/ActivityHeatmap.tsx` as CSS grid/SVG:
   - 53×7, week start from profile, year selector;
   - English month/weekday labels via `Intl.DateTimeFormat('en')`;
   - five `--heat-*` theme tokens;
   - hover/tap detail, keyboard arrows, and accessible labels;
   - mobile horizontal scroll showing current week.
4. Build stat tiles and current/longest streak from `lib/activity.ts`, including covered rest-day markers on the heatmap.
5. Add In Progress/Completed shelves and Recent Notes using existing card/empty-state components.
6. Add a settings link to `/me/settings`.

## Task Group 6: Settings & weekly goals

1. Create `/me/settings` with Zod-validated forms for timezone, week start, weekly goal type/target, and `profile_visibility`.
2. Write only through the signed-in session under existing profile RLS; never expose or change `role` (existing `guard_role_change()` stays in force).
3. Add `WeeklyGoalRing` using `weeklyProgress()`; render on `/me` and `/me/profile`.
4. Add a weekly summary card on `/me`: hours, lessons, streak with earned rest days, and one suggested next step.
5. Confirm changing a goal does not rewrite historical rows.

## Task Group 7: Course motivation

1. Add `target_date` editing to the course detail page and `/me` in-progress cards via `set_course_target_date`.
2. Add `ProgressRing` to `LearningCourseCard` and course detail; use `watchProgressPct()` and cached durations for “time left”.
3. Show gentle pace text from `paceMessage()`; no penalties.
4. Add milestone toasts at 25/50/75/100% and track-level completion:
   - compare previous/current progress in client state;
   - show once per session per threshold;
   - no DB writes and no confetti/guilt language.
5. Replace the existing Home continue strip behavior on `/me` with a prominent Continue learning card linking to `/learn/[slug]?item=<id>` and saved position.
6. Add Next in track on completed course surfaces using existing `getTrackEntries()` ordering.
7. Add a 7-day idle nudge banner from `enrollments.updated_at`; in-app only.
8. Add a completed-course summary panel (lessons, hours, notes) on `/courses/[slug]`.

## Task Group 8: Badges & opt-in showcase

1. Award badges server-side via `check_badges`; never delete rows.
2. Render the badge shelf on `/me/profile` with tooltip/title descriptions from `lib/badges.ts`.
3. Create `/u/[userId]` using `get_public_profile`; render only display name, badges, and completed courses.
4. Show a clear private-state message when visibility is `private`.
5. Confirm no heatmap/hours/notes/email are exposed by the RPC or page.

## Task Group 9: Docs, validation & commit

1. Update `HANDOVER.md`, `HANDOVER-PHASE-4.md` (if created), and this spec's `validation.md` with accurate status.
2. Run `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build`.
3. Run the CSS logical-property audit.
4. Complete manual migration/RLS/E2E checks in `validation.md`.
5. Commit on `feat/phase-4-retention-offline`; leave merge to the user after manual validation.

---

## Explicitly excluded

- 4c: email/push reminders, scheduled sender, weekly email, PWA manifest/service worker/offline queue, notes export, curated ayah/hadith list and curator tools.
- Fixed weekly rest weekday, monthly streak saver, and `streak_savers` table — rest days are earned from streaks instead.
- Locales `ml`/`ar`, locale switcher, and translated UI strings.
- Leaderboards, rankings, public heatmap/stats, or public notes/profile merging.
- `SUPABASE_SERVICE_ROLE_KEY`, `YOUTUBE_API_KEY`, `/api/sync`, workflow files, realtime channels, and TanStack polling.
- Physical CSS `left/right` margin/padding/border/text-align/positioning.
