# Talab al-Ilm (working title)

A free, lightweight platform that organizes Islamic learning. It does not host any video. It curates existing YouTube playlists of lectures and kitab explanations by qualified scholars into structured courses and learning paths, so a student always knows what to study next, in what order, and where they stopped.

Languages of content: Malayalam, English, Arabic.
Cost to users: free, always.
Cost to run: target of zero rupees per month.

---

## Table of Contents

1. [Vision and Principles](#1-vision-and-principles)
2. [Users and Roles](#2-users-and-roles)
3. [Core Concepts](#3-core-concepts)
4. [Features](#4-features)
5. [Content Classification](#5-content-classification)
6. [UI and Typography](#6-ui-and-typography)
7. [Tech Stack and Hosting](#7-tech-stack-and-hosting)
8. [YouTube Integration](#8-youtube-integration)
9. [Data Model](#9-data-model)
10. [Security and Row Level Security](#10-security-and-row-level-security)
11. [Project Structure](#11-project-structure)
12. [Getting Started](#12-getting-started)
13. [Roadmap](#13-roadmap)
14. [Content and Moderation Policy](#14-content-and-moderation-policy)
15. [Cost Plan](#15-cost-plan)
16. [Contributing and License](#16-contributing-and-license)

---

## 1. Vision and Principles

- **Organize, do not host.** All media stays on YouTube. The platform stores only links and metadata.
- **Structure over volume.** The value is the ordering: foundational to advanced, per subject, with the right book beside the right lecture.
- **Scholar-first attribution.** Every course names the teacher, the book, and the original source.
- **Free and open.** No ads, no paywall, no tracking beyond learning progress.
- **Tiny database.** Store the minimum: courses are small records, progress is one row per user per course.
- **Language-first design.** Malayalam, Arabic and English are equal citizens in layout, fonts and search.

## 2. Users and Roles

| Role | Capabilities |
|------|--------------|
| Visitor | Browse catalog, view course pages, view public notes |
| Student | Everything above plus enroll, track progress, write notes, share notes, bookmark, submit playlist suggestions |
| Curator | Create and edit courses, manage tags, review suggestions and reports |
| Admin | Everything above plus manage roles, scholars, taxonomies, and site settings |

Login: Google sign-in and email magic link. No passwords to store.

## 3. Core Concepts

```
Subject  (Aqidah, Fiqh, Hadith, Tafsir, Arabic, Seerah ...)
  └── Track / Learning Path   (ordered levels, e.g. six levels, 26 books)
        └── Level             (Beginner, Intermediate, Advanced ...)
              └── Course      (one kitab or one lecture series = one YouTube playlist)
                    └── Item  (one video, cached from the playlist)
```

- **Course**: one YouTube playlist, usually one kitab explained by one scholar, with metadata (book, scholar, language, level, tags).
- **Track**: an ordered path of courses across levels, mirroring the reference design ("The Sciences Taught", six levels, 26 books).
- **Enrollment**: a student adopting a course; progress is stored against it.
- **Note**: a student's text attached to a course or a specific video and timestamp.

## 4. Features

### 4.1 MVP

- Email and Google login
- Course catalog with search, filters (subject, level, language, scholar, book, tag) and sorting
- Course page: description, scholar, book, level, language, item list, estimated total duration
- Embedded YouTube player with automatic resume position
- Per-video completion and per-course progress percentage
- Enroll, continue learning, mark complete
- "My Learning" dashboard: in progress, completed, bookmarked
- Private notes per video with timestamp links that seek the player
- Admin panel: create course from a YouTube playlist URL (auto-import items), edit, publish, archive
- Tags and classification (see section 5)
- Light and dark themes
- Interface languages: English, Malayalam, Arabic (with full RTL)

### 4.2 Version 1

- Learning Tracks with ordered levels and track-level progress
- Share notes: private, link-only, or public on the course page
- Markdown notes with Arabic and Malayalam input support
- Bookmarks for videos and notes
- Playlist suggestion form for students, with curator approval queue
- Report a problem (dead video, wrong order, wrong attribution)
- Automatic dead-link detection (scheduled job)
- Scholar profile pages with their courses
- Book pages: one book, many explanations in different languages and levels
- Daily study streak and weekly goal (minutes or videos)
- Completion badge per course and track
- Notes export to Markdown and PDF
- PWA: installable, offline access to notes and course outlines

### 4.3 Version 2 (later, if there is demand)

- Public learner profile with completed tracks
- Study groups with shared progress
- Review questions after a course (self-quiz, curator-written)
- Reading companion: link a PDF or web page of the kitab per lesson
- Email or push reminders
- Per-course discussion with moderation tools
- Public read-only API

### 4.4 Deliberately out of scope

- Hosting or downloading video or audio
- Paid content, donations inside the app, ads
- Open comment sections without moderation
- Issuing religious rulings in any form

## 5. Content Classification

Classification is the heart of the product. Use controlled vocabularies, not free text, wherever possible.

| Dimension | Type | Examples |
|-----------|------|----------|
| Subject | Single, required | Aqidah, Fiqh, Usul al-Fiqh, Hadith, Mustalah al-Hadith, Tafsir, Quran and Tajweed, Seerah, Tazkiyah, Arabic (Nahw, Sarf, Balagha), History |
| Level | Single, required | Foundation, Beginner, Intermediate, Advanced, Specialist |
| Language | Single, required | Malayalam, English, Arabic (extendable: Urdu, Tamil) |
| Scholar | Single or multiple | Linked to scholar record |
| Book (kitab) | Optional | Linked to book record with author and original language |
| Format | Single | Book explanation (sharh), Lecture series, Q and A, Short course, Khutbah series |
| Madhhab or school | Optional tag | Used only where the content is explicitly school-specific |
| Tags | Free, curated | Prayer, Ramadan, Family, Purification, Zakat, Trials |

Rules:

- Levels must be defined by a written rubric visible to curators (for example: Foundation needs no prior knowledge; Intermediate assumes the foundation book of the same subject).
- A course can appear in a track at exactly one level position.
- Tags are created by curators only, with an English, Malayalam and Arabic label each.

## 6. UI and Typography

### 6.1 Reference direction

Derived from the reference image: a calm, warm, book-like interface.

- Warm off-white background, large quiet spaces
- Gold Arabic calligraphic headings as a signature element
- Deep green or near-black text, with gold as the accent
- Small, widely letter-spaced uppercase labels for metadata ("SIX LEVELS · 26 BOOKS")
- A serif display face for key statements
- Book-cover cards fanned or stacked as hero imagery
- Minimal chrome, no clutter, no stock imagery

### 6.2 Design tokens (starting values, tune against the reference)

```css
:root {
  --bg: #f6f3ec;
  --surface: #fffdf8;
  --ink: #1b2a22;
  --ink-muted: #5d6b63;
  --accent-gold: #b08d3c;
  --accent-green: #1f4d3a;
  --line: #e4ddcc;
  --radius: 14px;
}

[data-theme="dark"] {
  --bg: #0f1713;
  --surface: #16211b;
  --ink: #efeadb;
  --ink-muted: #a2ada5;
  --accent-gold: #d2ac5a;
  --accent-green: #6fb08f;
  --line: #24332b;
}
```

### 6.3 Font plan

| Script | Role | Primary | Fallbacks |
|--------|------|---------|-----------|
| Arabic | Display and calligraphic headings | Aref Ruqaa or Reem Kufi (short titles only) | Noto Naskh Arabic |
| Arabic | Body and kitab text | Amiri or Noto Naskh Arabic | Scheherazade New |
| Malayalam | Headings | Noto Serif Malayalam | Manjari |
| Malayalam | Body | Anek Malayalam or Noto Sans Malayalam | Manjari |
| English | Display | A readable serif such as Source Serif 4 or Fraunces | Georgia |
| English | UI and labels | Inter | system-ui |

Typography rules that matter for these scripts:

- **Line height**: English 1.5, Malayalam 1.75 to 1.85 (stacked conjuncts clip otherwise), Arabic 1.9 to 2.1 (diacritics need room).
- **Font size**: Arabic and Malayalam body text should be 1 to 2 px larger than Latin at the same nominal size.
- **Never letter-space Arabic or Malayalam.** Letter-spaced uppercase labels are for Latin only.
- **No uppercase transforms** on non-Latin text.
- **Diacritics (tashkeel)**: use a font that renders harakat cleanly; test with fully vocalized text.
- **Bidirectional text**: use `dir="auto"` on user-generated content and `lang` attributes on every text node, so the right font and shaping apply.
- **RTL layout**: use CSS logical properties (`margin-inline-start`, `padding-inline-end`, `inset-inline-start`) everywhere. Avoid `left` and `right`.
- **Font loading**: self-host via `next/font` with subsetting per script and `font-display: swap`. Load Malayalam and Arabic subsets only when the page contains them.
- **Numerals**: default to Western digits in the UI for all three languages; keep Arabic-Indic digits optional via a setting.
- **Mixed content**: always wrap Arabic phrases inside English or Malayalam sentences in `<span lang="ar" dir="rtl">`.
- **Honorific and Arabic phrases**: store as real Unicode text, never as images.

### 6.4 Key screens

1. Home: hero with featured track, subject grid, "continue learning" strip
2. Catalog: filter sidebar or sheet, course cards
3. Track page: levels as a vertical or horizontal ladder with book covers
4. Course page: header (title, scholar, book, level, language), progress ring, item list, notes panel
5. Player view: video, item list, timestamped notes beside the player
6. My Learning: in progress, completed, bookmarks, streak
7. Notes library: search, filter by course, shared notes
8. Admin: course editor, playlist importer, taxonomy manager, suggestion queue, reports

### 6.5 Accessibility

- WCAG AA contrast in both themes
- Full keyboard navigation, visible focus states
- Respect `prefers-reduced-motion` and `prefers-color-scheme`
- Adjustable text size, especially for Arabic and Malayalam body text
- Screen reader labels in the active interface language

## 7. Tech Stack and Hosting

### 7.1 Backend decision: Supabase or Firebase

| Concern | Supabase (free) | Firebase Spark (free) |
|---------|-----------------|------------------------|
| Database | Postgres: joins, tags, full-text search | Firestore: document model, no joins |
| Query cost model | Not billed per read | Per-read quota (about 50k reads per day) |
| Filtering by several tags and levels | Natural in SQL | Needs denormalization or an external search service |
| Auth | Email, Google, magic link | Email, Google, and more |
| Access rules | Row Level Security in SQL | Security rules |
| Storage limit on free tier | About 500 MB database | About 1 GiB Firestore |
| Main risk | Free project pauses after about a week of inactivity | Read quota can be exhausted by catalog browsing |
| Lock-in | Low (standard Postgres) | Higher |

**Recommendation: Supabase.** Classification, filtering, full-text search, and progress aggregation are relational problems. The inactivity pause is solved by a free scheduled ping (GitHub Actions cron) and goes away once there are real daily users. Verify current free tier limits before committing, as they change.

Firebase remains a valid choice if you prefer Google tooling; in that case cache the catalog aggressively and use a static JSON catalog to protect the read quota.

### 7.2 Frontend

- **Next.js (App Router)** with TypeScript: server-rendered public course pages are shareable and indexable, which matters for discovery.
- Tailwind CSS with CSS variables for tokens and logical-property utilities
- `next-intl` for English, Malayalam and Arabic interface strings and RTL switching
- TanStack Query for client data, Zod for validation
- YouTube IFrame Player API for playback and progress events
- Tiptap or a Markdown editor for notes

React with Vite is a fine alternative if SEO is not a priority, but Next.js is the better default here.

### 7.3 Hosting (all free tiers)

- Frontend: Vercel (hobby) or Cloudflare Pages
- Backend: Supabase
- Scheduled jobs (dead-link check, keep-alive): GitHub Actions cron
- Error tracking: Sentry free tier, optional
- Analytics: none by default; if needed, a privacy-friendly option such as Plausible self-hosted or Umami

## 8. YouTube Integration

- **Playback**: embed with the IFrame Player API only. Never download, re-stream, or strip the player.
- **Import**: when a curator pastes a playlist URL, a server-side function calls the YouTube Data API `playlistItems.list` and `videos.list` once, then stores: video ID, title, duration, thumbnail URL, position. No runtime API calls for students.
- **Quota**: the Data API's free daily quota is more than enough for admin imports and a weekly re-sync.
- **Progress capture**: the player emits state changes; save position every 15 to 30 seconds and on pause; mark an item complete at about 90 percent watched or on manual toggle.
- **Re-sync**: a scheduled job refreshes each course's playlist weekly, detects added videos, removed or private videos, and reordering, and flags the course for curator review instead of silently changing student progress.
- **Resilience**: if a video becomes unavailable, show a clear message and keep the item in the list with a "report" shortcut.
- **Terms**: follow the YouTube API Services Terms; show attribution and link back to the original video and channel.

## 9. Data Model

Principle: the only per-user growth is enrollments, progress and notes. Course data is small and mostly static.

### 9.1 Entities

| Table | Purpose | Key fields |
|-------|---------|------------|
| profiles | One per user | id, display_name, avatar_url, preferred_ui_lang, role |
| scholars | Teachers | id, name (en, ml, ar), bio, channel_url |
| books | Kitab records | id, title (en, ml, ar), author, subject_id |
| subjects | Controlled list | id, slug, name (en, ml, ar) |
| tracks | Learning paths | id, subject_id, title, description, cover_url |
| courses | A playlist-backed course | id, title, description, subject_id, level, language, format, scholar_id, book_id, youtube_playlist_id, cover_url, status, total_duration_sec |
| course_items | Cached videos | id, course_id, position, youtube_video_id, title, duration_sec |
| track_courses | Track ordering | track_id, course_id, level, position |
| tags | Controlled tags | id, slug, label (en, ml, ar) |
| course_tags | Join | course_id, tag_id |
| enrollments | Progress per course | user_id, course_id, completed_item_ids (array), last_item_id, last_position_sec, started_at, updated_at, completed_at |
| notes | Study notes | id, user_id, course_id, item_id, timestamp_sec, body_md, visibility (private, link, public), created_at |
| bookmarks | Saved items | user_id, target_type, target_id |
| suggestions | Student-submitted playlists | id, user_id, playlist_url, note, status |
| reports | Problems | id, user_id, course_id, item_id, type, message, status |

### 9.2 Storage-saving decisions

- Progress is **one row per user per course** holding an array of completed item IDs, not one row per video.
- Playback position is stored only for the last watched item.
- No view logs, no event stream, no watch history table.
- Thumbnails and covers are referenced by URL (YouTube thumbnails or a small set of admin-uploaded covers); no user uploads.
- Notes are plain Markdown text with a size cap (for example 10,000 characters).
- Estimate: 10,000 active users with 5 enrollments and 50 notes each stays comfortably within a free-tier database.

### 9.3 Database schema (run in the Supabase SQL editor)

Run the blocks in order: 9.3 (schema), 9.4 (functions), then section 10 (security policies). Nothing here needs a CLI or a migration tool.

```sql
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
```

### 9.4 Functions and triggers

```sql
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
```

How the client uses these:

| Action | Call |
|--------|------|
| Browse and filter | `rpc('search_courses', { q, p_subject, p_level, p_language, p_tag })` |
| Mark a video done or undone | `rpc('set_item_progress', { p_course, p_item, p_done })` |
| Save resume position (every 15 to 30 seconds) | `rpc('save_position', { p_course, p_item, p_position })` |
| Open a shared note link | `rpc('get_shared_note', { p_token })` |
| Public notes on a course page | `from('public_notes').select().eq('course_id', id)` |

Progress percentage is computed in the client as `cardinality(completed_item_ids) / item_count`; nothing extra is stored.

### 9.5 Seed data

Subjects and tags are safe to seed immediately. Scholars, books, tracks and courses are added by curators through the admin panel; which ones come first is a content decision left open.

```sql
insert into subjects (slug, name_en, name_ml, name_ar, position) values
  ('aqidah', 'Aqidah', 'അഖീദ', 'العقيدة', 1),
  ('fiqh', 'Fiqh', 'ഫിഖ്ഹ്', 'الفقه', 2),
  ('usul-al-fiqh', 'Usul al-Fiqh', 'ഉസൂലുൽ ഫിഖ്ഹ്', 'أصول الفقه', 3),
  ('hadith', 'Hadith', 'ഹദീസ്', 'الحديث', 4),
  ('mustalah', 'Mustalah al-Hadith', 'മുസ്തലഹുൽ ഹദീസ്', 'مصطلح الحديث', 5),
  ('tafsir', 'Tafsir', 'തഫ്സീർ', 'التفسير', 6),
  ('quran-tajweed', 'Quran and Tajweed', 'ഖുർആൻ, തജ്‌വീദ്', 'القرآن والتجويد', 7),
  ('seerah', 'Seerah', 'സീറ', 'السيرة', 8),
  ('tazkiyah', 'Tazkiyah', 'തസ്കിയ', 'التزكية', 9),
  ('arabic', 'Arabic Language', 'അറബി ഭാഷ', 'اللغة العربية', 10),
  ('history', 'History', 'ചരിത്രം', 'التاريخ', 11);

insert into tags (slug, label_en, label_ml, label_ar) values
  ('prayer', 'Prayer', 'നമസ്കാരം', 'الصلاة'),
  ('purification', 'Purification', 'ശുദ്ധി', 'الطهارة'),
  ('ramadan', 'Ramadan', 'റമദാൻ', 'رمضان'),
  ('zakat', 'Zakat', 'സകാത്ത്', 'الزكاة'),
  ('family', 'Family', 'കുടുംബം', 'الأسرة'),
  ('beginners', 'For beginners', 'തുടക്കക്കാർക്ക്', 'للمبتدئين');
```

Create the first admin after signing in once:

```sql
update profiles set role = 'admin' where id = '<your-auth-user-uuid>';
```

### 9.6 Keep-alive job (prevents the free-tier pause)

Add this as `.github/workflows/keep-alive.yml` and set the repository secrets `SUPABASE_URL` and `SUPABASE_ANON_KEY`. It reads one row once a day, which counts as activity.

```yaml
name: keep-alive
on:
  schedule:
    - cron: '30 2 * * *'
  workflow_dispatch:
jobs:
  ping:
    runs-on: ubuntu-latest
    steps:
      - run: |
          curl -fsS "${{ secrets.SUPABASE_URL }}/rest/v1/subjects?select=id&limit=1" \
            -H "apikey: ${{ secrets.SUPABASE_ANON_KEY }}" \
            -H "Authorization: Bearer ${{ secrets.SUPABASE_ANON_KEY }}"
```

The weekly playlist re-sync follows the same pattern: a scheduled workflow calls a protected route handler (`/api/sync`) with a shared secret, and the handler runs the YouTube re-sync described in section 8.

## 10. Security and Row Level Security

Principles:

- Row Level Security is enabled on every table; no table is readable or writable without a policy.
- Roles are read from `profiles.role` through the `is_curator()` and `is_admin()` functions, never from client-provided claims.
- The service role key is used only in server-side route handlers (playlist import and sync), never in the browser.
- Rendered Markdown is sanitized; raw HTML in notes is not allowed.
- Account deletion removes profile, enrollments, notes, bookmarks, suggestions and reports through cascading foreign keys.
- Writes to `notes`, `suggestions` and `reports` are rate limited by the triggers in 9.4.

```sql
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
```

Note visibility in practice:

- `private`: only the author (and curators, for moderation) can read it.
- `link`: readable by anyone holding the `share_token`, through `get_shared_note`; the token is a random UUID, so the link cannot be guessed.
- `public`: listed on the course page through the `public_notes` view; curators can set a note back to `private` after a report.

## 11. Project Structure

```
.
├── README.md
├── app/                      Next.js routes
│   ├── [locale]/
│   │   ├── page.tsx
│   │   ├── courses/
│   │   ├── tracks/
│   │   ├── scholars/
│   │   ├── books/
│   │   ├── learn/            player and notes
│   │   ├── me/               my learning, notes, bookmarks
│   │   └── admin/
│   └── api/                  route handlers for import and sync
├── components/
├── lib/
│   ├── supabase/
│   ├── youtube/
│   └── i18n/
├── messages/                 en.json, ml.json, ar.json
├── styles/                   tokens.css, typography.css
├── scripts/                  playlist import, link checker
└── .github/workflows/        keep-alive, weekly sync
```

## 12. Getting Started

Prerequisites: Node 20 or newer, a Supabase project, a Google Cloud project with the YouTube Data API v3 enabled.

Backend setup: open the Supabase SQL editor and run the SQL from sections 9.3, 9.4, 10 and 9.5 in that order. No CLI or migration files are needed.

```bash
git clone <repo-url>
cd talab-al-ilm
npm install
cp .env.example .env.local
npm run dev
```

Environment variables:

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
YOUTUBE_API_KEY=
NEXT_PUBLIC_SITE_URL=
```

Create the first admin by signing in once, then running the `update profiles set role = 'admin'` statement from section 9.5.

## 13. Roadmap

| Phase | Scope | Outcome |
|-------|-------|---------|
| 0. Foundations | Design tokens, fonts, i18n and RTL skeleton, run the SQL from sections 9 and 10 | Looks right in all three languages before any feature exists |
| 1. MVP | Auth, catalog, course page, player, progress, private notes, admin course import | Usable by early students with 10 to 20 seeded courses |
| 2. Structure | Tracks, scholars, books, tags manager, search, My Learning | The ordered learning experience from the reference |
| 3. Community | Shared notes, suggestions, reports, dead-link checker, bookmarks | Curation scales beyond one person |
| 4. Retention | Streaks, goals, badges, PWA, export | Students come back |
| 5. Extras | Self-quizzes, study groups, reading companion, reminders | Based on real feedback |

Seed content first: before launch, curate at least one complete track per language so the platform feels useful on day one.

## 14. Content and Moderation Policy

- Every course must name the scholar, the book (if any), and link to the original source.
- Curators list only content from scholars they can identify and vouch for; each course carries the curator who approved it.
- Content disagreements (methodology, school of thought) are handled by clear labeling and tags, not hidden.
- The platform provides educational organization only; it does not issue rulings, and each course page states that students should refer questions to qualified scholars.
- Public notes are moderated through reports; curators can unpublish a note and warn or restrict the author.
- Copyright: the platform links and embeds; it does not copy, mirror, or re-upload creators' work. Provide a takedown contact for removing any listing on request.
- Privacy: collect only email, display name, and learning data. No advertising identifiers. Users can export and delete their data.

## 15. Cost Plan

| Item | Plan | Expected cost |
|------|------|---------------|
| Frontend hosting | Vercel hobby or Cloudflare Pages | Free |
| Database and auth | Supabase free tier | Free |
| YouTube Data API | Free daily quota | Free |
| Scheduled jobs | GitHub Actions | Free |
| Domain | Optional; a free subdomain works initially | Small yearly fee if desired |
| Email (magic links) | Supabase built-in, upgrade to a free SMTP tier if volume grows | Free |

Scaling triggers to watch: database size approaching the free limit, auth email volume, and the inactivity pause. If the platform grows, the first paid step is the Supabase Pro plan, which is far cheaper than running a custom backend.

## 16. Contributing and License

- Code: open source under the MIT license.
- Content: all lectures and books remain the property of their respective scholars and publishers; this project only links to them.
- Contributions welcome: translations of the interface, typography fixes for Malayalam and Arabic, accessibility improvements, and course suggestions through the in-app form.
- Before opening a pull request, run the linter and the RTL visual checks for all three locales.
