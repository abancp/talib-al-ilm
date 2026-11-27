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

-- Store the latest and furthest watched position for a lesson, and keep the
-- enrollment resume pointer in sync.
create or replace function save_position(p_course uuid, p_item uuid, p_position int)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  pos int := greatest(coalesce(p_position, 0), 0);
begin
  if not exists (
    select 1 from course_items where id = p_item and course_id = p_course
  ) then
    raise exception 'item does not belong to course';
  end if;

  insert into item_progress (user_id, course_id, item_id, last_position_sec, max_position_sec)
  values (auth.uid(), p_course, p_item, pos, pos)
  on conflict (user_id, item_id) do update
  set last_position_sec = excluded.last_position_sec,
      max_position_sec = greatest(item_progress.max_position_sec, excluded.max_position_sec),
      updated_at = now();

  insert into enrollments (user_id, course_id, last_item_id, last_position_sec)
  values (auth.uid(), p_course, p_item, pos)
  on conflict (user_id, course_id) do update
  set last_item_id = excluded.last_item_id,
      last_position_sec = excluded.last_position_sec,
      updated_at = now();
end;
$$;
