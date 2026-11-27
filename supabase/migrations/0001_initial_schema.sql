-- 0001_initial_schema.sql
-- Extensions, enums, core helper functions, tables, triggers, and indexes.

create extension if not exists pg_trgm;

create type app_role as enum ('student', 'curator', 'admin');
create type course_level as enum ('foundation', 'beginner', 'intermediate', 'advanced', 'specialist');
create type course_status as enum ('draft', 'published', 'archived');
create type course_format as enum ('sharh', 'lecture_series', 'qna', 'short_course', 'khutbah_series');
create type note_visibility as enum ('private', 'link', 'public');
create type request_status as enum ('open', 'accepted', 'rejected', 'resolved');
create type report_type as enum ('dead_video', 'wrong_order', 'wrong_attribution', 'other');
create type bookmark_target as enum ('course', 'item', 'note');

create function normalize_ar(t text)
returns text
language sql
immutable
parallel safe
as $$
  select lower(
    translate(
      regexp_replace(coalesce(t, ''), '[ً-ْٰـ]', '', 'g'),
      'أإآى',
      'اااي'
    )
  )
$$;

create function touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 80),
  avatar_url text,
  ui_lang text not null default 'en' check (ui_lang in ('en', 'ml', 'ar')),
  role app_role not null default 'student',
  created_at timestamptz not null default now()
);

create table subjects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_en text not null,
  name_ml text,
  name_ar text,
  position int not null default 0
);

create table scholars (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_en text not null,
  name_ml text,
  name_ar text,
  bio text,
  channel_url text,
  created_at timestamptz not null default now()
);

create table books (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title_en text not null,
  title_ml text,
  title_ar text,
  author text,
  original_language text not null default 'ar',
  subject_id uuid references subjects (id) on delete set null,
  created_at timestamptz not null default now()
);

create table tags (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  label_en text not null,
  label_ml text,
  label_ar text
);

create table courses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null check (char_length(title) <= 200),
  description text check (char_length(description) <= 4000),
  subject_id uuid not null references subjects (id),
  level course_level not null,
  language text not null check (language in ('ml', 'en', 'ar')),
  format course_format not null default 'lecture_series',
  scholar_id uuid references scholars (id) on delete set null,
  book_id uuid references books (id) on delete set null,
  youtube_playlist_id text not null unique,
  cover_url text,
  status course_status not null default 'draft',
  item_count int not null default 0,
  total_duration_sec int not null default 0,
  curator_id uuid references profiles (id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  search_text text generated always as (
    normalize_ar(title || ' ' || coalesce(description, ''))
  ) stored
);

create trigger courses_touch
before update on courses
for each row execute function touch_updated_at();

create table course_items (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references courses (id) on delete cascade,
  position int not null,
  youtube_video_id text not null,
  title text not null,
  duration_sec int not null default 0,
  is_available boolean not null default true,
  checked_at timestamptz,
  unique (course_id, youtube_video_id)
);

create table tracks (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  subject_id uuid references subjects (id) on delete set null,
  title text not null,
  description text,
  cover_url text,
  status course_status not null default 'draft',
  position int not null default 0,
  created_at timestamptz not null default now()
);

create table track_courses (
  track_id uuid not null references tracks (id) on delete cascade,
  course_id uuid not null references courses (id) on delete cascade,
  level course_level not null,
  position int not null default 0,
  primary key (track_id, course_id)
);

create table course_tags (
  course_id uuid not null references courses (id) on delete cascade,
  tag_id uuid not null references tags (id) on delete cascade,
  primary key (course_id, tag_id)
);

create table enrollments (
  user_id uuid not null references auth.users (id) on delete cascade,
  course_id uuid not null references courses (id) on delete cascade,
  completed_item_ids uuid[] not null default '{}',
  last_item_id uuid references course_items (id) on delete set null,
  last_position_sec int not null default 0,
  started_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz,
  primary key (user_id, course_id)
);

create table notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  course_id uuid not null references courses (id) on delete cascade,
  item_id uuid references course_items (id) on delete set null,
  timestamp_sec int check (timestamp_sec is null or timestamp_sec >= 0),
  body_md text not null check (char_length(body_md) between 1 and 10000),
  visibility note_visibility not null default 'private',
  share_token uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger notes_touch
before update on notes
for each row execute function touch_updated_at();

create table bookmarks (
  user_id uuid not null references auth.users (id) on delete cascade,
  target_type bookmark_target not null,
  target_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (user_id, target_type, target_id)
);

create table suggestions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  playlist_url text not null check (char_length(playlist_url) <= 300),
  note text check (char_length(note) <= 1000),
  status request_status not null default 'open',
  created_at timestamptz not null default now()
);

create table reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  course_id uuid references courses (id) on delete cascade,
  item_id uuid references course_items (id) on delete set null,
  type report_type not null,
  message text check (char_length(message) <= 1000),
  status request_status not null default 'open',
  created_at timestamptz not null default now()
);

create index courses_filter_idx on courses (status, subject_id, level, language);
create index courses_search_idx on courses using gin (search_text gin_trgm_ops);
create index course_items_order_idx on course_items (course_id, position);
create index course_tags_tag_idx on course_tags (tag_id);
create index track_courses_order_idx on track_courses (track_id, level, position);
create index enrollments_recent_idx on enrollments (user_id, updated_at desc);
create index notes_owner_idx on notes (user_id, course_id);
create index notes_public_idx on notes (course_id) where visibility = 'public';
create index suggestions_status_idx on suggestions (status, created_at);
create index reports_status_idx on reports (status, created_at);
