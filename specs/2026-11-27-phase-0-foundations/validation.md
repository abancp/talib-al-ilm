# Validation — Phase 0: Foundations

**Branch:** `feat/phase-0-foundations`  
**Merge Target:** `main`

---

## 1. Automated Checks (Must Pass)

Run from the project root after all changes are complete:

1. **TypeScript check:**
   ```bash
   npx tsc --noEmit
   ```
   - Exits `0` with zero type errors.
2. **Lint check:**
   ```bash
   npm run lint
   ```
   - Exits `0` with zero ESLint errors.
3. **Production build:**
   ```bash
   npm run build
   ```
   - Exits `0`; all `[locale]` routes (`en`, `ml`, `ar`) compile cleanly.

---

## 2. Visual & Functional Verification

Start the dev server (`npm run dev`) and verify:

- **Locale routing & RTL:**
  - `/en` renders with `<html lang="en" dir="ltr">`.
  - `/ml` renders with `<html lang="ml" dir="ltr">` and Malayalam fonts (`Anek Malayalam` / `Noto Serif Malayalam`) without conjunct clipping.
  - `/ar` renders with `<html lang="ar" dir="rtl">`, mirrored logical spacing, and Arabic fonts (`Amiri` / `Aref Ruqaa`) with clean diacritic spacing.
- **Locale switcher:** Switching between `en`, `ml`, and `ar` updates the URL, `<html lang>`, and `dir` without errors.
- **Theme toggle:** Switching between light (`#f6f3ec`) and dark (`#0f1713`) updates CSS variables immediately and respects `prefers-color-scheme` on first load.
- **CSS logical properties:** Grep `app/`, `components/`, and `styles/` to confirm no hardcoded `margin-left`, `margin-right`, `padding-left`, `padding-right`, `left:`, or `right:` layout rules where logical properties apply.

---

## 3. Database & Migration Verification

- Confirm all 4 migration files in `supabase/migrations/` (`0001`–`0004`) execute cleanly in order in a fresh Supabase project (via Supabase SQL Editor or `supabase db push` / local Postgres) with zero SQL errors.
- Confirm RLS is enabled on all 15 tables (`relrowsecurity = true` in `pg_class`).
- Confirm `subjects` (11 rows) and `tags` (6 rows) are populated.

---

## 4. Merge Readiness

- All automated checks (`tsc --noEmit`, `npm run lint`, `npm run build`) pass after the final edit.
- Working tree is clean (no untracked secrets or `.env.local` committed).
- Ready to merge `feat/phase-0-foundations` into `main` and proceed to **Phase 1: MVP**.
