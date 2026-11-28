# Manual checks — Phase 4 core

Run these after `0012_phase4_retention.sql` is applied. The SQL snippets below are copy-paste safe: they pick the most recently created user and one of that user's published enrolled courses automatically. If you have several users, change the `auth.users` query to select yours.

Reply with the line numbers that fail, or `PASS` if all pass.

---

## A. Supabase SQL Editor checks (as postgres)

### A0. Identify your test user and course

```sql
select id, email from auth.users order by created_at desc limit 1;

select e.course_id, c.slug
from enrollments e
join courses c on c.id = e.course_id
where e.user_id = (select id from auth.users order by created_at desc limit 1)
  and c.status = 'published'
limit 1;
```

Use these IDs for the browser URL in B14.

### A1. Schema

```sql
select column_name
from information_schema.columns
where table_name = 'profiles'
  and column_name in ('timezone', 'week_start', 'weekly_goal_type', 'weekly_goal_target', 'profile_visibility');

select column_name
from information_schema.columns
where table_name = 'enrollments'
  and column_name in ('target_date', 'completion_awarded_at');

select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename in ('daily_activity', 'user_badges', 'completed_lessons');

select column_name, is_generated, generation_expression
from information_schema.columns
where table_name = 'daily_activity' and column_name = 'points';

select routine_name
from information_schema.routines
where routine_schema = 'public'
  and routine_name in (
    'local_day', 'record_watch', 'set_item_progress', 'set_course_target_date',
    'check_badges', 'get_public_profile'
  );

select tgname
from pg_trigger
where not tgisinternal
  and tgrelid in ('public.notes'::regclass, 'public.enrollments'::regclass)
  and tgname in (
    'notes_activity_points', 'enrollments_completion_stamp', 'enrollments_completion_activity'
  );

select has_function_privilege('authenticated', 'public.record_watch(uuid, int)', 'execute');
select has_function_privilege('authenticated', 'public.set_course_target_date(uuid, date)', 'execute');
select has_function_privilege('anon', 'public.get_public_profile(uuid)', 'execute');
```

**PASS when:** 5 profile columns, 2 enrollment columns, 3 RLS-enabled tables, generated `points`, 6 functions, 3 triggers, and all three privileges return true.

### A2. RLS negative checks

Run each snippet separately so the expected error is visible.

```sql
begin;
select set_config(
  'request.jwt.claims',
  (select jsonb_build_object('sub', id, 'role', 'authenticated')::text
   from auth.users order by created_at desc limit 1),
  true
);
set local role authenticated;
select auth.uid();
select count(*) from daily_activity where user_id <> auth.uid();
select count(*) from user_badges where user_id <> auth.uid();
select count(*) from completed_lessons where user_id <> auth.uid();
rollback;
```

**PASS when:** `auth.uid()` is the ID from A0 and all three counts are `0`.

```sql
begin;
select set_config(
  'request.jwt.claims',
  (select jsonb_build_object('sub', id, 'role', 'authenticated')::text
   from auth.users order by created_at desc limit 1),
  true
);
set local role authenticated;
insert into daily_activity (user_id, day, notes_written) values (auth.uid(), current_date, 99);
rollback;
```

**PASS when:** permission denied.

```sql
begin;
select set_config(
  'request.jwt.claims',
  (select jsonb_build_object('sub', id, 'role', 'authenticated')::text
   from auth.users order by created_at desc limit 1),
  true
);
set local role authenticated;
select record_watch(
  (select course_id from enrollments where user_id = auth.uid() limit 1),
  61
);
rollback;
```

**PASS when:** rejected with `watch seconds must be between 0 and 60`.

```sql
begin;
select set_config(
  'request.jwt.claims',
  (select jsonb_build_object('sub', id, 'role', 'authenticated')::text
   from auth.users order by created_at desc limit 1),
  true
);
set local role authenticated;
select record_watch(
  (select course_id from enrollments where user_id = auth.uid() limit 1),
  60
);
select user_id, day, seconds_watched, notes_written, lessons_completed, courses_completed, points
from daily_activity where user_id = auth.uid() order by day desc limit 1;
rollback;
```

**PASS when:** the row exists and `points` matches the generated capped formula. The rollback prevents this test from changing your real history.

### A3. Public showcase narrowness

```sql
begin;
select set_config(
  'request.jwt.claims',
  (select jsonb_build_object('sub', id, 'role', 'authenticated')::text
   from auth.users order by created_at desc limit 1),
  true
);
set local role authenticated;
update profiles set profile_visibility = 'private' where id = auth.uid();
set local role anon;
select get_public_profile((select id from auth.users order by created_at desc limit 1));
rollback;
```

**PASS when:** `{}`.

```sql
begin;
select set_config(
  'request.jwt.claims',
  (select jsonb_build_object('sub', id, 'role', 'authenticated')::text
   from auth.users order by created_at desc limit 1),
  true
);
set local role authenticated;
update profiles set profile_visibility = 'badges_public' where id = auth.uid();
set local role anon;
select get_public_profile((select id from auth.users order by created_at desc limit 1));
rollback;
```

**PASS when:** JSON has only `displayName`, `badges`, and `completedCourses` — no email, points, seconds, heatmap, notes, or stats.

---

## B. Browser checks

1. `/me` shows the streak pill, idle nudge when applicable, Continue Learning card, weekly ring, summary, bookmarks, and links to Profile/Settings.
2. Continue Learning opens the first unfinished lesson at the saved position.
3. `/me/profile` shows six stat tiles, 53-column heatmap, weekly ring, in-progress/completed shelves, badges, and recent notes.
4. Heatmap arrows move focus; squares show date/points/lessons/minutes/notes; a covered rest day has a small gold dot and the subtitle shows available rest days.
5. Six active days then one missed day keeps the streak; twelve active days covers two missed days; an uncovered miss breaks it.
6. `/me/settings` persists timezone, week start, goal type/target, and privacy after reload. A student cannot change `role`.
7. Weekly ring updates with the saved week start and unit, without rewriting history.
8. Course page target date saves and gentle pace text updates. The same control works from `/me`.
9. Progress rings match the existing percentage; 25/50/75/100 and track-level toasts appear once per session.
10. Watch a lesson briefly: seconds accumulate only while playing. Pause/hide the tab for a minute and confirm the stored seconds do not grow. Seek far ahead and confirm no skipped gap is credited.
11. A 19-character note earns no point; a 20-character note earns one; six qualifying notes contribute only five note points that day.
12. Complete an unmark/remark lesson and a course: points and `completed_lessons`/`completion_awarded_at` stay once-only.
13. Completed course page shows lessons, hours, notes, and Next in track when available.
14. `/u/<user-id-from-A0>` is private when visibility is private and shows only badges + completed courses when opted in.
15. No email/push, no reminders, no PWA/offline controls, no locale switcher, and no leaderboard appear anywhere.
