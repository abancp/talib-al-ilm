-- Phase 3: community notes moderation, description search, and bookmark RPC.
-- Manual execution in the Supabase SQL Editor after 0008. Re-runnable.

do $$
begin
  if not exists (select 1 from pg_type where typname = 'note_public_state') then
    create type note_public_state as enum ('none', 'requested', 'published', 'rejected');
  end if;
end $$;

alter table notes add column if not exists public_state note_public_state not null default 'none';
alter table notes add column if not exists public_description text;
alter table notes add column if not exists review_note text;
alter table notes add column if not exists reviewed_by uuid references auth.users (id) on delete set null;
alter table notes add column if not exists reviewed_at timestamptz;

alter table notes drop constraint if exists notes_public_description_len;
alter table notes add constraint notes_public_description_len
  check (public_description is null or char_length(public_description) between 3 and 160);

alter table notes drop constraint if exists notes_review_note_len;
alter table notes add constraint notes_review_note_len
  check (review_note is null or char_length(review_note) <= 300);

create index if not exists notes_public_description_trgm_idx
  on notes using gin (public_description gin_trgm_ops)
  where public_state = 'published';

-- Keep private notes private. Only curators/admins may publish or unpublish,
-- and published note content is locked until it is unpublished again.
create or replace function notes_public_guard_fn()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  actor_is_curator boolean := is_curator();
  review_fields_changed boolean;
begin
  if tg_op = 'INSERT' then
    if not actor_is_curator then
      if new.visibility = 'public' then
        raise exception 'students cannot publish notes directly';
      end if;
      if new.public_state not in ('none', 'requested') then
        raise exception 'invalid initial note state';
      end if;
      if new.public_state = 'requested' then
        new.review_note := null;
        new.reviewed_by := null;
        new.reviewed_at := null;
      end if;
    end if;
    if new.public_state = 'published' then
      new.visibility := 'public';
    end if;
    return new;
  end if;

  review_fields_changed :=
       new.review_note is distinct from old.review_note
    or new.reviewed_by is distinct from old.reviewed_by
    or new.reviewed_at is distinct from old.reviewed_at;

  if not actor_is_curator then
    if new.visibility = 'public' and old.visibility is distinct from 'public' then
      raise exception 'students cannot publish notes directly';
    end if;
    if new.public_state = 'published' then
      raise exception 'only curators can publish notes';
    end if;
    if new.public_state not in ('none', 'requested') then
      raise exception 'invalid note state transition';
    end if;
    if old.public_state = 'published' and (
         new.body_md is distinct from old.body_md
      or new.public_description is distinct from old.public_description
      or new.timestamp_sec is distinct from old.timestamp_sec
    ) then
      raise exception 'published note content is locked';
    end if;
    if new.public_state = 'requested' and old.public_state is distinct from 'requested' then
      new.review_note := null;
      new.reviewed_by := null;
      new.reviewed_at := null;
    elsif review_fields_changed then
      raise exception 'only curators can set review fields';
    end if;
  end if;

  if new.public_state = 'published' then
    new.visibility := 'public';
  elsif old.public_state = 'published'
    and new.public_state is distinct from 'published'
    and new.visibility = 'public' then
    new.visibility := 'private';
  end if;

  return new;
end;
$$;

drop trigger if exists notes_public_guard on notes;
create trigger notes_public_guard
  before insert or update on notes
  for each row execute function notes_public_guard_fn();

-- Public notes are moderated, attributed, and always tied to a published course.
drop view if exists public_notes;
-- PostgreSQL views use their owner's rights by default (security_invoker = false),
-- so this only exposes moderated notes from published courses. Direct notes
-- access remains protected by RLS.
create view public_notes as
select n.id,
       n.course_id,
       n.item_id,
       n.timestamp_sec,
       n.body_md,
       n.public_description,
       n.created_at,
       p.display_name as author_name,
       c.slug as course_slug,
       c.title as course_title
from notes n
join profiles p on p.id = n.user_id
join courses c on c.id = n.course_id
where n.public_state = 'published'
  and c.status = 'published';

grant select on public_notes to anon, authenticated;

-- Token links work for unlisted notes and moderated public notes only.
drop function if exists get_shared_note(uuid);
create function get_shared_note(p_token uuid)
returns table (
  id uuid,
  course_id uuid,
  item_id uuid,
  timestamp_sec int,
  body_md text,
  public_description text,
  author_name text,
  course_slug text,
  course_title text,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select n.id,
         n.course_id,
         n.item_id,
         n.timestamp_sec,
         n.body_md,
         n.public_description,
         p.display_name,
         c.slug,
         c.title,
         n.created_at
  from notes n
  join profiles p on p.id = n.user_id
  join courses c on c.id = n.course_id
  where n.share_token = p_token
    and (n.visibility = 'link' or n.public_state = 'published')
    and c.status = 'published'
$$;

grant execute on function get_shared_note(uuid) to anon, authenticated;

-- Description-only search over published notes. No body-text search and no
-- background polling: the client calls this only after a debounced keystroke.
create or replace function search_public_notes(
  q text default null,
  p_course uuid default null,
  p_limit int default 20,
  p_offset int default 0
)
returns table (
  id uuid,
  course_id uuid,
  item_id uuid,
  timestamp_sec int,
  body_md text,
  public_description text,
  author_name text,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select n.id,
         n.course_id,
         n.item_id,
         n.timestamp_sec,
         n.body_md,
         n.public_description,
         p.display_name,
         n.created_at
  from notes n
  join profiles p on p.id = n.user_id
  join courses c on c.id = n.course_id
  where n.public_state = 'published'
    and c.status = 'published'
    and (p_course is null or n.course_id = p_course)
    and (
      q is null
      or btrim(q) = ''
      or n.public_description ilike '%' || btrim(q) || '%'
    )
  order by n.created_at desc
  limit least(greatest(p_limit, 1), 50)
  offset greatest(p_offset, 0)
$$;

revoke all on function search_public_notes(text, uuid, int, int) from public;
grant execute on function search_public_notes(text, uuid, int, int) to anon, authenticated;

-- One write per bookmark click, with target visibility checked server-side.
create or replace function toggle_bookmark(p_target bookmark_target, p_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  target_is_visible boolean := false;
  already_saved boolean;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  case p_target
    when 'course' then
      select exists (
        select 1 from courses where id = p_id and status = 'published'
      ) into target_is_visible;
    when 'item' then
      select exists (
        select 1
        from course_items ci
        join courses c on c.id = ci.course_id
        where ci.id = p_id and c.status = 'published'
      ) into target_is_visible;
    when 'note' then
      select exists (
        select 1
        from notes n
        join courses c on c.id = n.course_id
        where n.id = p_id
          and c.status = 'published'
          and (n.user_id = auth.uid() or n.public_state = 'published')
      ) into target_is_visible;
    else
      target_is_visible := false;
  end case;

  if not target_is_visible then
    raise exception 'bookmark target is not available';
  end if;

  select exists (
    select 1 from bookmarks
    where user_id = auth.uid()
      and target_type = p_target
      and target_id = p_id
  ) into already_saved;

  if already_saved then
    delete from bookmarks
    where user_id = auth.uid()
      and target_type = p_target
      and target_id = p_id;
    return false;
  end if;

  insert into bookmarks (user_id, target_type, target_id)
  values (auth.uid(), p_target, p_id);
  return true;
end;
$$;

revoke all on function toggle_bookmark(bookmark_target, uuid) from public;
grant execute on function toggle_bookmark(bookmark_target, uuid) to authenticated;
