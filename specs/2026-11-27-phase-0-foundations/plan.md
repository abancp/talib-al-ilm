# Plan — Phase 0: Foundations

**Branch:** `feat/phase-0-foundations`  
**Requirements:** [requirements.md](file:///home/abancp/Projects/Ilm/specs/2026-11-27-phase-0-foundations/requirements.md)

---

## Task Group 1: Project Scaffold & Tooling
1. Initialize Next.js (App Router, TypeScript, Tailwind CSS v4, `src/`-free root layout matching `IDEA.md` section 11) with `npm`.
2. Configure ESLint, Prettier, and `tsconfig.json` strict settings.
3. Add `.env.example` with all required keys from `specs/tech-stack.md` and create `lib/env.ts` using Zod to validate public/server environment variables cleanly.
4. Create base directory placeholders (`components/`, `lib/supabase/`, `lib/i18n/`, `messages/`, `styles/`, `supabase/migrations/`).

## Task Group 2: Design Tokens & Multilingual Typography
1. Create `styles/tokens.css` with `:root` light theme tokens and `[data-theme="dark"]` overrides matching `IDEA.md` section 6.2.
2. Create `styles/typography.css` enforcing script-specific `line-height` (`en` 1.5, `ml` 1.75–1.85, `ar` 1.9–2.1), font-size scaling for `ml`/`ar`, and guards against `letter-spacing` or `uppercase` on non-Latin scripts.
3. Wire Tailwind CSS v4 `@theme` in `app/globals.css` to reference the CSS custom properties.
4. Configure `next/font/google` in `lib/fonts.ts` for `Inter`, `Source Serif 4`, `Anek Malayalam`, `Noto Serif Malayalam`, `Amiri`, and `Aref Ruqaa` with CSS variables and `display: "swap"`.

## Task Group 3: i18n & RTL Skeleton
1. Install and configure `next-intl` with `routing.ts` (`locales: ['en', 'ml', 'ar']`, `defaultLocale: 'en'`), `middleware.ts`, and `i18n/request.ts`.
2. Create `messages/en.json`, `messages/ml.json`, and `messages/ar.json` with initial app shell keys (site title, navigation stubs, theme toggle, language switcher, foundational placeholder copy).
3. Implement `app/[locale]/layout.tsx` setting `<html lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'}>` and attaching font CSS variables.
4. Build minimal shell components using CSS logical properties only:
   - `components/ThemeToggle.tsx` (light/dark toggle respecting `prefers-color-scheme`)
   - `components/LocaleSwitcher.tsx` (switch between `en`, `ml`, `ar` preserving path)
   - `app/[locale]/page.tsx` (calm book-like placeholder page exercising English, Malayalam, and Arabic display/body typography).

## Task Group 4: Database Schema, RLS & Seed Data
1. Create `supabase/migrations/0001_initial_schema.sql` with extensions (`pg_trgm`), enums, `normalize_ar()`, `touch_updated_at()`, all 15 tables, triggers, and indexes.
2. Create `supabase/migrations/0002_functions_and_views.sql` with `handle_new_user()`, `is_curator()`, `is_admin()`, `guard_role_change()`, `refresh_course_stats()`, `limit_writes()`, `set_item_progress()`, `save_position()`, `get_shared_note()`, `public_notes` view, and `search_courses()`.
3. Create `supabase/migrations/0003_rls_policies.sql` enabling RLS on all 15 tables, defining all read/write/moderation policies, and granting `anon`/`authenticated` permissions on `public_notes`, `get_shared_note`, and `search_courses`.
4. Create `supabase/migrations/0004_seed_taxonomy.sql` seeding the 11 `subjects` and 6 `tags` in English, Malayalam, and Arabic.
5. Add `lib/supabase/client.ts` and `lib/supabase/server.ts` starter clients (using `@supabase/ssr`).
