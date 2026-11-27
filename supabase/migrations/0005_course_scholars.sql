-- 0005_course_scholars.sql
-- Support multiple scholars per course with attribution roles (Class by, Explanation by, Author, Translator).

create type scholar_role as enum ('class_by', 'explanation_by', 'author', 'translator');

create table course_scholars (
  course_id uuid not null references courses (id) on delete cascade,
  scholar_id uuid not null references scholars (id) on delete cascade,
  role scholar_role not null default 'class_by',
  position int not null default 0,
  primary key (course_id, scholar_id, role)
);

create index course_scholars_scholar_idx on course_scholars (scholar_id);

-- Backfill existing single scholar_id entries
insert into course_scholars (course_id, scholar_id, role, position)
select id, scholar_id, 'class_by', 0
from courses
where scholar_id is not null
on conflict do nothing;

alter table course_scholars enable row level security;

create policy course_scholars_read on course_scholars
  for select using (
    is_curator()
    or exists (select 1 from courses c where c.id = course_id and c.status = 'published')
  );

create policy course_scholars_write on course_scholars
  for all using (is_curator()) with check (is_curator());
