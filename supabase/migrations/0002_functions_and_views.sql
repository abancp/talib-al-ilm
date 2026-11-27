-- 0002_functions_and_views.sql
-- Auth triggers, role helpers, rate limiting, progress RPCs, note sharing, and search.

create function handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into profiles (id, display_name, avatar_url)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1), ''), 80),
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function handle_new_user();

create function is_curator()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from profiles
    where id = auth.uid() and role in ('curator', 'admin')
  )
$$;

create function is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from profiles
    where id = auth.uid() and role = 'admin'
  )
$$;

create function guard_role_change()
returns trigger
language plpgsql
as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null and not is_admin() then
    raise exception 'only an admin can change roles';
  end if;
  return new;
end;
$$;

create trigger profiles_guard_role
before update on profiles
for each row execute function guard_role_change();

create function refresh_course_stats()
returns trigger
language plpgsql
as $$
declare
  target uuid;
begin
  target := coalesce(new.course_id, old.course_id);
  update courses c
  set item_count = s.cnt,
      total_duration_sec = s.dur
  from (
    select count(*)::int as cnt, coalesce(sum(duration_sec), 0)::int as dur
    from course_items
    where course_id = target
  ) s
  where c.id = target;
  return null;
end;
$$;

create trigger course_items_stats
after insert or update or delete on course_items
for each row execute function refresh_course_stats();

create function limit_writes()
returns trigger
language plpgsql
as $$
declare
  recent int;
begin
  execute format(
    'select count(*) from %I where user_id = $1 and created_at > now() - interval ''1 hour''',
    tg_table_name
  ) into recent using new.user_id;
  if recent >= tg_argv[0]::int then
    raise exception 'rate limit reached, try again later';
  end if;
  return new;
end;
$$;

create trigger notes_rate_limit
before insert on notes
for each row execute function limit_writes('100');

create trigger suggestions_rate_limit
before insert on suggestions
for each row execute function limit_writes('10');

create trigger reports_rate_limit
before insert on reports
for each row execute function limit_writes('20');

create function set_item_progress(p_course uuid, p_item uuid, p_done boolean)
returns enrollments
language plpgsql
as $$
declare
  e enrollments;
  total int;
begin
  if not exists (
    select 1 from course_items where id = p_item and course_id = p_course
  ) then
    raise exception 'item does not belong to course';
  end if;

  insert into enrollments (user_id, course_id)
  values (auth.uid(), p_course)
  on conflict do nothing;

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

create function save_position(p_course uuid, p_item uuid, p_position int)
returns void
language sql
as $$
  insert into enrollments (user_id, course_id, last_item_id, last_position_sec)
  values (auth.uid(), p_course, p_item, greatest(p_position, 0))
  on conflict (user_id, course_id) do update
  set last_item_id = excluded.last_item_id,
      last_position_sec = excluded.last_position_sec,
      updated_at = now()
$$;

create function get_shared_note(p_token uuid)
returns table (
  id uuid,
  course_id uuid,
  item_id uuid,
  timestamp_sec int,
  body_md text,
  author_name text,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select n.id, n.course_id, n.item_id, n.timestamp_sec, n.body_md, p.display_name, n.created_at
  from notes n
  join profiles p on p.id = n.user_id
  where n.share_token = p_token
    and n.visibility in ('link', 'public')
$$;

create view public_notes as
select n.id, n.course_id, n.item_id, n.timestamp_sec, n.body_md, n.created_at,
       p.display_name as author_name
from notes n
join profiles p on p.id = n.user_id
join courses c on c.id = n.course_id
where n.visibility = 'public' and c.status = 'published';

create function search_courses(
  q text default null,
  p_subject uuid default null,
  p_level course_level default null,
  p_language text default null,
  p_tag uuid default null,
  p_limit int default 20,
  p_offset int default 0
)
returns setof courses
language sql
stable
as $$
  with params as (
    select normalize_ar(trim(coalesce(q, ''))) as nq
  )
  select c.*
  from courses c, params
  where c.status = 'published'
    and (p_subject is null or c.subject_id = p_subject)
    and (p_level is null or c.level = p_level)
    and (p_language is null or c.language = p_language)
    and (p_tag is null or exists (
      select 1 from course_tags ct where ct.course_id = c.id and ct.tag_id = p_tag
    ))
    and (
      params.nq = ''
      or c.search_text like '%' || params.nq || '%'
      or similarity(c.search_text, params.nq) > 0.2
      or exists (
        select 1 from scholars s
        where s.id = c.scholar_id
          and normalize_ar(s.name_en || ' ' || coalesce(s.name_ml, '') || ' ' || coalesce(s.name_ar, ''))
              like '%' || params.nq || '%'
      )
      or exists (
        select 1 from books b
        where b.id = c.book_id
          and normalize_ar(b.title_en || ' ' || coalesce(b.title_ml, '') || ' ' || coalesce(b.title_ar, ''))
              like '%' || params.nq || '%'
      )
    )
  order by
    case when params.nq = '' then 0 else similarity(c.search_text, params.nq) end desc,
    c.published_at desc nulls last
  limit least(p_limit, 50)
  offset greatest(p_offset, 0)
$$;
