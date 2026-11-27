-- Per-lesson YouTube watch progress. The existing enrollments.last_position_sec
-- keeps the single "resume here" pointer; this table remembers every lesson.
create table if not exists item_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  course_id uuid not null references courses (id) on delete cascade,
  item_id uuid not null references course_items (id) on delete cascade,
  last_position_sec int not null default 0 check (last_position_sec >= 0),
  max_position_sec int not null default 0 check (max_position_sec >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

create index if not exists item_progress_course_idx on item_progress (user_id, course_id);

alter table item_progress enable row level security;

drop policy if exists item_progress_select on item_progress;
create policy item_progress_select on item_progress
  for select using (auth.uid() = user_id);

drop policy if exists item_progress_insert on item_progress;
create policy item_progress_insert on item_progress
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists item_progress_update on item_progress;
create policy item_progress_update on item_progress
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists item_progress_delete on item_progress;
create policy item_progress_delete on item_progress
  for delete to authenticated using (auth.uid() = user_id);

-- Store the latest and furthest watched position for a lesson, keep the
-- enrollment resume pointer in sync, and repair a missing YouTube duration.
--
-- This runs as a security definer only so a learner can repair duration_sec on
-- an already-published lesson. It is deliberately narrow: the item must belong
-- to the requested published course, the caller must be authenticated, and
-- writes are skipped entirely when nothing meaningful changed. That keeps the
-- free-tier database write count low (the client throttles calls to ~2/min).
create or replace function save_position(
  p_course uuid,
  p_item uuid,
  p_position int,
  p_duration int default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  pos int := greatest(coalesce(p_position, 0), 0);
  dur int := greatest(coalesce(p_duration, 0), 0);
  existing_last int;
  existing_max int;
  stored_duration int;
  duration_changed boolean := false;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  select ci.duration_sec
  into stored_duration
  from course_items ci
  join courses c on c.id = ci.course_id
  where ci.id = p_item
    and ci.course_id = p_course
    and c.status = 'published';

  if not found then
    raise exception 'item does not belong to a published course';
  end if;

  if dur > 5 and dur <= 86400
     and (coalesce(stored_duration, 0) = 0 or abs(coalesce(stored_duration, 0) - dur) > 5) then
    duration_changed := true;
  end if;

  select last_position_sec, max_position_sec
  into existing_last, existing_max
  from item_progress
  where user_id = auth.uid() and item_id = p_item;

  -- Nothing to do: same resume point, no forward movement, no duration repair.
  if existing_last is not null
     and existing_last = pos
     and coalesce(existing_max, 0) >= pos
     and not duration_changed then
    return;
  end if;

  insert into item_progress (user_id, course_id, item_id, last_position_sec, max_position_sec)
  values (auth.uid(), p_course, p_item, pos, pos)
  on conflict (user_id, item_id) do update
  set last_position_sec = excluded.last_position_sec,
      max_position_sec = greatest(item_progress.max_position_sec, excluded.max_position_sec),
      updated_at = now();

  -- Only touch enrollments when the resume point actually moved.
  if existing_last is null or existing_last <> pos then
    insert into enrollments (user_id, course_id, last_item_id, last_position_sec)
    values (auth.uid(), p_course, p_item, pos)
    on conflict (user_id, course_id) do update
    set last_item_id = excluded.last_item_id,
        last_position_sec = excluded.last_position_sec,
        updated_at = now();
  end if;

  if duration_changed then
    update course_items
    set duration_sec = dur
    where id = p_item;
  end if;
end;
$$;

revoke all on function save_position(uuid, uuid, int, int) from public;
grant execute on function save_position(uuid, uuid, int, int) to authenticated;
