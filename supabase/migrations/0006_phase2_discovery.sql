-- 0006_phase2_discovery.sql
-- Phase 2: descriptive taxonomy fields, track timestamps, and discovery indexes.
-- Run this after 0001-0005 in the Supabase SQL Editor.

alter table subjects add column if not exists description text;
alter table scholars add column if not exists notes text;
alter table books add column if not exists description text;
alter table tags add column if not exists description text;

alter table tracks add column if not exists updated_at timestamptz not null default now();

drop trigger if exists tracks_touch on tracks;
create trigger tracks_touch
before update on tracks
for each row execute function touch_updated_at();

create index if not exists courses_book_idx on courses (book_id) where book_id is not null;
create index if not exists courses_scholar_idx on courses (scholar_id) where scholar_id is not null;
create index if not exists courses_subject_idx on courses (subject_id);
create index if not exists tracks_status_idx on tracks (status, position);
create index if not exists track_courses_course_idx on track_courses (course_id);
