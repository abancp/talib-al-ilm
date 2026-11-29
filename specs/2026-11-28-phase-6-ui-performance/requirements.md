# Requirements — Phase 6: UI/UX Polish, Navigation Speed & Full Responsiveness

## Scope
Upgrade the platform's perceived and actual navigation performance, visual polish, and responsive layout across all breakpoints (320px mobile, tablet, desktop, and large screens) while staying on `feat/ui-polish-navigation`.

## Decisions
1. **Phase Organization:** Added as **Phase 6** in `specs/roadmap.md`, tracked under `specs/2026-11-28-phase-6-ui-performance/`.
2. **Untracked File:** Keep `specs/custom_plan_4.md` untouched and untracked as requested.
3. **Navigation Speed Strategy (User-Friendly & Always Fresh):**
   - Wrap `getCurrentUser()` in React `cache()` so layout + page components share one auth/profile lookup per request instead of hitting Supabase Auth multiple times.
   - In `middleware.ts`, skip calling `supabase.auth.getUser()` when no `sb-*` auth cookie is present (public anonymous visitors get instant middleware pass-through without a Supabase Auth network round-trip).
   - Add a thin, non-intrusive top navigation progress bar (`NavigationProgress`) so every link click gives instant visual feedback.
   - Add route-level `loading.tsx` skeleton screens using reusable `Skeleton` primitives for every major route segment so Next.js streams the shell immediately instead of blocking on data.
4. **UI/UX & Responsive Audit Scope:**
   - **Global Shell & Mobile Nav:** Replace the small floating mobile dropdown in `SiteNav.tsx` with an accessible slide-out drawer + backdrop, smooth transitions, and clean touch targets (min 40px).
   - **Home & Catalog:** Hero polish, balanced action buttons (`primaryButton`/`secondaryButton`), responsive filter bar (`CatalogFilters.tsx`) on small screens, consistent `CourseCard` density and truncation.
   - **Course Detail & Learn Workspace:** Improve `/learn/[slug]` (`LearnWorkspace.tsx`) responsive grid — sticky/clean player + lesson list + notes panel on desktop/large screens (`xl:grid-cols-12` or `lg:grid-cols-3`), and ergonomic stacking + scrollable lesson list on mobile without cramped controls.
   - **My Learning & Profile (`/me`, `/me/profile`):** Clean quick-nav pills (horizontal scroll or tidy wrap on mobile), responsive stat tiles, smooth horizontal scroll indicator/framing for `ActivityHeatmap`, consistent `ProfileCourseSwitcher` & `ContinueLearningCard` spacing.
   - **Books & Reader (`/books`, `/books/[slug]`, `/books/[slug]/read`):** Clean responsive `BookReader` toolbar on mobile, responsive book grid & detail layout.
   - **Admin (`/admin/*`):** Horizontally scrollable `AdminNav` on mobile instead of awkward multi-row wrapping, responsive action headers and list rows.

## Non-Negotiables
- English UI only; preserve `dir="auto"` and Arabic/Malayalam typography rules (`styles/typography.css`).
- Use CSS logical properties (`ps-`, `pe-`, `ms-`, `me-`, `start-`, `end-`) — no hardcoded `left`/`right` margins/paddings.
- Preserve all existing functionality (auth, progress tracking, notes, bookmarks, book library, admin tools).
- `npx tsc --noEmit && npm run lint && npm run build` must all pass.
