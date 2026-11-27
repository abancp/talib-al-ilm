'use client';

import { useState } from 'react';
import { useRouter } from '@/lib/i18n/routing';
import {
  FORMAT_LABELS,
  LEVEL_LABELS,
  SCHOLAR_ROLE_LABELS,
  type Book,
  type CourseFormat,
  type CourseLevel,
  type Scholar,
  type ScholarRole,
  type Subject,
  type Tag,
} from '@/lib/types/database';

interface CourseImportFormProps {
  subjects: Subject[];
  scholars: Scholar[];
  books: Book[];
  tags: Tag[];
}

interface PendingScholar {
  scholarId: string;
  role: ScholarRole;
  name: string;
}

export function CourseImportForm({
  subjects,
  scholars: initialScholars,
  books: initialBooks,
  tags: initialTags,
}: CourseImportFormProps) {
  const router = useRouter();
  const [scholars, setScholars] = useState(initialScholars);
  const [books, setBooks] = useState(initialBooks);
  const [tags, setTags] = useState(initialTags);

  const [mode, setMode] = useState<'videos' | 'playlist'>('videos');
  const [playlistUrl, setPlaylistUrl] = useState('');
  const [videoLines, setVideoLines] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? '');
  const [level, setLevel] = useState<CourseLevel>('foundation');
  const [language, setLanguage] = useState<'en' | 'ml' | 'ar'>('ml');
  const [format, setFormat] = useState<CourseFormat>('sharh');

  const [pendingScholars, setPendingScholars] = useState<PendingScholar[]>([]);
  const [pickScholarId, setPickScholarId] = useState(initialScholars[0]?.id ?? '');
  const [pickRole, setPickRole] = useState<ScholarRole>('class_by');

  const [bookId, setBookId] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [status, setStatus] = useState<'draft' | 'published'>('published');

  const [newScholarName, setNewScholarName] = useState('');
  const [newBookTitle, setNewBookTitle] = useState('');
  const [newBookAuthor, setNewBookAuthor] = useState('');
  const [newTagLabel, setNewTagLabel] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function quickAddScholar() {
    if (!newScholarName.trim()) return;
    setError('');
    const res = await fetch('/api/admin/taxonomy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: 'scholar', nameEn: newScholarName.trim() }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? 'Failed to create scholar');
      return;
    }
    setScholars((prev) => [...prev, data]);
    setPickScholarId(data.id);
    setPendingScholars((prev) => [
      ...prev,
      { scholarId: data.id, role: pickRole, name: data.name_en },
    ]);
    setNewScholarName('');
  }

  function addSelectedScholar() {
    if (!pickScholarId) return;
    if (pendingScholars.some((s) => s.scholarId === pickScholarId && s.role === pickRole)) {
      return;
    }
    const found = scholars.find((s) => s.id === pickScholarId);
    if (!found) return;
    setPendingScholars((prev) => [
      ...prev,
      { scholarId: pickScholarId, role: pickRole, name: found.name_en },
    ]);
  }

  function removePendingScholar(scholarId: string, role: ScholarRole) {
    setPendingScholars((prev) =>
      prev.filter((s) => !(s.scholarId === scholarId && s.role === role)),
    );
  }

  async function quickAddBook() {
    if (!newBookTitle.trim()) return;
    setError('');
    const res = await fetch('/api/admin/taxonomy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'book',
        titleEn: newBookTitle.trim(),
        author: newBookAuthor.trim() || undefined,
        subjectId: subjectId || null,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? 'Failed to create book');
      return;
    }
    setBooks((prev) => [...prev, data]);
    setBookId(data.id);
    setNewBookTitle('');
    setNewBookAuthor('');
  }

  function toggleTag(id: string) {
    setSelectedTags((prev) => (prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]));
  }

  async function quickAddTag() {
    if (!newTagLabel.trim()) return;
    setError('');
    const res = await fetch('/api/admin/taxonomy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: 'tag', labelEn: newTagLabel.trim() }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? 'Failed to create tag');
      return;
    }
    setTags((prev) => [...prev, data]);
    setSelectedTags((prev) => [...prev, data.id]);
    setNewTagLabel('');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    const videos = videoLines
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [urlOrId, ...titleParts] = line.split('|');
        const customTitle = titleParts.join('|').trim();
        return {
          urlOrId: urlOrId.trim(),
          title: customTitle || undefined,
        };
      });

    try {
      const res = await fetch('/api/import-playlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          playlistUrl: mode === 'playlist' ? playlistUrl : undefined,
          videos: mode === 'videos' ? videos : undefined,
          title: title.trim() || undefined,
          description: description.trim() || undefined,
          subjectId,
          level,
          language,
          format,
          scholars: pendingScholars.map((s) => ({ scholarId: s.scholarId, role: s.role })),
          bookId: bookId || null,
          tagIds: selectedTags,
          status,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Course creation failed.');
        return;
      }
      router.push(`/admin/courses/${data.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unexpected error.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-[var(--radius)] border border-line bg-surface p-6"
    >
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setMode('videos')}
          className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
            mode === 'videos'
              ? 'bg-green text-surface'
              : 'border border-line bg-bg text-ink-muted hover:text-ink'
          }`}
        >
          Add YouTube Videos (Custom Playlist)
        </button>
        <button
          type="button"
          onClick={() => setMode('playlist')}
          className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
            mode === 'playlist'
              ? 'bg-green text-surface'
              : 'border border-line bg-bg text-ink-muted hover:text-ink'
          }`}
        >
          Direct YouTube Playlist URL
        </button>
      </div>

      {mode === 'videos' ? (
        <div className="space-y-1.5">
          <label htmlFor="videoLines" className="block text-sm font-medium text-ink">
            YouTube Video URLs or IDs (one per line) *
          </label>
          <textarea
            id="videoLines"
            rows={5}
            required
            value={videoLines}
            onChange={(e) => setVideoLines(e.target.value)}
            placeholder={
              'https://www.youtube.com/watch?v=...\nhttps://youtu.be/... | Optional Lesson Title'
            }
            className="w-full rounded-lg border border-line bg-bg px-3.5 py-2 font-mono text-xs text-ink focus:border-gold focus:outline-none"
          />
          <p className="text-xs text-ink-muted">
            Titles are fetched automatically from YouTube if omitted, or add{' '}
            <code>| Custom Title</code> after a URL.
          </p>
        </div>
      ) : (
        <div className="space-y-1.5">
          <label htmlFor="playlistUrl" className="block text-sm font-medium text-ink">
            YouTube Playlist URL or ID *
          </label>
          <input
            id="playlistUrl"
            type="text"
            required
            value={playlistUrl}
            onChange={(e) => setPlaylistUrl(e.target.value)}
            placeholder="https://www.youtube.com/playlist?list=PL..."
            className="w-full rounded-lg border border-line bg-bg px-3.5 py-2 text-sm text-ink focus:border-gold focus:outline-none"
          />
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="title" className="block text-sm font-medium text-ink">
            Course Title {mode === 'videos' ? '*' : '(optional override)'}
          </label>
          <input
            id="title"
            type="text"
            dir="auto"
            required={mode === 'videos'}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              mode === 'playlist' ? 'Uses YouTube playlist title if blank' : 'e.g. Usul al-Thalatha'
            }
            className="w-full rounded-lg border border-line bg-bg px-3.5 py-2 text-sm text-ink focus:border-gold focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="subjectId" className="block text-sm font-medium text-ink">
            Subject *
          </label>
          <select
            id="subjectId"
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="w-full rounded-lg border border-line bg-bg px-3.5 py-2 text-sm text-ink focus:border-gold focus:outline-none"
          >
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name_en}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="level" className="block text-sm font-medium text-ink">
            Level *
          </label>
          <select
            id="level"
            value={level}
            onChange={(e) => setLevel(e.target.value as CourseLevel)}
            className="w-full rounded-lg border border-line bg-bg px-3.5 py-2 text-sm text-ink focus:border-gold focus:outline-none"
          >
            {(Object.keys(LEVEL_LABELS) as CourseLevel[]).map((lvl) => (
              <option key={lvl} value={lvl}>
                {LEVEL_LABELS[lvl]}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="language" className="block text-sm font-medium text-ink">
            Content Language *
          </label>
          <select
            id="language"
            value={language}
            onChange={(e) => setLanguage(e.target.value as 'en' | 'ml' | 'ar')}
            className="w-full rounded-lg border border-line bg-bg px-3.5 py-2 text-sm text-ink focus:border-gold focus:outline-none"
          >
            <option value="ml">Malayalam</option>
            <option value="en">English</option>
            <option value="ar">Arabic</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="format" className="block text-sm font-medium text-ink">
            Format
          </label>
          <select
            id="format"
            value={format}
            onChange={(e) => setFormat(e.target.value as CourseFormat)}
            className="w-full rounded-lg border border-line bg-bg px-3.5 py-2 text-sm text-ink focus:border-gold focus:outline-none"
          >
            {(Object.keys(FORMAT_LABELS) as CourseFormat[]).map((fmt) => (
              <option key={fmt} value={fmt}>
                {FORMAT_LABELS[fmt]}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="status" className="block text-sm font-medium text-ink">
            Initial Status
          </label>
          <select
            id="status"
            value={status}
            onChange={(e) => setStatus(e.target.value as 'draft' | 'published')}
            className="w-full rounded-lg border border-line bg-bg px-3.5 py-2 text-sm text-ink focus:border-gold focus:outline-none"
          >
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
        </div>
      </div>

      <div className="space-y-3 rounded-lg border border-line bg-bg p-4">
        <div className="space-y-1">
          <span className="block text-sm font-medium text-ink">
            Scholars &amp; Roles (Class by, Explanation by, Author, Translated by)
          </span>
          <p className="text-xs text-ink-muted">
            Add multiple scholars if the book author and the teacher/explainer are different.
          </p>
        </div>

        {pendingScholars.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {pendingScholars.map((s) => (
              <span
                key={`${s.scholarId}-${s.role}`}
                className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs text-ink"
              >
                <span className="text-gold">{SCHOLAR_ROLE_LABELS[s.role]}:</span>
                <span dir="auto">{s.name}</span>
                <button
                  type="button"
                  onClick={() => removePendingScholar(s.scholarId, s.role)}
                  className="text-ink-muted hover:text-red-500"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <select
            aria-label="Select scholar"
            value={pickScholarId}
            onChange={(e) => setPickScholarId(e.target.value)}
            className="min-w-44 flex-1 rounded-lg border border-line bg-surface px-3 py-1.5 text-sm text-ink"
          >
            <option value="">— Select scholar —</option>
            {scholars.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name_en}
              </option>
            ))}
          </select>

          <select
            aria-label="Select scholar role"
            value={pickRole}
            onChange={(e) => setPickRole(e.target.value as ScholarRole)}
            className="rounded-lg border border-line bg-surface px-3 py-1.5 text-sm text-ink"
          >
            {(Object.keys(SCHOLAR_ROLE_LABELS) as ScholarRole[]).map((r) => (
              <option key={r} value={r}>
                {SCHOLAR_ROLE_LABELS[r]}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={addSelectedScholar}
            disabled={!pickScholarId}
            className="rounded-lg border border-line bg-surface px-3 py-1.5 text-sm text-ink hover:border-gold disabled:opacity-50"
          >
            + Add
          </button>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            dir="auto"
            value={newScholarName}
            onChange={(e) => setNewScholarName(e.target.value)}
            placeholder="Quick-add new scholar name"
            className="flex-1 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs text-ink"
          />
          <button
            type="button"
            onClick={quickAddScholar}
            className="rounded-lg border border-line bg-surface px-3 py-1.5 text-xs text-ink hover:border-gold"
          >
            Create &amp; Add
          </button>
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor="bookId" className="block text-sm font-medium text-ink">
          Book (Kitab, optional)
        </label>
        <select
          id="bookId"
          value={bookId}
          onChange={(e) => setBookId(e.target.value)}
          className="w-full rounded-lg border border-line bg-bg px-3.5 py-2 text-sm text-ink focus:border-gold focus:outline-none"
        >
          <option value="">— None —</option>
          {books.map((b) => (
            <option key={b.id} value={b.id}>
              {b.title_en}
              {b.author ? ` (${b.author})` : ''}
            </option>
          ))}
        </select>
        <p className="text-xs text-ink-muted">
          The kitab&apos;s author is added automatically as an Author attribution.
        </p>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            dir="auto"
            value={newBookTitle}
            onChange={(e) => setNewBookTitle(e.target.value)}
            placeholder="Quick-add book title"
            className="min-w-44 flex-1 rounded-lg border border-line bg-bg px-3 py-1.5 text-xs text-ink"
          />
          <input
            type="text"
            dir="auto"
            value={newBookAuthor}
            onChange={(e) => setNewBookAuthor(e.target.value)}
            placeholder="Book author (optional)"
            className="min-w-40 flex-1 rounded-lg border border-line bg-bg px-3 py-1.5 text-xs text-ink"
          />
          <button
            type="button"
            onClick={quickAddBook}
            className="rounded-lg border border-line px-3 py-1.5 text-xs text-ink hover:border-gold"
          >
            Add Book
          </button>
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="description" className="block text-sm font-medium text-ink">
          Description (optional)
        </label>
        <textarea
          id="description"
          rows={3}
          dir="auto"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Course overview or kitab context"
          className="w-full rounded-lg border border-line bg-bg px-3.5 py-2 text-sm text-ink focus:border-gold focus:outline-none"
        />
      </div>

      <div className="space-y-2">
        <span className="block text-sm font-medium text-ink">Tags</span>
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => {
              const active = selectedTags.includes(tag.id);
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => toggleTag(tag.id)}
                  className={`rounded-full px-3 py-1 text-xs transition-colors ${
                    active
                      ? 'bg-green text-surface'
                      : 'border border-line bg-bg text-ink-muted hover:text-ink'
                  }`}
                >
                  {tag.label_en}
                </button>
              );
            })}
          </div>
        )}
        <div className="flex gap-2">
          <input
            type="text"
            dir="auto"
            value={newTagLabel}
            onChange={(e) => setNewTagLabel(e.target.value)}
            placeholder="Quick-add tag (e.g. Ramadan, Prayer)"
            className="flex-1 rounded-lg border border-line bg-bg px-3 py-1.5 text-xs text-ink"
          />
          <button
            type="button"
            onClick={quickAddTag}
            className="rounded-lg border border-line px-3 py-1.5 text-xs text-ink hover:border-gold"
          >
            Add Tag
          </button>
        </div>
      </div>

      {error && (
        <p className="rounded-lg border border-red-400/40 bg-bg p-3 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="rounded-lg bg-green px-5 py-2.5 text-sm font-medium text-surface transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        {submitting ? 'Creating course…' : 'Create Course'}
      </button>
    </form>
  );
}
