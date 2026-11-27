# Tech Stack — Talab al-Ilm

This document defines the canonical technical choices, architecture constraints, and operational targets for *Talab al-Ilm*.

---

## 1. Frontend

| Layer | Choice | Notes |
|-------|--------|-------|
| **Framework** | Next.js (App Router) + TypeScript | Server-rendered public course/track pages for shareability and SEO |
| **Package Manager** | `npm` | Node.js 20+ required |
| **Styling** | Tailwind CSS + CSS Variables | Design tokens in `styles/tokens.css`; use CSS logical properties (`margin-inline-start`, `padding-inline-end`) everywhere for RTL |
| **Internationalization** | `next-intl` | `[locale]` routing for `en`, `ml`, `ar` with automatic RTL (`dir="rtl"`) for Arabic |
| **Fonts** | `next/font` (self-hosted, per-script subsetting) | `font-display: swap`; load Malayalam/Arabic subsets only when needed |
| **Client State / Data** | TanStack Query | Caching and optimistic UI updates for progress and notes |
| **Validation** | Zod | Form, API route, and environment variable validation |
| **Notes Editor** | Lightweight Markdown `<textarea>` + sanitized live preview | Plain Markdown stored in DB (10,000 char cap); raw HTML stripped/disallowed |

---

## 2. Typography & Script Standards

| Script | Role | Primary Font | Fallback | Line Height |
|--------|------|--------------|----------|-------------|
| **Arabic** | Display / Calligraphic | Aref Ruqaa or Reem Kufi | Noto Naskh Arabic | 1.9 – 2.1 |
| **Arabic** | Body / Kitab text | Amiri or Noto Naskh Arabic | Scheherazade New | 1.9 – 2.1 |
| **Malayalam** | Headings | Noto Serif Malayalam | Manjari | 1.75 – 1.85 |
| **Malayalam** | Body | Anek Malayalam or Noto Sans Malayalam | Manjari | 1.75 – 1.85 |
| **English** | Display | Source Serif 4 or Fraunces | Georgia | 1.5 |
| **English** | UI / Labels | Inter | `system-ui` | 1.5 |

**Non-negotiable script rules:**
- Never apply `letter-spacing` or `text-transform: uppercase` to Arabic or Malayalam text.
- Render Arabic and Malayalam body text 1–2 px larger than Latin at the same nominal size.
- Wrap inline Arabic phrases inside English/Malayalam text in `<span lang="ar" dir="rtl">`.
- Use `dir="auto"` on user-generated content and explicit `lang` attributes on text nodes.
- Default to Western digits (`0–9`) in UI across all three locales (Arabic-Indic optional).

---

## 3. Video & YouTube Integration

- **Playback:** YouTube IFrame Player API only. Never download, re-stream, or strip player attribution.
- **Import & Sync:** Server-side route handlers call YouTube Data API v3 (`playlistItems.list`, `videos.list`) using `YOUTUBE_API_KEY` during curator import and weekly sync. Zero YouTube Data API calls from the student client.
- **Progress Capture:** Save playback position (`save_position` RPC) every 15–30 seconds and on pause; mark item complete (`set_item_progress` RPC) at ~90% watched or manual toggle.

---

## 4. Backend & Database

| Layer | Choice | Notes |
|-------|--------|-------|
| **Platform** | Supabase (Free Tier) | PostgreSQL + Auth + PostgREST + RPC |
| **Auth** | Supabase Auth | Google OAuth + Email Magic Link; no passwords |
| **Search** | PostgreSQL `pg_trgm` + `normalize_ar()` | Strips Arabic diacritics/hamza variants for search |
| **Security** | Row Level Security (RLS) on all tables | Role checks via `is_curator()` / `is_admin()` reading `profiles.role`; rate-limiting triggers on `notes`, `suggestions`, `reports` |
| **Schema Management** | Versioned `.sql` files in `supabase/migrations/` | Runnable via Supabase CLI or directly in the Supabase SQL Editor |
| **Storage Efficiency** | 1 row per user per course (`enrollments`) | `completed_item_ids uuid[]` array; no view logs or event streams |

---

## 5. Hosting & Scheduled Operations

- **Frontend Hosting:** Vercel (Hobby free tier).
- **Database & Auth:** Supabase (Free tier).
- **Scheduled Jobs (GitHub Actions):**
  - **Daily keep-alive:** Lightweight `GET` to Supabase REST API (`subjects?select=id&limit=1`) to prevent free-tier inactivity pause.
  - **Weekly playlist re-sync:** Calls protected `/api/sync` route handler with shared secret to detect added, removed, private, or reordered videos and flag courses for curator review.
- **Monitoring & Analytics:** Optional Sentry free tier for error tracking; no analytics by default (privacy-first).

---

## 6. Environment Variables

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=   # Server-side only (import/sync)
YOUTUBE_API_KEY=             # Server-side only
SYNC_SECRET=                 # Shared secret for /api/sync cron
NEXT_PUBLIC_SITE_URL=
```
