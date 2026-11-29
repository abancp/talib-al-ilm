# Validation — Phase 4.3: Browser Notes Export

## Automated gates

- [x] `npm test -- --run` — 15/15 passed.
- [x] `npx tsc --noEmit`
- [x] `npm run lint`
- [x] `npm run build`

## Automated checks

- [x] Pure export tests cover all-course export, course filter, general-note exclusion, ordering, timestamp formatting, and heading escaping.
- [x] Signed-out `/en/me/notes/export` returns `307` to `/sign-in`.
- [x] Signed-out `/en/me/notes/export/print` returns `307` to `/sign-in`.
- [x] CSS audit shows no new physical `left/right` margin, padding, border, text alignment, or positioning.

## Result

Automated validation passed. Browser-only checks in `manual-checks.md` remain deferred until requested.
