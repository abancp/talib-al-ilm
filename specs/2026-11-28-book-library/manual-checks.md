# Manual checks — Phase 5.1: Book Library & Reader

Sign in as a curator/admin.

## Admin

1. Open `/admin/books`.
2. Create a book with:
   - public Google Drive PDF link
   - uploaded thumbnail
   - one author and one translator
   - one explanation book
3. Edit the book and confirm all selections and thumbnail persist.
4. Try a non-Drive PDF link and confirm it is rejected.
5. Try deleting a book referenced by a course and confirm it is blocked.
6. Sign in as a student and confirm `/admin/books` is inaccessible.

## Public library

1. Open `/books`.
2. Filter by subject.
3. Confirm covers and PDF badges appear.
4. Open a book detail page.
5. Confirm authors, translators, sharhs, source kitabs, and courses render correctly.
6. Confirm mixed Arabic/Malayalam titles use the correct fonts and direction.

## Reader

1. Click **Read kitab**.
2. Confirm the Drive preview loads in the reader frame.
3. Switch height modes.
4. Click **Open in Google Drive** and confirm the original link opens.
5. Check light and dark themes and narrow/wide screens.

## Reminder

PWA/offline and email/SMS/push remain not implementing now.
