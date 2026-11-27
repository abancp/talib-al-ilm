# Mission — Talab al-Ilm

> *Talab al-Ilm* (working title) is a free, lightweight platform that organizes Islamic learning by curating existing YouTube playlists of lectures and kitab explanations by qualified scholars into structured courses and learning paths.

---

## 1. Purpose

Students seeking authentic Islamic knowledge online often face scattered playlists with no clear starting point, progression, or way to track where they stopped. *Talab al-Ilm* solves this by providing **structure, attribution, and continuity**—so a student always knows what to study next, in what order, and where they left off.

- **Languages of content:** Malayalam, English, and Arabic (equal citizens in layout, typography, and search).
- **Cost to users:** Free, always.
- **Cost to run:** Target of ₹0/month (free-tier infrastructure).
- **License:** MIT License for platform code. All lectures and books remain the property of their respective scholars and publishers.

---

## 2. Core Principles

1. **Organize, do not host.** All video/audio remains on YouTube. The platform stores only links and metadata.
2. **Structure over volume.** The core value is ordered progression—foundational to advanced, per subject, pairing the right kitab with the right explanation.
3. **Scholar-first attribution.** Every course explicitly names the scholar, the book (if applicable), and links to the original YouTube source.
4. **Free and open.** No ads, no paywalls, no donations inside the app, and no tracking beyond learning progress.
5. **Tiny database.** Store the minimum required: courses are compact records, and progress is a single row per user per course.
6. **Language-first design.** English, Malayalam, and Arabic (with full RTL) are treated equally across UI, typography, and search.

---

## 3. Users and Roles

| Role | Capabilities |
|------|--------------|
| **Visitor** | Browse catalog, view course and track pages, view public notes |
| **Student** | Visitor capabilities + enroll, track progress, write/share notes, bookmark, submit playlist suggestions, report issues |
| **Curator** | Student capabilities + create/edit courses, manage tags/taxonomies, review suggestions and reports, moderate public notes |
| **Admin** | Curator capabilities + manage user roles, scholars, taxonomies, and site settings |

Authentication uses Google Sign-In and email magic links—no passwords are stored.

---

## 4. Content & Moderation Policy

- **Attribution:** Every course must identify the scholar, the kitab (if any), and the original source channel/playlist.
- **Curation accountability:** Curators only list content from scholars they can identify and vouch for; each course records the curator who approved it.
- **Transparent classification:** Content uses controlled vocabularies (Subject, Level, Language, Format, Tags, and optional Madhhab/school tags) rather than free-text chaos. Differences in methodology or school are clearly labeled, not hidden.
- **Educational scope only:** The platform organizes learning resources and does not issue religious rulings (*fatawa*). Course pages remind students to refer personal or religious questions to qualified scholars.
- **Copyright & takedowns:** The platform embeds and links via official YouTube APIs without mirroring or re-uploading. A takedown contact is provided to remove any listing on request.
- **Privacy:** Collect only email, display name, and learning data. No advertising identifiers. Users can export and delete their data.

---

## 5. Deliberately Out of Scope

- Hosting, mirroring, or downloading video or audio files.
- Paid content, subscriptions, in-app donations, or advertisements.
- Unmoderated open comment sections.
- Issuing religious rulings in any form.
