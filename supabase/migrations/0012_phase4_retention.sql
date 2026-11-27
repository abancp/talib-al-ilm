-- Phase 4 core: private activity points, earned-rest streaks, goals, and badges.
-- Manual execution in the Supabase SQL Editor after 0009, 0010, and 0011.
-- Re-runnable: additive columns/tables, drop-before-create policies/triggers,
-- create-or-replace functions, and idempotent backfill.

-- ---------------------------------------------------------------------------
-- Schema
-- ---------------------------------------------------------------------------

alter table profiles add column if not exists timezone text not null default 'Asia/Kolkata';
alter table profiles add column if not exists week_start smallint not null default 0;
alter table profiles add column if not exists weekly_goal_type text;
alter table profiles add column if not exists weekly_goal_target int;
alter table profiles add column if not exists profile_visibility text not null default 'private';

alter table profiles drop constraint if exists profiles_week_start_range;
alter table profiles add constraint profiles_week_start_range
  check (week_start between 0 and 6);

alter table profiles drop constraint if exists profiles_weekly_goal_type_valid;
alter table profiles add constraint profiles_weekly_goal_type_valid
  check (weekly_goal_type is null or weekly_goal_type in ('lessons', 'minutes', 'days'));

alter table profiles drop constraint if exists profiles_weekly_goal_target_range;
alter table profiles add constraint profiles_weekly_goal_target_range
  check (weekly_goal_target is null or weekly_goal_target between 1 and 100);

alter table profiles drop constraint if exists profiles_visibility_valid;
alter table profiles add constraint profiles_visibility_valid
  check (profile_visibility in ('private', 'badges_public'));

alter table enrollments add column if not exists target_date date;
alter table enrollments add column if not exists completion_awarded_at timestamptz;

create table if not exists daily_activity (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  seconds_watched int not null default 0 check (seconds_watched >= 0),
  lessons_completed int not null default 0 check (lessons_completed >= 0),
  notes_written int not null default 0 check (notes_written >= 0),
  courses_completed int not null default 0 check (courses_completed >= 0),
  last_course_id uuid references courses (id) on delete set null,
  points int generated always as (
    least(seconds_watched, 10800) / 600
    + lessons_completed
    + least(notes_written, 5)
    + courses_completed * 10
  ) stored,
  primary key (user_id, day)
);

create index if not exists daily_activity_recent_idx on daily_activity (user_id, day desc);

create table if not exists user_badges (
  user_id uuid not null references auth.users (id) on delete cascade,
  badge_key text not null,
  earned_at timestamptz not null default now(),
  primary key (user_id, badge_key)
);

create table if not exists completed_lessons (
  user_id uuid not null references auth.users (id) on delete cascade,
  item_id uuid not null references course_items (id) on delete cascade,
  first_completed_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

-- ---------------------------------------------------------------------------
-- Internal time helpers
-- ---------------------------------------------------------------------------

create or replace function profile_timezone(p_user uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select case
    when exists (select 1 from pg_timezone_names where name = tz) then tz
    else 'Asia/Kolkata'
  end
  from (
    select coalesce((select timezone from profiles where id = p_user), 'Asia/Kolkata') as tz
  ) s
$$;

create or replace function local_day(p_user uuid)
returns date
language sql
stable
security definer
set search_path = public
as $$
  select (now() at time zone profile_timezone(p_user))::date
$$;

revoke all on function profile_timezone(uuid) from public;
revoke all on function local_day(uuid) from public;

-- ---------------------------------------------------------------------------
-- Badges: definitions are code-only; only earned rows are stored here.
-- ---------------------------------------------------------------------------

create or replace function check_badges(p_user uuid, p_course uuid default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  metrics record;
  day_row record;
  start_date date;
  end_date date;
  active_count int := 0;
  credits_earned int := 0;
  available_rest int := 0;
  run_length int := 0;
  longest_run int := 0;
  new_credits int;
begin
  if p_user is null then
    return;
  end if;

  -- Today is not a missed day until it ends; badge checks stop at yesterday
  -- when today has no activity yet. The window is capped for free-tier cost.
  end_date := local_day(p_user);
  if not exists (
    select 1 from daily_activity
    where user_id = p_user and day = end_date and points > 0
  ) then
    end_date := end_date - 1;
  end if;
  start_date := greatest(
    coalesce((select min(day) from daily_activity where user_id = p_user), end_date - 365),
    end_date - 399
  );

  for day_row in
    select gs::date as day,
           exists (
             select 1 from daily_activity da
             where da.user_id = p_user and da.day = gs::date and da.points > 0
           ) as is_active
    from generate_series(start_date, end_date, interval '1 day') gs
  loop
    if day_row.is_active then
      active_count := active_count + 1;
      new_credits := (active_count / 6) - credits_earned;
      if new_credits > 0 then
        available_rest := available_rest + new_credits;
        credits_earned := active_count / 6;
      end if;
      run_length := run_length + 1;
      if run_length > longest_run then
        longest_run := run_length;
      end if;
    elsif available_rest > 0 then
      available_rest := available_rest - 1;
      run_length := run_length + 1;
      if run_length > longest_run then
        longest_run := run_length;
      end if;
    else
      run_length := 0;
      active_count := 0;
      credits_earned := 0;
      available_rest := 0;
    end if;
  end loop;

  with totals as (
    select
      coalesce(sum(seconds_watched), 0) as total_seconds,
      coalesce(sum(lessons_completed), 0) as total_lessons,
      coalesce(sum(notes_written), 0) as total_notes
    from daily_activity
    where user_id = p_user
  ),
  course_stats as (
    select
      coalesce(sum(case when completion_awarded_at is not null then 1 else 0 end), 0) as courses_done
    from enrollments
    where user_id = p_user
  ),
  note_stats as (
    select count(*) as qualifying_notes
    from notes
    where user_id = p_user and char_length(coalesce(body_md, '')) >= 20
  ),
  track_levels as (
    select tc.track_id, tc.level, count(*) as total, count(e.course_id) as done
    from track_courses tc
    join courses c on c.id = tc.course_id and c.status = 'published'
    left join enrollments e
      on e.course_id = tc.course_id
     and e.user_id = p_user
     and e.completion_awarded_at is not null
    group by tc.track_id, tc.level
  ),
  track_badges as (
    select
      bool_or(total > 0 and done = total) as any_level_done,
      bool_or(track_total > 0 and track_done = track_total) as any_track_done
    from (
      select l.total, l.done,
             sum(l.total) over (partition by l.track_id) as track_total,
             sum(l.done) over (partition by l.track_id) as track_done
      from track_levels l
    ) tracks
  ),
  m as (
    select
      exists (select 1 from completed_lessons where user_id = p_user) as has_lesson,
      note_stats.qualifying_notes > 0 as has_note,
      longest_run as run_length,
      totals.total_seconds,
      course_stats.courses_done,
      note_stats.qualifying_notes,
      coalesce(track_badges.any_level_done, false) as any_level_done,
      coalesce(track_badges.any_track_done, false) as any_track_done,
      p_course is not null and exists (
        select 1
        from enrollments e
        where e.user_id = p_user
          and e.course_id = p_course
          and e.completed_at is not null
          and e.completed_at >= now() - interval '7 days'
          and exists (
            select 1
            from completed_lessons cl
            join course_items ci on ci.id = cl.item_id
            where cl.user_id = p_user
              and ci.course_id = p_course
              and cl.first_completed_at <= e.completed_at - interval '30 days'
          )
      ) as early_return
    from totals, course_stats, note_stats, track_badges
  )
  select * into metrics from m;

  with candidates as (
    select 'first_lesson'::text as badge_key, metrics.has_lesson as earned
    union all select 'first_note', metrics.has_note
    union all select 'streak_3', metrics.run_length >= 3
    union all select 'streak_7', metrics.run_length >= 7
    union all select 'streak_30', metrics.run_length >= 30
    union all select 'streak_100', metrics.run_length >= 100
    union all select 'hours_10', metrics.total_seconds >= 10 * 3600
    union all select 'hours_50', metrics.total_seconds >= 50 * 3600
    union all select 'hours_100', metrics.total_seconds >= 100 * 3600
    union all select 'first_course', metrics.courses_done >= 1
    union all select 'courses_5', metrics.courses_done >= 5
    union all select 'track_level', metrics.any_level_done
    union all select 'track_complete', metrics.any_track_done
    union all select 'note_taker_50', metrics.qualifying_notes >= 50
    union all select 'early_return', metrics.early_return
  )
  insert into user_badges (user_id, badge_key)
  select p_user, badge_key from candidates where earned
  on conflict do nothing;
end;
$$;

revoke all on function check_badges(uuid, uuid) from public;

-- ---------------------------------------------------------------------------
-- Activity writers
-- ---------------------------------------------------------------------------

-- Watch time is credited only in complete, signed-in, enrolled sessions and
-- is clamped both per call (60s) and per day (3h).
create or replace function record_watch(p_course uuid, p_seconds int)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  d date := local_day(auth.uid());
  add_s int;
  prior_points int;
  total_before bigint;
  total_after bigint;
  new_points int;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  if p_seconds is null or p_seconds < 0 or p_seconds > 60 then
    raise exception 'watch seconds must be between 0 and 60';
  end if;
  if not exists (
    select 1
    from enrollments e
    join courses c on c.id = e.course_id
    where e.user_id = auth.uid()
      and e.course_id = p_course
      and c.status = 'published'
  ) then
    raise exception 'course is not available for study';
  end if;

  add_s := greatest(p_seconds, 0);
  select points into prior_points
  from daily_activity
  where user_id = auth.uid() and day = d;
  select coalesce(sum(seconds_watched), 0) into total_before
  from daily_activity
  where user_id = auth.uid();

  insert into daily_activity (user_id, day, seconds_watched, last_course_id)
  values (auth.uid(), d, add_s, p_course)
  on conflict (user_id, day) do update
  set seconds_watched = least(daily_activity.seconds_watched + add_s, 10800),
      last_course_id = excluded.last_course_id;

  select points into new_points
  from daily_activity
  where user_id = auth.uid() and day = d;
  select coalesce(sum(seconds_watched), 0) into total_after
  from daily_activity
  where user_id = auth.uid();

  if coalesce(prior_points, 0) = 0 and new_points > 0
     or total_before / 36000 <> total_after / 36000 then
    perform check_badges(auth.uid());
  end if;
end;
$$;

revoke all on function record_watch(uuid, int) from public;
grant execute on function record_watch(uuid, int) to authenticated;

-- One immutable row per lesson makes the completion point idempotent.
-- This replaces the Phase 1 function while preserving its return shape.
create or replace function set_item_progress(p_course uuid, p_item uuid, p_done boolean)
returns enrollments
language plpgsql
security definer
set search_path = public
as $$
declare
  e enrollments;
  total int;
  lesson_inserted int;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  if not exists (
    select 1
    from course_items ci
    join courses c on c.id = ci.course_id
    where ci.id = p_item and ci.course_id = p_course and c.status = 'published'
  ) then
    raise exception 'item does not belong to an available course';
  end if;

  insert into enrollments (user_id, course_id)
  values (auth.uid(), p_course)
  on conflict do nothing;

  if p_done then
    insert into completed_lessons (user_id, item_id)
    values (auth.uid(), p_item)
    on conflict do nothing;
    get diagnostics lesson_inserted = row_count;

    if lesson_inserted > 0 then
      insert into daily_activity (user_id, day, lessons_completed, last_course_id)
      values (auth.uid(), local_day(auth.uid()), 1, p_course)
      on conflict (user_id, day) do update
      set lessons_completed = daily_activity.lessons_completed + 1,
          last_course_id = excluded.last_course_id;
      perform check_badges(auth.uid(), p_course);
    end if;
  end if;

  select item_count into total from courses where id = p_course;

  update enrollments
  set completed_item_ids = case
        when p_done and not (p_item = any (completed_item_ids))
          then array_append(completed_item_ids, p_item)
        when not p_done
          then array_remove(completed_item_ids, p_item)
        else completed_item_ids
      end,
      updated_at = now()
  where user_id = auth.uid() and course_id = p_course
  returning * into e;

  update enrollments
  set completed_at = case
        when total > 0 and cardinality(e.completed_item_ids) >= total
          then coalesce(e.completed_at, now())
        else null
      end
  where user_id = auth.uid() and course_id = p_course
  returning * into e;

  return e;
end;
$$;

revoke all on function set_item_progress(uuid, uuid, boolean) from public;
grant execute on function set_item_progress(uuid, uuid, boolean) to authenticated;

create or replace function notes_activity_points()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' and char_length(coalesce(new.body_md, '')) >= 20 then
    insert into daily_activity (user_id, day, notes_written)
    values (new.user_id, local_day(new.user_id), 1)
    on conflict (user_id, day) do update
    set notes_written = daily_activity.notes_written + 1;
    perform check_badges(new.user_id);
  end if;
  return new;
end;
$$;

drop trigger if exists notes_activity_points on notes;
create trigger notes_activity_points
  after insert on notes
  for each row execute function notes_activity_points();

-- Stamp first, then award after the row is visible to check_badges.
create or replace function enrollments_completion_stamp()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'UPDATE'
     and old.completed_at is null
     and new.completed_at is not null
     and new.completion_awarded_at is null then
    new.completion_awarded_at := now();
  end if;
  return new;
end;
$$;

create or replace function enrollments_completion_activity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'UPDATE'
     and old.completed_at is null
     and new.completed_at is not null
     and new.completion_awarded_at is not null then
    insert into daily_activity (user_id, day, courses_completed, last_course_id)
    values (new.user_id, local_day(new.user_id), 1, new.course_id)
    on conflict (user_id, day) do update
    set courses_completed = daily_activity.courses_completed + 1,
        last_course_id = excluded.last_course_id;
    perform check_badges(new.user_id, new.course_id);
  end if;
  return new;
end;
$$;

drop trigger if exists enrollments_completion_stamp on enrollments;
drop trigger if exists enrollments_completion_activity on enrollments;
create trigger enrollments_completion_stamp
  before update on enrollments
  for each row execute function enrollments_completion_stamp();
create trigger enrollments_completion_activity
  after update on enrollments
  for each row execute function enrollments_completion_activity();

create or replace function set_course_target_date(p_course uuid, p_date date)
returns enrollments
language plpgsql
security definer
set search_path = public
as $$
declare
  e enrollments;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  update enrollments
  set target_date = p_date, updated_at = now()
  where user_id = auth.uid() and course_id = p_course
  returning * into e;

  if not found then
    raise exception 'enrollment not found';
  end if;
  return e;
end;
$$;

revoke all on function set_course_target_date(uuid, date) from public;
grant execute on function set_course_target_date(uuid, date) to authenticated;

-- ---------------------------------------------------------------------------
-- Opt-in public showcase: badges and completed courses only.
-- ---------------------------------------------------------------------------

create or replace function get_public_profile(p_user uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select case
    when not exists (
      select 1 from profiles
      where id = p_user and profile_visibility = 'badges_public'
    ) then '{}'::jsonb
    else jsonb_build_object(
      'displayName', (select display_name from profiles where id = p_user),
      'badges', coalesce((
        select jsonb_agg(jsonb_build_object('key', badge_key, 'earnedAt', earned_at)
                         order by earned_at)
        from user_badges where user_id = p_user
      ), '[]'::jsonb),
      'completedCourses', coalesce((
        select jsonb_agg(jsonb_build_object(
          'title', c.title,
          'slug', c.slug,
          'completedAt', e.completed_at
        ) order by e.completed_at desc)
        from enrollments e
        join courses c on c.id = e.course_id and c.status = 'published'
        where e.user_id = p_user and e.completion_awarded_at is not null
      ), '[]'::jsonb)
    )
  end
$$;

revoke all on function get_public_profile(uuid) from public;
grant execute on function get_public_profile(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- RLS: owner reads only. There are deliberately no client write policies.
-- ---------------------------------------------------------------------------

alter table daily_activity enable row level security;
alter table user_badges enable row level security;
alter table completed_lessons enable row level security;

drop policy if exists daily_activity_own_read on daily_activity;
create policy daily_activity_own_read on daily_activity
  for select using (user_id = auth.uid());

drop policy if exists user_badges_own_read on user_badges;
create policy user_badges_own_read on user_badges
  for select using (user_id = auth.uid());

drop policy if exists completed_lessons_own_read on completed_lessons;
create policy completed_lessons_own_read on completed_lessons
  for select using (user_id = auth.uid());

revoke all on daily_activity, user_badges, completed_lessons from public, anon, authenticated;
grant select on daily_activity, user_badges, completed_lessons to authenticated;
revoke all on function notes_activity_points() from public;
revoke all on function enrollments_completion_stamp() from public;
revoke all on function enrollments_completion_activity() from public;

-- ---------------------------------------------------------------------------
-- One-time backfill. Watch seconds cannot be reconstructed honestly, so only
-- known lesson/course/note events are seeded. Re-running never reduces totals.
-- ---------------------------------------------------------------------------

insert into completed_lessons (user_id, item_id, first_completed_at)
select distinct e.user_id, item_id, coalesce(e.updated_at, now())
from enrollments e, unnest(coalesce(e.completed_item_ids, '{}'::uuid[])) as item_id
on conflict do nothing;

update enrollments
set completion_awarded_at = coalesce(completion_awarded_at, completed_at)
where completed_at is not null and completion_awarded_at is null;

insert into daily_activity (user_id, day, lessons_completed)
select e.user_id,
       (e.updated_at at time zone profile_timezone(e.user_id))::date,
       count(*)
from enrollments e, unnest(coalesce(e.completed_item_ids, '{}'::uuid[])) as item_id
group by e.user_id, (e.updated_at at time zone profile_timezone(e.user_id))::date
on conflict (user_id, day) do update
set lessons_completed = greatest(daily_activity.lessons_completed, excluded.lessons_completed);

insert into daily_activity (user_id, day, courses_completed)
select e.user_id,
       (e.completed_at at time zone profile_timezone(e.user_id))::date,
       count(*)
from enrollments e
where e.completion_awarded_at is not null and e.completed_at is not null
group by e.user_id, (e.completed_at at time zone profile_timezone(e.user_id))::date
on conflict (user_id, day) do update
set courses_completed = greatest(daily_activity.courses_completed, excluded.courses_completed);

insert into daily_activity (user_id, day, notes_written)
select n.user_id,
       (n.created_at at time zone profile_timezone(n.user_id))::date,
       count(*)
from notes n
where char_length(coalesce(n.body_md, '')) >= 20
group by n.user_id, (n.created_at at time zone profile_timezone(n.user_id))::date
on conflict (user_id, day) do update
set notes_written = greatest(daily_activity.notes_written, excluded.notes_written);

do $$
declare
  u uuid;
begin
  for u in select distinct user_id from daily_activity loop
    perform check_badges(u);
  end loop;
end $$;
