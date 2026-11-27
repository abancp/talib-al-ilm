'use client';

import { useState } from 'react';
import { useRouter } from '@/lib/i18n/routing';
import {
  LEVEL_LABELS,
  LEVEL_ORDER,
  LEVEL_RANK,
  type Course,
  type CourseLevel,
  type TrackCourse,
} from '@/lib/types/database';

interface TrackCoursesEditorProps {
  trackId: string;
  courses: Pick<Course, 'id' | 'title' | 'slug' | 'level' | 'language' | 'status'>[];
  initial: TrackCourse[];
}

interface Entry {
  courseId: string;
  level: CourseLevel;
}

export function TrackCoursesEditor({
  trackId,
  courses,
  initial,
}: TrackCoursesEditorProps) {
  const router = useRouter();
  const courseMap = new Map(courses.map((course) => [course.id, course]));
  const [entries, setEntries] = useState<Entry[]>(() =>
    [...initial]
      .filter((item) => courseMap.has(item.course_id))
      .sort((a, b) => {
        const levelDiff = LEVEL_RANK[a.level] - LEVEL_RANK[b.level];
        return levelDiff !== 0 ? levelDiff : a.position - b.position;
      })
      .map((item) => ({ courseId: item.course_id, level: item.level })),
  );
  const [newCourseId, setNewCourseId] = useState('');
  const [newLevel, setNewLevel] = useState<CourseLevel>('foundation');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const available = courses.filter(
    (course) => !entries.some((entry) => entry.courseId === course.id),
  );

  function addCourse() {
    const selected = newCourseId || available[0]?.id;
    if (!selected) return;
    if (entries.some((entry) => entry.courseId === selected)) return;
    setEntries((prev) => [...prev, { courseId: selected, level: newLevel }]);
    setNewCourseId('');
    setMessage('');
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= entries.length) return;
    setEntries((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
    setMessage('');
  }

  function remove(index: number) {
    setEntries((prev) => prev.filter((_, i) => i !== index));
    setMessage('');
  }

  function updateLevel(index: number, level: CourseLevel) {
    setEntries((prev) => prev.map((entry, i) => (i === index ? { ...entry, level } : entry)));
    setMessage('');
  }

  async function save() {
    setSaving(true);
    setError('');
    setMessage('');

    try {
      const res = await fetch(`/api/admin/tracks/${trackId}/courses`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courses: entries.map((entry, index) => ({
            courseId: entry.courseId,
            level: entry.level,
            position: index,
          })),
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? 'Failed to save track courses.');
        return;
      }

      setMessage('Track courses saved.');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unexpected error.');
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    'rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink focus:border-gold focus:outline-none';

  return (
    <section className="space-y-4 rounded-[var(--radius)] border border-line bg-surface p-6">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold text-ink">Track courses ({entries.length})</h2>
        <p className="text-xs text-ink-muted">
          Add courses, assign a level, and use the arrows to set the recommended order.
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-52 flex-1 space-y-1.5">
          <label htmlFor="track-new-course" className="block text-sm font-medium text-ink">
            Course
          </label>
          <select
            id="track-new-course"
            value={newCourseId || available[0]?.id || ''}
            onChange={(e) => setNewCourseId(e.target.value)}
            className={`w-full ${inputClass}`}
            disabled={available.length === 0}
          >
            {available.length === 0 ? (
              <option value="">All courses already added</option>
            ) : (
              available.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.title} ({course.status})
                </option>
              ))
            )}
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="track-new-level" className="block text-sm font-medium text-ink">
            Level
          </label>
          <select
            id="track-new-level"
            value={newLevel}
            onChange={(e) => setNewLevel(e.target.value as CourseLevel)}
            className={inputClass}
          >
            {LEVEL_ORDER.map((level) => (
              <option key={level} value={level}>
                {LEVEL_LABELS[level]}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={addCourse}
          disabled={available.length === 0}
          className="rounded-lg border border-line px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:border-gold disabled:opacity-50"
        >
          Add course
        </button>
      </div>

      {entries.length === 0 ? (
        <p className="rounded-lg border border-line bg-bg p-4 text-sm text-ink-muted">
          No courses in this track yet. Add the first course above.
        </p>
      ) : (
        <ol className="space-y-2">
          {entries.map((entry, index) => {
            const course = courseMap.get(entry.courseId);
            return (
              <li
                key={entry.courseId}
                className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-bg p-3"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line text-xs text-ink-muted">
                  {index + 1}
                </span>

                <div className="min-w-0 flex-1">
                  <p dir="auto" className="truncate text-sm font-medium text-ink">
                    {course?.title ?? 'Course'}
                  </p>
                  <p className="text-xs text-ink-muted">
                    {course?.language?.toUpperCase() ?? ''} · {course?.status ?? ''}
                  </p>
                </div>

                <select
                  aria-label={`Level for ${course?.title ?? 'course'}`}
                  value={entry.level}
                  onChange={(e) => updateLevel(index, e.target.value as CourseLevel)}
                  className={inputClass}
                >
                  {LEVEL_ORDER.map((level) => (
                    <option key={level} value={level}>
                      {LEVEL_LABELS[level]}
                    </option>
                  ))}
                </select>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => move(index, -1)}
                    disabled={index === 0}
                    aria-label={`Move ${course?.title ?? 'course'} up`}
                    className="rounded-lg border border-line px-2 py-1 text-xs text-ink-muted hover:border-gold hover:text-ink disabled:opacity-40"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => move(index, 1)}
                    disabled={index === entries.length - 1}
                    aria-label={`Move ${course?.title ?? 'course'} down`}
                    className="rounded-lg border border-line px-2 py-1 text-xs text-ink-muted hover:border-gold hover:text-ink disabled:opacity-40"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(index)}
                    aria-label={`Remove ${course?.title ?? 'course'}`}
                    className="rounded-lg border border-red-500/40 px-2 py-1 text-xs text-ink hover:border-red-500"
                  >
                    Remove
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      )}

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
        type="button"
        onClick={save}
        disabled={saving}
        className="rounded-lg bg-green px-4 py-2 text-sm font-medium text-surface transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        {saving ? 'Saving…' : 'Save track courses'}
      </button>
    </section>
  );
}
