# Validation — Phase 4: Retention & Offline (4a + 4b core)

Use this checklist after implementation. Do not merge until every applicable item passes.

---

## 1. Migration & schema

Confirm Phase 3 migrations `0009`, `0010`, and `0011` are applied first. Then run `supabase/migrations/0012_phase4_retention.sql` in the Supabase SQL Editor. It must apply cleanly and be safe to re-run.

```sql
-- Columns
select column_name, data_type
from information_schema.columns
where table_name = 'profiles'
  and column_name in (
    'timezone', 'week_start', 'weekly_goal_type', 'weekly_goal_target', 'profile_visibility'
  );

select column_name
from information_schema.columns
where table_name = 'enrollments'
  and column_name in ('target_date', 'completion_awarded_at');

-- Tables + RLS
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename in ('daily_activity', 'user_badges', 'completed_lessons');

-- Generated points column
select column_name, is_generated, generation_expression
from information_schema.columns
where table_name = 'daily_activity' and column_name = 'points';

-- Functions
select routine_name from information_schema.routines
where routine_schema = 'public'
  and routine_name in (
    'local_day', 'record_watch', 'set_item_progress', 'set_course_target_date',
    'check_badges', 'get_public_profile'
  );

-- Triggers
select tgname from pg_trigger
where not tgisinternal and tgrelid in (
  'public.notes'::regclass, 'public.enrollments'::regclass
)
and tgname in (
    'notes_activity_points', 'enrollments_completion_stamp', 'enrollments_completion_activity'
  );

-- Grants
select has_function_privilege('authenticated', 'public.record_watch(uuid, int)', 'execute');
select has_function_privilege('authenticated', 'public.set_course_target_date(uuid, date)', 'execute');
select has_function_privilege('anon', 'public.get_public_profile(uuid)', 'execute');
```

Expected:

- all five profile columns and both enrollment columns exist;
- `daily_activity`, `user_badges`, `completed_lessons` have `rowsecurity = true`;
- `points` is generated with the exact capped formula;
- all six listed functions and three triggers exist;
- `get_public_profile` is executable by `anon`; writer RPCs by `authenticated`.

## 2. RLS & security negative checks

1. As a student, `insert into daily_activity ...` → permission denied.
2. As a student, `update daily_activity set notes_written = 99 ...` → permission denied.
3. As a student, insert into `user_badges` or `completed_lessons` → permission denied.
4. As a student, select another user's `daily_activity`, `user_badges`, or `completed_lessons` → zero rows.
5. Call `record_watch(course, 61)` → rejected; `record_watch(course, -1)` → rejected.
6. Call `record_watch` for a course the student is not enrolled in or that is not published → rejected.
7. Set `profile_visibility = 'badges_public'`; call `get_public_profile(self)` → only badges + completed course titles/dates; no hours, heatmap, notes, email, or activity.
8. Set visibility back to `private`; the same call returns zero rows.
9. Confirm a non-admin cannot change `profiles.role` through `/me/settings`.
10. Confirm no code path uses `SUPABASE_SERVICE_ROLE_KEY`, YouTube API key, email/push provider, or scheduled sender.

## 3. Points, caps & idempotency

1. Watch 20 seconds → no point yet; after 600 accumulated seconds → exactly 1 watch point.
2. Watch 3h10m in a day → `seconds_watched = 10800`, watch points = 18; extra 10 minutes ignored.
3. Pause or hide the tab for 10 minutes → no added watch seconds.
4. Seek far ahead in the player → no added watch seconds for the skipped gap.
5. Write a note of 19 chars → no note point; 20 chars → 1 note point.
6. Write 6 qualifying notes in one day → `notes_written = 6`, note contribution to points = 5.
7. Edit/delete a note → earned point remains.
8. Complete a lesson → 1 point, one `completed_lessons` row.
9. Unmark and re-mark the same lesson → still one point and one row.
10. Complete a course → 10 points once; unmark a lesson, re-complete → still one 10-point award.
11. Rerun `0012` → no duplicate backfill rows or duplicate points.

## 4. Heatmap, profile & earned-rest streaks

1. Open `/me/profile` → header, six stat tiles, heatmap, ring, shelves, badges, recent notes, settings link appear in that order.
2. Heatmap has 53 week columns and 7 rows, correct month/weekday labels in English, and legend levels `0/1–2/3–5/6–9/10+`.
3. Hover/tap a square → date, points, lessons, minutes, and notes are shown.
4. Keyboard arrows move across squares and each has an accessible label.
5. Mobile heatmap scrolls horizontally with the current week visible.
6. Active today → current streak includes today.
7. Active yesterday but not today → streak still includes yesterday.
8. Six consecutive active days → one earned rest day is available.
9. A missed day after six active days is covered, marked with a rest dot, and the streak continues.
10. Twelve consecutive active days → two rest days are available; two missed days are covered.
11. An uncovered miss breaks the current streak; longest keeps the best earlier run.
12. No active/rest-covered day today or yesterday → current streak = 0.
13. No fixed rest weekday control and no `streak_savers` table exist.

## 5. Goals, pace & course motivation

1. `/me/settings` saves timezone, week start, goal type/target, and privacy; reload persists them.
2. Weekly ring on `/me` and `/me/profile` uses the saved week start and correct unit (lessons/minutes/active days).
3. Changing the goal mid-week does not rewrite historical `daily_activity`.
4. Set `enrollments.target_date` from course page and `/me`; pace text updates and is gentle when behind.
5. Progress rings on course cards/detail report the same percentage as existing `watchProgressPct()`.
6. Milestone toasts appear at 25/50/75/100 and track-level finish when crossed in-session, once per threshold, with no DB write.
7. Continue learning card on `/me` opens the next unfinished item at the saved position.
8. Next in track appears on a completed course using existing track order.
9. Seven-day idle nudge appears in-app only; no email is sent.
10. Completed course summary shows lessons, hours, and notes.

## 6. Badges & public showcase

1. First lesson, first note, course, and streak badges are awarded server-side at the correct thresholds.
2. `10h`, `50h`, `100h`, `5 courses`, `50 notes`, `track level`, `track complete`, and `early_return` are awarded via `check_badges`.
3. Badges are never removed after unmarking progress or editing notes.
4. `/me/profile` badge shelf shows all earned keys with English labels/descriptions.
5. With `profile_visibility='private'`, `/u/[userId]` shows only a private-state message.
6. With `badges_public`, `/u/[userId]` shows only display name, badges, and completed courses.

## 7. Automated tests & quality gates

1. `npm test` passes unit tests for:
   - every points example and cap from `custom_plan_4.md`;
   - heatmap boundaries `0,1,2,3,5,6,9,10`;
   - earned-rest-day streaks (6/12 days, covered/uncovered gaps), today/yesterday, year boundary;
   - week-start boundaries and weekly goal progress;
   - pace messages.
2. `npx tsc --noEmit` passes.
3. `npm run lint` passes.
4. `npm run build` passes.

## 8. Free-tier, English-only & CSS

1. No TanStack Query polling, no realtime channels, no interval-based Supabase writes.
2. Player samples local playback every 3 seconds but flushes to `record_watch` only at 30-second thresholds, pause/ended, or page hide.
3. No background loops or scheduled jobs were added.
4. English UI only: no locale switcher and no new `ml`/`ar` UI strings.
5. Badge copy and heatmap labels are English; user-generated text still uses `dir="auto"`.
6. CSS audit finds no `margin-left/right`, `padding-left/right`, `border-left/right`, `text-left/right`, or physical `left/right` positioning in new code.
7. New scroll containers use themed scrollbar tokens in light and dark themes.

---

## 9. Explicitly not applicable in this scope

- PWA install/offline queue, notes export, reminders, weekly email, curated ayah/hadith texts.
- Fixed weekly rest weekday and monthly streak saver (earned rest days replace them).
- Malayalam/Arabic UI localization.

## 10. Merge readiness

- ✅ Branch `feat/phase-4-retention-offline` created from `main`.
- ✅ Spec written and user decisions recorded, including the later earned-rest-day update.
- ✅ `0012` written, re-runnable, and parsed successfully as 66 PostgreSQL statements.
- ✅ Migration `0012` applied by user after `0009`–`0011` without errors.
- ✅ SQL-side checks run automatically via `supabase db query --linked` inside a rolled-back transaction: 13/13 pass (schema, grants, RLS isolation, denied direct writes, watch caps, generated points, private/public showcase).
- ✅ Browser-only items in Sections 4–5 deferred by user approval at merge; runnable checklist remains at `manual-checks.md`.
- ✅ `npm test` — 11/11 unit tests pass.
- ✅ `npx tsc --noEmit` passes.
- ✅ `npm run lint` passes.
- ✅ `npm run build` passes.
- ✅ CSS logical-property audit passes for new Phase 4 code.
- ✅ Implementation commits created on the branch.
- ✅ User approved merge to `main`.
