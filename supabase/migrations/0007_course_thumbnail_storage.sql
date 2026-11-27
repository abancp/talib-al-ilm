-- Public bucket for course thumbnail uploads (Supabase Free includes 1 GB).
-- Objects are stored at courses/<course-id>/thumbnail.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'course-thumbnails',
  'course-thumbnails',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']::text[]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Anyone can read course artwork.
drop policy if exists course_thumbnails_read on storage.objects;
create policy course_thumbnails_read on storage.objects
  for select using (bucket_id = 'course-thumbnails');

-- Only curators/admins may write objects under courses/.
drop policy if exists course_thumbnails_insert on storage.objects;
create policy course_thumbnails_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'course-thumbnails'
    and (storage.foldername(name))[1] = 'courses'
    and public.is_curator()
  );

drop policy if exists course_thumbnails_update on storage.objects;
create policy course_thumbnails_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'course-thumbnails'
    and (storage.foldername(name))[1] = 'courses'
    and public.is_curator()
  )
  with check (
    bucket_id = 'course-thumbnails'
    and (storage.foldername(name))[1] = 'courses'
    and public.is_curator()
  );

drop policy if exists course_thumbnails_delete on storage.objects;
create policy course_thumbnails_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'course-thumbnails'
    and (storage.foldername(name))[1] = 'courses'
    and public.is_curator()
  );
