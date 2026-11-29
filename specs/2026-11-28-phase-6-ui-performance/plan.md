# Plan — Phase 6: UI/UX Polish, Navigation Speed & Full Responsiveness

## Task Group 1: Navigation Speed & Auth Deduplication
1. Wrap `getCurrentUser()` in `lib/auth.ts` with `React.cache` so multiple server calls in the same render pass reuse the same result.
2. Optimize `middleware.ts` to only call `supabase.auth.getUser()` when a Supabase auth cookie (`sb-`) exists on the request.
3. Add `components/NavigationProgress.tsx` — a lightweight top progress bar triggered on route transitions (`usePathname` / link clicks) and mount it in `app/[locale]/layout.tsx`.

## Task Group 2: Reusable Skeleton System & Route `loading.tsx` Files
1. Create `components/Skeleton.tsx` with theme-aware shimmer/pulse primitives (`Skeleton`, `CourseGridSkeleton`, `DetailPageSkeleton`, `DashboardSkeleton`, `LearnSkeleton`, `AdminListSkeleton`).
2. Add `loading.tsx` files for key route segments:
   - `app/[locale]/loading.tsx`
   - `app/[locale]/courses/loading.tsx`
   - `app/[locale]/courses/[slug]/loading.tsx`
   - `app/[locale]/learn/[slug]/loading.tsx`
   - `app/[locale]/me/loading.tsx`
   - `app/[locale]/me/profile/loading.tsx`
   - `app/[locale]/books/loading.tsx`
   - `app/[locale]/books/[slug]/loading.tsx`
   - `app/[locale]/tracks/loading.tsx`
   - `app/[locale]/scholars/loading.tsx`
   - `app/[locale]/admin/loading.tsx`

## Task Group 3: Global Shell, Mobile Drawer & Header/Footer Polish
1. Upgrade `components/SiteNav.tsx`:
   - Replace the small floating mobile dropdown with a full-height slide-out drawer + backdrop (`Escape` key close, body scroll lock, close button, clear active state).
   - Ensure tablet/desktop nav (`lg:flex`) never wraps awkwardly.
2. Polish `app/[locale]/layout.tsx` header & footer spacing and `components/AuthControls.tsx` mobile sizing.

## Task Group 4: Page-by-Page UI & Responsive Audit
1. **Home & Catalog (`app/[locale]/page.tsx`, `components/CatalogFilters.tsx`, `components/CourseCard.tsx`):**
   - Unify CTA button styles, improve hero spacing on mobile/desktop, make `CatalogFilters` responsive with clean mobile grid/stacking.
2. **Learn Workspace & Course Detail (`components/LearnWorkspace.tsx`, `components/NotesPanel.tsx`, `app/[locale]/courses/[slug]/page.tsx`):**
   - Optimize `LearnWorkspace` layout for mobile, tablet, desktop, and large screens (`xl:`/`2xl:`), clean header bar, touch-friendly lesson rows, and sticky/well-proportioned notes panel on desktop.
3. **My Learning & Profile (`app/[locale]/me/page.tsx`, `app/[locale]/me/profile/page.tsx`, `components/ContinueLearningCard.tsx`, `components/ActivityHeatmap.tsx`):**
   - Make quick-nav pills cleanly scrollable/wrapped on small screens, refine card grids and stat tiles, ensure `ActivityHeatmap` has clean horizontal scroll framing on mobile.
4. **Books & Reader (`components/BookReader.tsx`, `app/[locale]/books/page.tsx`, `app/[locale]/books/[slug]/page.tsx`):**
   - Ensure `BookReader` toolbar and iframe height modes work cleanly on mobile and large screens.
5. **Admin (`components/admin/AdminNav.tsx`, `app/[locale]/admin/page.tsx`):**
   - Make `AdminNav` horizontally scrollable (`overflow-x-auto`) on mobile so it stays single-row and clean, and polish admin list item responsiveness.

## Task Group 5: Verification
1. Run `npx tsc --noEmit`, `npm run lint`, and `npm run build` and verify zero errors.
