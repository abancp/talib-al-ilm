'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/client';
import type { ReportType } from '@/lib/types/database';

const suggestionSchema = z.object({
  playlistUrl: z.string().trim().url('Enter a full YouTube playlist URL.').max(300),
  note: z.string().trim().max(1000).optional(),
});

const reportSchema = z.object({
  courseId: z.string().uuid('Choose a course.'),
  itemId: z.string().uuid().nullable(),
  type: z.enum(['dead_video', 'wrong_order', 'wrong_attribution', 'other']),
  message: z.string().trim().max(1000).optional(),
});

const inputClass =
  'w-full rounded-lg border border-line bg-surface p-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-gold focus:outline-none';

export function SuggestionForm({ userId }: { userId: string }) {
  const [playlistUrl, setPlaylistUrl] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setSuccess('');
    const parsed = suggestionSchema.safeParse({
      playlistUrl,
      note: note.trim() || undefined,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Check the form and try again.');
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const { error: insertError } = await supabase.from('suggestions').insert({
        user_id: userId,
        playlist_url: parsed.data.playlistUrl,
        note: parsed.data.note ?? null,
      });
      if (insertError) throw insertError;
      setPlaylistUrl('');
      setNote('');
      setSuccess('Thanks — your suggestion is queued for curator review.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit suggestion.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-[var(--radius)] border border-line bg-surface p-6">
      <label className="block space-y-1 text-sm font-medium text-ink">
        YouTube playlist URL
        <input
          type="url"
          required
          maxLength={300}
          value={playlistUrl}
          onChange={(event) => setPlaylistUrl(event.target.value)}
          placeholder="https://www.youtube.com/playlist?list=..."
          className={inputClass}
        />
      </label>
      <label className="block space-y-1 text-sm font-medium text-ink">
        Why should we add it? (optional)
        <textarea
          rows={3}
          maxLength={1000}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Scholar, subject, or why it helps students"
          className={inputClass}
        />
      </label>
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      {success && <p className="text-sm text-green">{success}</p>}
      <button
        type="submit"
        disabled={busy}
        className="rounded-lg bg-green px-4 py-2 text-sm font-medium text-surface disabled:opacity-50"
      >
        {busy ? 'Submitting…' : 'Submit suggestion'}
      </button>
    </form>
  );
}

interface ReportFormProps {
  userId: string;
  courses: { id: string; title: string }[];
  initialCourseId: string;
  initialItemId: string;
}

export function ReportForm({ userId, courses, initialCourseId, initialItemId }: ReportFormProps) {
  const [courseId, setCourseId] = useState(initialCourseId);
  const [itemId, setItemId] = useState(initialItemId);
  const [type, setType] = useState<ReportType>('dead_video');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  const { data: items = [] } = useQuery<{ id: string; title: string }[]>({
    queryKey: ['report-items', courseId],
    queryFn: async () => {
      if (!courseId) return [];
      const supabase = createClient();
      const { data, error: queryError } = await supabase
        .from('course_items')
        .select('id, title')
        .eq('course_id', courseId)
        .order('position');
      if (queryError) throw queryError;
      return (data as { id: string; title: string }[] | null) ?? [];
    },
    enabled: Boolean(courseId),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setSuccess('');
    const parsed = reportSchema.safeParse({
      courseId,
      itemId: itemId || null,
      type,
      message: message.trim() || undefined,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Check the form and try again.');
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const { error: insertError } = await supabase.from('reports').insert({
        user_id: userId,
        course_id: parsed.data.courseId,
        item_id: parsed.data.itemId,
        type: parsed.data.type,
        message: parsed.data.message ?? null,
      });
      if (insertError) throw insertError;
      setItemId('');
      setMessage('');
      setSuccess('Thanks — curators will review this report.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit report.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-[var(--radius)] border border-line bg-surface p-6">
      <label className="block space-y-1 text-sm font-medium text-ink">
        Course
        <select
          required
          value={courseId}
          onChange={(event) => {
            setCourseId(event.target.value);
            setItemId('');
          }}
          className={inputClass}
        >
          <option value="">Choose a course</option>
          {courses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.title}
            </option>
          ))}
        </select>
      </label>
      <label className="block space-y-1 text-sm font-medium text-ink">
        Lesson (optional)
        <select
          value={itemId}
          onChange={(event) => setItemId(event.target.value)}
          className={inputClass}
        >
          <option value="">Whole course</option>
          {items.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title}
            </option>
          ))}
        </select>
      </label>
      <label className="block space-y-1 text-sm font-medium text-ink">
        Issue type
        <select
          value={type}
          onChange={(event) => setType(event.target.value as ReportType)}
          className={inputClass}
        >
          <option value="dead_video">Dead video</option>
          <option value="wrong_order">Wrong lesson order</option>
          <option value="wrong_attribution">Wrong attribution</option>
          <option value="other">Other issue</option>
        </select>
      </label>
      <label className="block space-y-1 text-sm font-medium text-ink">
        Details (optional)
        <textarea
          rows={3}
          maxLength={1000}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="What did you notice?"
          className={inputClass}
        />
      </label>
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      {success && <p className="text-sm text-green">{success}</p>}
      <button
        type="submit"
        disabled={busy}
        className="rounded-lg bg-green px-4 py-2 text-sm font-medium text-surface disabled:opacity-50"
      >
        {busy ? 'Submitting…' : 'Submit report'}
      </button>
    </form>
  );
}
