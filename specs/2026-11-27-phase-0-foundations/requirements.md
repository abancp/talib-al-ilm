# Requirements — Phase 0: Foundations

**Branch:** `feat/phase-0-foundations`  
**Roadmap Reference:** Phase 0 (0.1 – 0.4) in [roadmap.md](file:///home/abancp/Projects/Ilm/specs/roadmap.md)  
**Guiding Specs:** [mission.md](file:///home/abancp/Projects/Ilm/specs/mission.md), [tech-stack.md](file:///home/abancp/Projects/Ilm/specs/tech-stack.md)

---

## 1. Scope

Establish the foundational application shell, visual design system, multilingual/RTL infrastructure, and database schema so that all subsequent MVP features can be built on a verified, language-first foundation.

### In Scope
1. **Project Scaffold (0.1)**
   - Next.js (App Router) with TypeScript and `npm`.
   - Tailwind CSS v4 (CSS-first configuration) integrated with CSS custom properties.
   - ESLint, Prettier, `.env.example`, and Zod-based environment variable validation.
   - Base directory structure: `app/`, `components/`, `lib/`, `messages/`, `styles/`, `supabase/migrations/`.
2. **Design Tokens & Typography (0.2)**
   - `styles/tokens.css` defining light (`#f6f3ec` bg, `#fffdf8` surface, `#1b2a22` ink, `#b08d3c` gold, `#1f4d3a` green) and dark (`#0f1713` bg, `#16211b` surface, `#efeadb` ink, `#d2ac5a` gold, `#6fb08f` green) themes.
   - `next/font` configuration for English (`Inter`, `Source Serif 4`), Malayalam (`Anek Malayalam`, `Noto Serif Malayalam`), and Arabic (`Amiri`, `Aref Ruqaa`).
   - Script-specific typography rules (`line-height` 1.5 for `en`, 1.75–1.85 for `ml`, 1.9–2.1 for `ar`; no letter-spacing or uppercase transforms on non-Latin text; `dir="auto"` and `lang` helpers).
3. **i18n & RTL Skeleton (0.3)**
   - `next-intl` `[locale]` routing supporting `en`, `ml`, and `ar` (with `dir="rtl"` on `<html>` for `ar`).
   - Initial `messages/en.json`, `messages/ml.json`, `messages/ar.json` with navigation, theme toggle, and placeholder home page strings.
   - CSS logical properties (`margin-inline-start`, `padding-inline-end`, etc.) across all layout components.
   - Minimal shell layout with locale switcher and light/dark theme toggle.
4. **Database Schema, RLS & Seed Data (0.4)**
   - Versioned SQL migration files in `supabase/migrations/` covering:
     - Extensions (`pg_trgm`) and enums (`app_role`, `course_level`, `course_status`, `course_format`, `note_visibility`, `request_status`, `report_type`, `bookmark_target`).
     - Functions & triggers (`normalize_ar`, `touch_updated_at`, `handle_new_user`, `is_curator`, `is_admin`, `guard_role_change`, `refresh_course_stats`, `limit_writes`, `set_item_progress`, `save_position`, `get_shared_note`, `search_courses`).
     - All 15 tables (`profiles`, `subjects`, `scholars`, `books`, `tags`, `courses`, `course_items`, `tracks`, `track_courses`, `course_tags`, `enrollments`, `notes`, `bookmarks`, `suggestions`, `reports`), indexes, and `public_notes` view.
     - Row Level Security (RLS) policies on every table and grants for `anon` / `authenticated`.
     - Seed data for `subjects` (11 subjects) and `tags` (6 initial tags) in `en`, `ml`, and `ar`.

### Out of Scope
- Authentication UI/flows, admin playlist importer, catalog, video player, and notes features (Phase 1).
- Vitest/Playwright test harness (deferred until Phase 1+ as agreed).

---

## 2. Key Decisions & Context

- **Tailwind CSS v4:** Use CSS-first `@import "tailwindcss";` with `@theme` mapping directly to `styles/tokens.css` variables.
- **Database Management:** Store versioned `.sql` files in `supabase/migrations/` so they work both with the Supabase CLI and by pasting into the Supabase SQL Editor.
- **Minimal Phase 0 Checks:** Rely on `tsc --noEmit`, ESLint, and `next build` for automated checks, paired with manual RTL/typography/theme verification across `en`, `ml`, and `ar`.
- **Zero-Rupee Constraint:** No paid external services or fonts; self-host Google Fonts via `next/font/google`.
