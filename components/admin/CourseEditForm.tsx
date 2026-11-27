'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from '@/lib/i18n/routing';
import {
  FORMAT_LABELS,
  LEVEL_LABELS,
  type Book,
  type Course,
  type CourseFormat,
  type CourseLevel,
  type CourseStatus,
  type Scholar,
  type Subject,
} from '@/lib/types/database';

interface CourseEditFormProps {
  course: Course;
  subjects: Subject[];
  scholars: Scholar[];
  books: Book[];
}

export function CourseEditForm({ course, subjects, scholars, books }: CourseEditFormProps) {
  const router = useRouter();
  const [title, setTitle] = useState(course.title);
  const [description, setDescription] = useState(course.description ?? '');
  const [coverUrl, setCoverUrl] = useState(course.cover_url ?? '');
  const [subjectId, setSubjectId] = useState(course.subject_id);
  const [level, setLevel] = useState<CourseLevel>(course.level);
  const [language, setLanguage] = useState<'en' | 'ml' | 'ar'>(course.language);
  const [format, setFormat] = useState<CourseFormat>(course.format);
  const [scholarId, setScholarId] = useState(course.scholar_id ?? '');
  const [bookId, setBookId] = useState(course.book_id ?? '');
  const [status, setStatus] = useState<CourseStatus>(course.status);

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage('');

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from('courses')
        .update({
          title: title.trim(),
          description: description.trim() || null,
          cover_url: coverUrl.trim() || null,
          subject_id: subjectId,
          level,
          language,
          format,
          scholar_id: scholarId || null,
          book_id: bookId || null,
          status,
          published_at:
            status === 'published' && !course.published_at
              ? new Date().toISOString()
              : course.published_at,
        })
        .eq('id', course.id);

      if (error) {
        setMessage(error.message);
      } else {
        setMessage('Course saved.');
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSave}
      className="space-y-5 rounded-[var(--radius)] border border-line bg-surface p-6"
    >
      <div className="space-y-1.5">
        <label htmlFor="edit-title" className="block text-sm font-medium text-ink">
          Title
        </label>
        <input
          id="edit-title"
          type="text"
          required
          dir="auto"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full rounded-lg border border-line bg-bg px-3.5 py-2 text-sm text-ink focus:border-gold focus:outline-none"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor="edit-subject" className="block text-sm font-medium text-ink">
            Subject
          </label>
          <select
            id="edit-subject"
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink"
          >
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name_en}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="edit-level" className="block text-sm font-medium text-ink">
            Level
          </label>
          <select
            id="edit-level"
            value={level}
            onChange={(e) => setLevel(e.target.value as CourseLevel)}
            className="w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink"
          >
            {(Object.keys(LEVEL_LABELS) as CourseLevel[]).map((lvl) => (
              <option key={lvl} value={lvl}>
                {LEVEL_LABELS[lvl]}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="edit-status" className="block text-sm font-medium text-ink">
            Status
          </label>
          <select
            id="edit-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as CourseStatus)}
            className="w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink"
          >
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="edit-language" className="block text-sm font-medium text-ink">
            Content Language
          </label>
          <select
            id="edit-language"
            value={language}
            onChange={(e) => setLanguage(e.target.value as 'en' | 'ml' | 'ar')}
            className="w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink"
          >
            <option value="ml">Malayalam</option>
            <option value="en">English</option>
            <option value="ar">Arabic</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="edit-format" className="block text-sm font-medium text-ink">
            Format
          </label>
          <select
            id="edit-format"
            value={format}
            onChange={(e) => setFormat(e.target.value as CourseFormat)}
            className="w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink"
          >
            {(Object.keys(FORMAT_LABELS) as CourseFormat[]).map((fmt) => (
              <option key={fmt} value={fmt}>
                {FORMAT_LABELS[fmt]}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="edit-scholar" className="block text-sm font-medium text-ink">
            Scholar
          </label>
          <select
            id="edit-scholar"
            value={scholarId}
            onChange={(e) => setScholarId(e.target.value)}
            className="w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink"
          >
            <option value="">— None —</option>
            {scholars.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name_en}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="edit-book" className="block text-sm font-medium text-ink">
          Book (Kitab)
        </label>
        <select
          id="edit-book"
          value={bookId}
          onChange={(e) => setBookId(e.target.value)}
          className="w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink"
        >
          <option value="">— None —</option>
          {books.map((b) => (
            <option key={b.id} value={b.id}>
              {b.title_en}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="edit-desc" className="block text-sm font-medium text-ink">
          Description
        </label>
        <textarea
          id="edit-desc"
          rows={4}
          dir="auto"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full rounded-lg border border-line bg-bg px-3.5 py-2 text-sm text-ink focus:border-gold focus:outline-none"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="edit-cover" className="block text-sm font-medium text-ink">
          Thumbnail URL
        </label>
        <input
          id="edit-cover"
          type="url"
          dir="auto"
          value={coverUrl}
          onChange={(e) => setCoverUrl(e.target.value)}
          placeholder="https://i.ytimg.com/vi/VIDEO_ID/hqdefault.jpg"
          className="w-full rounded-lg border border-line bg-bg px-3.5 py-2 text-sm text-ink focus:border-gold focus:outline-none"
        />
        <p className="text-xs text-ink-muted">
          Leave blank to use the first lesson&apos;s YouTube thumbnail.
        </p>
      </div>

      {message && <p className="text-sm text-green">{message}</p>}

      <button
        type="submit"
        disabled={saving}
        className="rounded-lg bg-green px-5 py-2 text-sm font-medium text-surface transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        {saving ? 'Saving…' : 'Save Changes'}
      </button>
    </form>
  );
}
