-- Multiple language PDFs per kitab (each stays on public Google Drive).

create table if not exists public.book_pdfs (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books (id) on delete cascade,
  language text not null check (char_length(btrim(language)) between 1 and 30),
  label text check (label is null or char_length(label) <= 120),
  pdf_url text not null check (lower(btrim(pdf_url)) like 'https://drive.google.com/%'),
  position int not null default 0
);

create index if not exists book_pdfs_book_idx on public.book_pdfs (book_id, position);

alter table public.book_pdfs enable row level security;

drop policy if exists book_pdfs_read on public.book_pdfs;
create policy book_pdfs_read on public.book_pdfs
  for select using (true);

drop policy if exists book_pdfs_write on public.book_pdfs;
create policy book_pdfs_write on public.book_pdfs
  for all to authenticated
  using (public.is_curator())
  with check (public.is_curator());

-- Backfill existing single pdf_url values once per book.
insert into public.book_pdfs (book_id, language, label, pdf_url, position)
select
  b.id,
  coalesce(nullif(btrim(b.original_language), ''), 'ar'),
  null,
  b.pdf_url,
  0
from public.books b
where b.pdf_url is not null
  and btrim(b.pdf_url) <> ''
  and not exists (
    select 1 from public.book_pdfs p where p.book_id = b.id
  );
