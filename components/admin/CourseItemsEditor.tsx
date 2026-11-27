'use client';

import { useState } from 'react';
import { useRouter } from '@/lib/i18n/routing';
import { formatDuration, type CourseItem } from '@/lib/types/database';

interface CourseItemsEditorProps {
  courseId: string;
  language: 'en' | 'ml' | 'ar';
  items: CourseItem[];
}

export function CourseItemsEditor({
  courseId,
  language,
  items: initialItems,
}: CourseItemsEditorProps) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [urlOrId, setUrlOrId] = useState('');
  const [title, setTitle] = useState('');
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!urlOrId.trim()) return;
    setAdding(true);
    setError('');

    try {
      const res = await fetch('/api/admin/course-items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courseId,
          urlOrId: urlOrId.trim(),
          title: title.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Failed to add video.');
        return;
      }
      setItems((prev) => [...prev, data as CourseItem]);
      setUrlOrId('');
      setTitle('');
      router.refresh();
    } finally {
      setAdding(false);
    }
  }

  async function handleDelete(itemId: string) {
    const res = await fetch('/api/admin/course-items', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ itemId }),
    });
    if (res.ok) {
      setItems((prev) => prev.filter((i) => i.id !== itemId));
      router.refresh();
    }
  }

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold text-ink">Lessons ({items.length})</h2>

      <form
        onSubmit={handleAdd}
        className="flex flex-wrap gap-2 rounded-[var(--radius)] border border-line bg-surface p-4"
      >
        <input
          type="text"
          required
          value={urlOrId}
          onChange={(e) => setUrlOrId(e.target.value)}
          placeholder="YouTube video URL or ID"
          className="min-w-52 flex-1 rounded-lg border border-line bg-bg px-3 py-1.5 text-sm text-ink"
        />
        <input
          type="text"
          dir="auto"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Optional title (auto-fetched if blank)"
          className="min-w-44 flex-1 rounded-lg border border-line bg-bg px-3 py-1.5 text-sm text-ink"
        />
        <button
          type="submit"
          disabled={adding}
          className="rounded-lg bg-green px-4 py-1.5 text-sm font-medium text-surface disabled:opacity-50"
        >
          {adding ? 'Adding…' : '+ Add Video'}
        </button>
      </form>

      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}

      <div className="divide-y divide-line rounded-[var(--radius)] border border-line bg-surface">
        {items.map((item) => (
          <div key={item.id} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
            <div className="flex items-center gap-3">
              <span className="w-6 text-xs text-ink-muted">{item.position}.</span>
              <span dir="auto" lang={language} className="text-ink">
                {item.title}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-ink-muted">{formatDuration(item.duration_sec)}</span>
              <button
                type="button"
                onClick={() => handleDelete(item.id)}
                className="text-xs text-ink-muted hover:text-red-500"
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
