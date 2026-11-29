-- Phase 5.1: rich book metadata, author links, sharh links, and thumbnail storage.
-- PDFs themselves stay on public Google Drive links; nothing is uploaded or proxied.

alter table public.books add column if not exists pdf_url text;
alter table public.books add column if not exists thumbnail_url text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'books_pdf_host_check') then
    alter table public.books add constraint books_pdf_host_check
      check (
        pdf_url is null
        or btrim(pdf_url) = ''
        or lower(btrim(pdf_url)) like 'https://drive.google.com/%'
      );
  end if;

  if not exists (select 1 from pg_constraint where conname = 'books_thumbnail_url_check') then
    alter table public.books add constraint books_thumbnail_url_check
      check (
        thumbnail_url is null
        or btrim(thumbnail_url) = ''
        or lower(btrim(thumbnail_url)) like 'https://%'
      );
  end if;
end $$;

-- Authors/translators are existing scholars, not free text.
create table if not exists public.book_authors (
  book_id uuid not null references public.books (id) on delete cascade,
  scholar_id uuid not null references public.scholars (id) on delete cascade,
  role public.scholar_role not null default 'author',
  position int not null default 0,
  primary key (book_id, scholar_id, role)
);

create index if not exists book_authors_scholar_idx on public.book_authors (scholar_id);

alter table public.book_authors enable row level security;

drop policy if exists book_authors_read on public.book_authors;
create policy book_authors_read on public.book_authors
  for select using (true);

drop policy if exists book_authors_write on public.book_authors;
create policy book_authors_write on public.book_authors
  for all to authenticated
  using (public.is_curator())
  with check (public.is_curator());

-- A source kitab links to its sharhs; a sharh links back to the kitabs it explains.
create table if not exists public.book_explanations (
  source_book_id uuid not null references public.books (id) on delete cascade,
  explanation_book_id uuid not null references public.books (id) on delete cascade,
  note text check (note is null or char_length(note) <= 240),
  position int not null default 0,
  primary key (source_book_id, explanation_book_id),
  constraint book_explanations_distinct check (source_book_id <> explanation_book_id)
);

create index if not exists book_explanations_source_idx on public.book_explanations (source_book_id, position);
create index if not exists book_explanations_explanation_idx on public.book_explanations (explanation_book_id, position);

alter table public.book_explanations enable row level security;

drop policy if exists book_explanations_read on public.book_explanations;
create policy book_explanations_read on public.book_explanations
  for select using (true);

drop policy if exists book_explanations_write on public.book_explanations;
create policy book_explanations_write on public.book_explanations
  for all to authenticated
  using (public.is_curator())
  with check (public.is_curator());

-- Public bucket for curator-uploaded book covers.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'book-thumbnails',
  'book-thumbnails',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']::text[]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists book_thumbnails_read on storage.objects;
create policy book_thumbnails_read on storage.objects
  for select using (bucket_id = 'book-thumbnails');

drop policy if exists book_thumbnails_insert on storage.objects;
create policy book_thumbnails_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'book-thumbnails'
    and (storage.foldername(name))[1] = 'books'
    and public.is_curator()
  );

drop policy if exists book_thumbnails_update on storage.objects;
create policy book_thumbnails_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'book-thumbnails'
    and (storage.foldername(name))[1] = 'books'
    and public.is_curator()
  )
  with check (
    bucket_id = 'book-thumbnails'
    and (storage.foldername(name))[1] = 'books'
    and public.is_curator()
  );

drop policy if exists book_thumbnails_delete on storage.objects;
create policy book_thumbnails_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'book-thumbnails'
    and (storage.foldername(name))[1] = 'books'
    and public.is_curator()
  );
