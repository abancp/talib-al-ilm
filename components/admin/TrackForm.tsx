'use client';

import { useState } from 'react';
import { useRouter } from '@/lib/i18n/routing';
import { slugify } from '@/lib/slug';
import type { CourseStatus, Subject, Track } from '@/lib/types/database';

interface TrackFormProps {
  track?: Track;
  subjects: Pick<Subject, 'id' | 'name_en'>[];
}

export function TrackForm({ track, subjects }: TrackFormProps) {
  const router = useRouter();
  const [title, setTitle] = useState(track?.title ?? '');
  const [slug, setSlug] = useState(track?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(Boolean(track));
  const [subjectId, setSubjectId] = useState(track?.subject_id ?? '');
  const [status, setStatus] = useState<CourseStatus>(track?.status ?? 'draft');
  const [description, setDescription] = useState(track?.description ?? '');
  const [coverUrl, setCoverUrl] = useState(track?.cover_url ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  function handleTitleChange(value: string) {
    setTitle(value);
    if (!slugTouched) setSlug(slugify(value));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');

    const payload = {
      title: title.trim(),
      slug: slug.trim(),
      subjectId: subjectId || null,
      status,
      description: description.trim(),
      coverUrl: coverUrl.trim(),
    };

    try {
      const res = await fetch(track ? `/api/admin/tracks/${track.id}` : '/api/admin/tracks', {
        method: track ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? 'Failed to save track.');
        return;
      }

      if (!track) {
        router.push(`/admin/tracks/${data.id}`);
        router.refresh();
        return;
      }

      setMessage('Track saved.');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unexpected error.');
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    'w-full rounded-lg border border-line bg-bg px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-gold focus:outline-none';

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-[var(--radius)] border border-line bg-surface p-6"
    >
      <div className="space-y-1">
        <h2 className="text-lg font-semibold text-ink">Track details</h2>
        <p className="text-xs text-ink-muted">
          A track is an ordered ladder of courses, from foundation to specialist.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor="track-title" className="block text-sm font-medium text-ink">
            Title *
          </label>
          <input
            id="track-title"
            type="text"
            required
            dir="auto"
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="track-slug" className="block text-sm font-medium text-ink">
            Slug
          </label>
          <input
            id="track-slug"
            type="text"
            value={slug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(e.target.value);
            }}
            className={inputClass}
          />
          <p className="text-xs text-ink-muted">Used in the public URL: /tracks/&lt;slug&gt;</p>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="track-subject" className="block text-sm font-medium text-ink">
            Subject
          </label>
          <select
            id="track-subject"
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className={inputClass}
          >
            <option value="">No subject</option>
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.name_en}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="track-status" className="block text-sm font-medium text-ink">
            Status
          </label>
          <select
            id="track-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as CourseStatus)}
            className={inputClass}
          >
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="track-cover" className="block text-sm font-medium text-ink">
            Cover image URL
          </label>
          <input
            id="track-cover"
            type="text"
            value={coverUrl}
            onChange={(e) => setCoverUrl(e.target.value)}
            placeholder="https://…"
            className={inputClass}
          />
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor="track-description" className="block text-sm font-medium text-ink">
            Description
          </label>
          <textarea
            id="track-description"
            rows={4}
            dir="auto"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      {message && (
        <p className="rounded-lg border border-green/30 bg-green/10 p-3 text-sm text-ink">
          {message}
        </p>
      )}
      {error && (
        <p className="rounded-lg border border-red-500/50 bg-red-500/10 p-3 text-sm text-ink">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={saving}
        className="rounded-lg bg-green px-4 py-2 text-sm font-medium text-surface transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        {saving ? 'Saving…' : track ? 'Save track' : 'Create track'}
      </button>
    </form>
  );
}
