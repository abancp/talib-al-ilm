'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { secondaryButton } from '@/lib/ui';

interface CourseTargetDateProps {
  courseId: string;
  initialDate: string | null;
}

export function CourseTargetDate({ courseId, initialDate }: CourseTargetDateProps) {
  const router = useRouter();
  const [value, setValue] = useState(initialDate?.slice(0, 10) ?? '');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  async function save() {
    setSaving(true);
    setMessage('');
    const supabase = createClient();
    const { error } = await supabase.rpc('set_course_target_date', {
      p_course: courseId,
      p_date: value || null,
    });
    setSaving(false);
    setMessage(error ? error.message : 'Target date saved.');
    if (!error) router.refresh();
  }

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
      <label htmlFor={`target-${courseId}`}>Finish by</label>
      <input
        id={`target-${courseId}`}
        type="date"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        className="rounded-lg border border-line bg-bg px-2 py-1 text-ink"
      />
      <button
        type="button"
        onClick={() => void save()}
        disabled={saving}
        className={`${secondaryButton} px-3 py-1 text-xs text-green`}
      >
        {saving ? 'Saving…' : 'Save'}
      </button>
      {message && <span aria-live="polite">{message}</span>}
    </div>
  );
}
