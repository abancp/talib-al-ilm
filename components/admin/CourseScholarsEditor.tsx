'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from '@/lib/i18n/routing';
import {
  SCHOLAR_ROLE_LABELS,
  type Scholar,
  type ScholarRole,
} from '@/lib/types/database';

export interface AssignedScholar {
  scholar_id: string;
  role: ScholarRole;
  name_en: string;
}

interface CourseScholarsEditorProps {
  courseId: string;
  scholars: Scholar[];
  assigned: AssignedScholar[];
}

export function CourseScholarsEditor({
  courseId,
  scholars: initialScholars,
  assigned: initialAssigned,
}: CourseScholarsEditorProps) {
  const router = useRouter();
  const [scholars, setScholars] = useState(initialScholars);
  const [assigned, setAssigned] = useState(initialAssigned);
  const [scholarId, setScholarId] = useState(initialScholars[0]?.id ?? '');
  const [role, setRole] = useState<ScholarRole>('class_by');
  const [newScholarName, setNewScholarName] = useState('');
  const [saving, setSaving] = useState(false);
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
      setError(data.error ?? 'Failed to add scholar');
      return;
    }
    setScholars((prev) => [...prev, data]);
    setScholarId(data.id);
    setNewScholarName('');
  }

  async function handleAssign() {
    if (!scholarId) return;
    if (assigned.some((a) => a.scholar_id === scholarId && a.role === role)) {
      return;
    }
    setSaving(true);
    setError('');
    try {
      const supabase = createClient();
      const { error: insertErr } = await supabase.from('course_scholars').insert({
        course_id: courseId,
        scholar_id: scholarId,
        role,
        position: assigned.length,
      });
      if (insertErr) {
        setError(insertErr.message);
        return;
      }
      const match = scholars.find((s) => s.id === scholarId);
      setAssigned((prev) => [
        ...prev,
        { scholar_id: scholarId, role, name_en: match?.name_en ?? 'Scholar' },
      ]);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove(targetScholarId: string, targetRole: ScholarRole) {
    const supabase = createClient();
    const { error: delErr } = await supabase
      .from('course_scholars')
      .delete()
      .eq('course_id', courseId)
      .eq('scholar_id', targetScholarId)
      .eq('role', targetRole);

    if (delErr) {
      setError(delErr.message);
      return;
    }
    setAssigned((prev) =>
      prev.filter((a) => !(a.scholar_id === targetScholarId && a.role === targetRole)),
    );
    router.refresh();
  }

  return (
    <section className="space-y-4 rounded-[var(--radius)] border border-line bg-surface p-6">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold text-ink">Scholars &amp; Attribution</h2>
        <p className="text-xs text-ink-muted">
          Add one or more scholars with their role (e.g. Class by, Explanation by, Author).
        </p>
      </div>

      {assigned.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {assigned.map((item) => (
            <span
              key={`${item.scholar_id}-${item.role}`}
              className="inline-flex items-center gap-2 rounded-full border border-line bg-bg px-3 py-1 text-xs text-ink"
            >
              <span className="text-gold">{SCHOLAR_ROLE_LABELS[item.role]}:</span>
              <span dir="auto">{item.name_en}</span>
              <button
                type="button"
                onClick={() => handleRemove(item.scholar_id, item.role)}
                className="text-ink-muted hover:text-red-500"
                aria-label={`Remove ${item.name_en}`}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <select
          value={scholarId}
          onChange={(e) => setScholarId(e.target.value)}
          className="min-w-44 flex-1 rounded-lg border border-line bg-bg px-3 py-1.5 text-sm text-ink"
        >
          <option value="">— Select scholar —</option>
          {scholars.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name_en}
            </option>
          ))}
        </select>

        <select
          value={role}
          onChange={(e) => setRole(e.target.value as ScholarRole)}
          className="rounded-lg border border-line bg-bg px-3 py-1.5 text-sm text-ink"
        >
          {(Object.keys(SCHOLAR_ROLE_LABELS) as ScholarRole[]).map((r) => (
            <option key={r} value={r}>
              {SCHOLAR_ROLE_LABELS[r]}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={handleAssign}
          disabled={saving || !scholarId}
          className="rounded-lg bg-green px-3.5 py-1.5 text-sm font-medium text-surface disabled:opacity-50"
        >
          + Add Attribution
        </button>
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          dir="auto"
          value={newScholarName}
          onChange={(e) => setNewScholarName(e.target.value)}
          placeholder="Quick-add new scholar name"
          className="flex-1 rounded-lg border border-line bg-bg px-3 py-1.5 text-xs text-ink"
        />
        <button
          type="button"
          onClick={quickAddScholar}
          className="rounded-lg border border-line px-3 py-1.5 text-xs text-ink hover:border-gold"
        >
          Create Scholar
        </button>
      </div>

      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
    </section>
  );
}
