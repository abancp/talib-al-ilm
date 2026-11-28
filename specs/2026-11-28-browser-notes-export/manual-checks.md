# Manual checks — Phase 4.3: Browser Notes Export

Sign in with a test student.

## A. Export controls

1. Open `/me/notes/export`.
2. Confirm only your own notes are counted.
3. Select a course and confirm the counts and Markdown output change.
4. Uncheck general notes and confirm those notes disappear from the output.
5. Click **Download Markdown** and open the file.
   - Course and lesson headings are present.
   - Timestamps use `m:ss` or `h:mm:ss`.
   - Markdown bodies are unchanged.
   - Malayalam and Arabic text render correctly.

## B. PDF

1. Click **Save as PDF**.
2. Confirm the print view opens with the same filters.
3. Use browser print preview.
   - Print button and back link are hidden.
   - Page breaks do not split note bodies where avoidable.
   - Save as PDF produces a readable file.

## C. Empty and auth states

1. With no notes, confirm the empty state and disabled export controls.
2. Sign out and open both export routes; both redirect to `/sign-in`.

## D. Visual

1. Check light and dark themes.
2. Check narrow and wide screens.
3. Confirm no horizontal overflow.
