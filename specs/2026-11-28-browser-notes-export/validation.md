# Validation — Phase 4.3: Browser Notes Export

## Automated gates

- [ ] `npm test -- --run`
- [ ] `npx tsc --noEmit`
- [ ] `npm run lint`
- [ ] `npm run build`

## Automated checks

- [ ] Pure export tests cover all-course export, course filter, general-note exclusion, ordering, timestamp formatting, and heading escaping.
- [ ] Signed-out `/me/notes/export` returns a redirect to `/sign-in`.
- [ ] Signed-out `/me/notes/export/print` returns a redirect to `/sign-in`.
- [ ] CSS audit shows no physical `left/right` margin, padding, border, text alignment, or positioning in new code.

## Result

Run after implementation and record here.
