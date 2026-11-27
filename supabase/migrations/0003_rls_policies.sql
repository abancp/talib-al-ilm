-- 0003_rls_policies.sql
-- Enable Row Level Security on every table and define access policies.

alter table profiles enable row level security;
alter table subjects enable row level security;
alter table scholars enable row level security;
alter table books enable row level security;
alter table tags enable row level security;
alter table courses enable row level security;
alter table course_items enable row level security;
alter table tracks enable row level security;
alter table track_courses enable row level security;
alter table course_tags enable row level security;
alter table enrollments enable row level security;
alter table notes enable row level security;
alter table bookmarks enable row level security;
alter table suggestions enable row level security;
alter table reports enable row level security;

create policy profiles_read_own on profiles
  for select using (id = auth.uid() or is_admin());
create policy profiles_update_own on profiles
  for update using (id = auth.uid() or is_admin())
  with check (id = auth.uid() or is_admin());

create policy subjects_read on subjects for select using (true);
create policy subjects_write on subjects for all using (is_curator()) with check (is_curator());

create policy scholars_read on scholars for select using (true);
create policy scholars_write on scholars for all using (is_curator()) with check (is_curator());

create policy books_read on books for select using (true);
create policy books_write on books for all using (is_curator()) with check (is_curator());

create policy tags_read on tags for select using (true);
create policy tags_write on tags for all using (is_curator()) with check (is_curator());

create policy courses_read on courses
  for select using (status = 'published' or is_curator());
create policy courses_write on courses
  for all using (is_curator()) with check (is_curator());

create policy course_items_read on course_items
  for select using (
    is_curator()
    or exists (select 1 from courses c where c.id = course_id and c.status = 'published')
  );
create policy course_items_write on course_items
  for all using (is_curator()) with check (is_curator());

create policy course_tags_read on course_tags
  for select using (
    is_curator()
    or exists (select 1 from courses c where c.id = course_id and c.status = 'published')
  );
create policy course_tags_write on course_tags
  for all using (is_curator()) with check (is_curator());

create policy tracks_read on tracks
  for select using (status = 'published' or is_curator());
create policy tracks_write on tracks
  for all using (is_curator()) with check (is_curator());

create policy track_courses_read on track_courses
  for select using (
    is_curator()
    or exists (select 1 from tracks t where t.id = track_id and t.status = 'published')
  );
create policy track_courses_write on track_courses
  for all using (is_curator()) with check (is_curator());

create policy enrollments_own on enrollments
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy notes_own on notes
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy notes_moderate on notes
  for update using (is_curator()) with check (is_curator());
create policy notes_moderate_read on notes
  for select using (is_curator());

create policy bookmarks_own on bookmarks
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy suggestions_insert on suggestions
  for insert with check (user_id = auth.uid());
create policy suggestions_read on suggestions
  for select using (user_id = auth.uid() or is_curator());
create policy suggestions_review on suggestions
  for update using (is_curator()) with check (is_curator());

create policy reports_insert on reports
  for insert with check (user_id = auth.uid());
create policy reports_read on reports
  for select using (user_id = auth.uid() or is_curator());
create policy reports_review on reports
  for update using (is_curator()) with check (is_curator());

grant select on public_notes to anon, authenticated;
grant execute on function get_shared_note(uuid) to anon, authenticated;
grant execute on function search_courses(text, uuid, course_level, text, uuid, int, int) to anon, authenticated;
