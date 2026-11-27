-- Phase 3 follow-up: full-course note sets with their own public request/review flow.
-- Manual execution in the Supabase SQL Editor after 0009. Re-runnable.
-- Requires the note_public_state enum and is_curator() from 0001/0002/0009.

create table if not exists note_collections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  course_id uuid not null references courses (id) on delete cascade,
  title text not null check (char_length(title) between 3 and 120),
  description text not null check (char_length(description) between 3 and 160),
  state note_public_state not null default 'none',
  share_token uuid not null unique default gen_random_uuid(),
  review_note text check (char_length(review_note) <= 300),
  reviewed_by uuid references auth.users (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists note_collection_items (
  collection_id uuid not null references note_collections (id) on delete cascade,
  note_id uuid not null references notes (id) on delete cascade,
  position int not null default 0,
  primary key (collection_id, note_id)
);

create index if not exists note_collections_owner_idx on note_collections (user_id, course_id);
create index if not exists note_collection_items_order_idx on note_collection_items (collection_id, position);
create index if not exists note_collections_title_trgm_idx
  on note_collections using gin (title gin_trgm_ops)
  where state = 'published';
create index if not exists note_collections_description_trgm_idx
  on note_collections using gin (description gin_trgm_ops)
  where state = 'published';

drop trigger if exists note_collections_touch on note_collections;
create trigger note_collections_touch
  before update on note_collections
  for each row execute function touch_updated_at();

-- Students build sets from their own notes only. Published sets are locked,
-- and only curators/admins can publish, unpublish, or set review fields.
create or replace function note_collections_public_guard_fn()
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
      if new.state not in ('none', 'requested') then
        raise exception 'invalid initial full-notes state';
      end if;
      if new.state = 'requested' then
        new.review_note := null;
        new.reviewed_by := null;
        new.reviewed_at := null;
      end if;
    end if;
    return new;
  end if;

  review_fields_changed :=
       new.review_note is distinct from old.review_note
    or new.reviewed_by is distinct from old.reviewed_by
    or new.reviewed_at is distinct from old.reviewed_at;

  if not actor_is_curator then
    if new.state = 'published' then
      raise exception 'only curators can publish full notes';
    end if;
    if new.state not in ('none', 'requested') then
      raise exception 'invalid full-notes state transition';
    end if;
    if old.state = 'published' and (
         new.title is distinct from old.title
      or new.description is distinct from old.description
      or new.course_id is distinct from old.course_id
    ) then
      raise exception 'published full notes are locked';
    end if;
    if new.state = 'requested' and old.state is distinct from 'requested' then
      new.review_note := null;
      new.reviewed_by := null;
      new.reviewed_at := null;
    elsif review_fields_changed then
      raise exception 'only curators can set review fields';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists note_collections_public_guard on note_collections;
create trigger note_collections_public_guard
  before insert or update on note_collections
  for each row execute function note_collections_public_guard_fn();

create or replace function note_collection_items_guard_fn()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  collection_owner uuid;
  collection_course uuid;
  collection_state note_public_state;
  note_owner uuid;
  note_course uuid;
begin
  if tg_op = 'DELETE' then
    select user_id, course_id, state
      into collection_owner, collection_course, collection_state
      from note_collections
      where id = old.collection_id;

    if not is_curator() then
      if collection_owner is distinct from auth.uid() then
        raise exception 'not your full-notes set';
      end if;
      if collection_state = 'published' then
        raise exception 'published full notes are locked';
      end if;
    end if;
    return old;
  end if;

  select user_id, course_id, state
    into collection_owner, collection_course, collection_state
    from note_collections
    where id = new.collection_id;

  select user_id, course_id
    into note_owner, note_course
    from notes
    where id = new.note_id;

  if note_owner is null then
    raise exception 'note not found';
  end if;
  if note_course is distinct from collection_course then
    raise exception 'note belongs to a different course';
  end if;

  if not is_curator() then
    if collection_owner is distinct from auth.uid() then
      raise exception 'not your full-notes set';
    end if;
    if note_owner is distinct from auth.uid() then
      raise exception 'note belongs to another student';
    end if;
    if collection_state = 'published' then
      raise exception 'published full notes are locked';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists note_collection_items_guard on note_collection_items;
create trigger note_collection_items_guard
  before insert or update or delete on note_collection_items
  for each row execute function note_collection_items_guard_fn();

alter table note_collections enable row level security;
alter table note_collection_items enable row level security;

drop policy if exists note_collections_own on note_collections;
create policy note_collections_own on note_collections
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists note_collections_moderate on note_collections;
create policy note_collections_moderate on note_collections
  for update using (is_curator()) with check (is_curator());
drop policy if exists note_collections_moderate_read on note_collections;
create policy note_collections_moderate_read on note_collections
  for select using (is_curator());

drop policy if exists note_collection_items_own on note_collection_items;
create policy note_collection_items_own on note_collection_items
  for all
  using (exists (
    select 1 from note_collections nc
    where nc.id = collection_id and nc.user_id = auth.uid()
  ))
  with check (exists (
    select 1 from note_collections nc
    where nc.id = collection_id and nc.user_id = auth.uid()
  ));
drop policy if exists note_collection_items_moderate_read on note_collection_items;
create policy note_collection_items_moderate_read on note_collection_items
  for select using (is_curator());

grant select, insert, update, delete on note_collections to authenticated;
grant select, insert, update, delete on note_collection_items to authenticated;

-- Public discovery: only moderated, published full-notes sets on published courses.
drop view if exists public_note_collections;
create view public_note_collections as
select c.id,
       c.course_id,
       c.title,
       c.description,
       c.share_token,
       c.created_at,
       p.display_name as author_name,
       co.slug as course_slug,
       co.title as course_title,
       count(nci.note_id)::int as note_count
from note_collections c
join profiles p on p.id = c.user_id
join courses co on co.id = c.course_id
left join note_collection_items nci on nci.collection_id = c.id
where c.state = 'published'
  and co.status = 'published'
group by c.id, p.display_name, co.slug, co.title;

grant select on public_note_collections to anon, authenticated;

-- One row per note in the set; the client groups rows by collection_id.
drop function if exists get_shared_note_collection(uuid);
create function get_shared_note_collection(p_token uuid)
returns table (
  collection_id uuid,
  title text,
  description text,
  author_name text,
  course_slug text,
  course_title text,
  state note_public_state,
  note_id uuid,
  timestamp_sec int,
  body_md text,
  "position" int,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select c.id,
         c.title,
         c.description,
         p.display_name,
         co.slug,
         co.title,
         c.state,
         n.id,
         n.timestamp_sec,
         n.body_md,
         nci."position",
         c.created_at
  from note_collections c
  join profiles p on p.id = c.user_id
  join courses co on co.id = c.course_id
  left join note_collection_items nci on nci.collection_id = c.id
  left join notes n on n.id = nci.note_id
  where c.share_token = p_token
    and c.state in ('none', 'requested', 'published')
    and co.status = 'published'
  order by nci."position", n.created_at
$$;

grant execute on function get_shared_note_collection(uuid) to anon, authenticated;

-- Title/description-only search. No body-text search and no polling.
create or replace function search_public_note_collections(
  q text default null,
  p_course uuid default null,
  p_limit int default 20,
  p_offset int default 0
)
returns table (
  id uuid,
  course_id uuid,
  title text,
  description text,
  share_token uuid,
  author_name text,
  note_count int,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select c.id,
         c.course_id,
         c.title,
         c.description,
         c.share_token,
         p.display_name,
         count(nci.note_id)::int,
         c.created_at
  from note_collections c
  join profiles p on p.id = c.user_id
  join courses co on co.id = c.course_id
  left join note_collection_items nci on nci.collection_id = c.id
  where c.state = 'published'
    and co.status = 'published'
    and (p_course is null or c.course_id = p_course)
    and (
      q is null
      or btrim(q) = ''
      or c.title ilike '%' || btrim(q) || '%'
      or c.description ilike '%' || btrim(q) || '%'
    )
  group by c.id, p.display_name
  order by c.created_at desc
  limit least(greatest(p_limit, 1), 50)
  offset greatest(p_offset, 0)
$$;

revoke all on function search_public_note_collections(text, uuid, int, int) from public;
grant execute on function search_public_note_collections(text, uuid, int, int) to anon, authenticated;
