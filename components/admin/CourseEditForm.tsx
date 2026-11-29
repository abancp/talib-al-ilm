'use client';

import { useRef, useState } from 'react';
import { CourseThumbnail } from '@/components/CourseThumbnail';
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
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteText, setDeleteText] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [message, setMessage] = useState('');

  const bucket = 'course-thumbnails';
  const storagePath = `courses/${course.id}/thumbnail`;
  const fileRef = useRef<HTMLInputElement>(null);

  async function persist(nextCoverUrl?: string | null): Promise<boolean> {
    const supabase = createClient();
    const { error } = await supabase
      .from('courses')
      .update({
        title: title.trim(),
        description: description.trim() || null,
        cover_url:
          nextCoverUrl !== undefined ? nextCoverUrl : coverUrl.trim() || null,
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
      return false;
    }

    let attributionError = '';
    try {
      const response = await fetch(`/api/admin/courses/${course.id}/book-author`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookId: bookId || null }),
      });
      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        attributionError = data.error ?? 'Book author attribution failed.';
      }
    } catch {
      attributionError = 'Book author attribution failed.';
    }

    setMessage(attributionError ? `Course saved, but ${attributionError}` : 'Course saved.');
    router.refresh();
    return true;
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      await persist();
    } finally {
      setSaving(false);
    }
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setMessage('');
    if (!file.type.startsWith('image/')) {
      setMessage('Please choose an image file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setMessage('Image must be 5 MB or smaller.');
      return;
    }

    setUploading(true);
    try {
      const supabase = createClient();
      const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(storagePath, file, { upsert: true, contentType: file.type });

      if (uploadError) {
        setMessage(uploadError.message);
        return;
      }

      const { data } = supabase.storage.from(bucket).getPublicUrl(storagePath);
      if (!data.publicUrl) {
        setMessage('Could not resolve the uploaded image URL.');
        return;
      }

      setCoverUrl(data.publicUrl);
      if (await persist(data.publicUrl)) {
        setMessage('Thumbnail uploaded and saved.');
      }
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  async function handleRemoveThumbnail() {
    setMessage('');
    const supabase = createClient();

    if (coverUrl.includes(`/${bucket}/`)) {
      const { error } = await supabase.storage.from(bucket).remove([storagePath]);
      if (error) {
        setMessage(error.message);
        return;
      }
    }

    setCoverUrl('');
    await persist(null);
  }

  async function handleDelete() {
    setDeleteError('');
    if (deleteText.trim() !== course.title.trim()) {
      setDeleteError('Type the exact course title to confirm deletion.');
      return;
    }
    if (!window.confirm('Delete this course and all its lessons, notes, and progress?')) return;

    setDeleting(true);
    try {
      const response = await fetch(`/api/admin/courses/${course.id}`, { method: 'DELETE' });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? 'Could not delete course.');
      router.push('/admin');
      router.refresh();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Could not delete course.');
    } finally {
      setDeleting(false);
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
        <p className="text-xs text-ink-muted">
          The kitab&apos;s author is added automatically as an Author attribution.
        </p>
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

      <div className="space-y-4">
        <div className="space-y-1.5">
          <span className="block text-sm font-medium text-ink">Thumbnail preview</span>
          <CourseThumbnail src={coverUrl} title={title} className="max-w-sm" />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="edit-cover-file" className="block text-sm font-medium text-ink">
            Upload image
          </label>
          <input
            ref={fileRef}
            id="edit-cover-file"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleUpload}
            disabled={uploading}
            className="block w-full text-sm text-ink file:me-3 file:rounded-lg file:border file:border-line file:bg-bg file:px-3 file:py-2 file:text-sm file:text-ink hover:file:border-gold disabled:opacity-60"
          />
          <p className="text-xs text-ink-muted">
            JPG, PNG or WebP, up to 5 MB. Stored in the course-thumbnails bucket.
          </p>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="edit-cover" className="block text-sm font-medium text-ink">
            Or thumbnail URL
          </label>
          <input
            id="edit-cover"
            type="url"
            dir="auto"
            value={coverUrl}
            onChange={(e) => setCoverUrl(e.target.value)}
            placeholder="https://i.ytimg.com/vi/VIDEO_ID/maxresdefault.jpg"
            className="w-full rounded-lg border border-line bg-bg px-3.5 py-2 text-sm text-ink focus:border-gold focus:outline-none"
          />
          <p className="text-xs text-ink-muted">
            Leave blank to use the first lesson&apos;s YouTube thumbnail.
          </p>
        </div>

        {coverUrl && (
          <button
            type="button"
            onClick={handleRemoveThumbnail}
            disabled={uploading}
            className="text-sm text-red-500 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold disabled:opacity-60"
          >
            Remove thumbnail
          </button>
        )}
      </div>

      {message && <p className="text-sm text-green">{message}</p>}

      <button
        type="submit"
        disabled={saving || uploading}
        className="rounded-lg bg-green px-5 py-2 text-sm font-medium text-surface transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        {saving ? 'Saving…' : 'Save Changes'}
      </button>

      <section className="space-y-2 rounded-lg border border-red-500/40 bg-bg p-4">
        <h2 className="text-sm font-semibold text-ink">Delete course</h2>
        <p className="text-xs text-ink-muted">
          This permanently removes lessons, notes, enrollments, progress, and bookmarks for this
          course. Type the exact title to confirm.
        </p>
        <input
          dir="auto"
          value={deleteText}
          onChange={(event) => {
            setDeleteText(event.target.value);
            setDeleteError('');
          }}
          placeholder={course.title}
          className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-gold focus:outline-none"
        />
        {deleteError && <p className="text-xs text-red-600">{deleteError}</p>}
        <button
          type="button"
          onClick={() => void handleDelete()}
          disabled={deleting || saving || uploading || deleteText.trim() !== course.title.trim()}
          className="rounded-lg border border-red-500/60 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-500/10 disabled:opacity-50"
        >
          {deleting ? 'Deleting…' : 'Delete course permanently'}
        </button>
      </section>
    </form>
  );
}
