'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

interface CourseTargetDateProps {
  courseId: string;
  initialDate: string | null;
  pace?: string;
}

const fieldClass =
  'h-8 rounded-lg border border-line bg-bg px-2 text-xs text-ink focus:border-gold focus:outline-none';

function PaceText({ text }: { text: string }) {
  const match = text.match(
    /About 1 lesson \/ day|About 1 lesson \/ \d+ days|A lesson today|Course complete/,
  );
  if (!match) return <>{text}</>;

  const start = text.indexOf(match[0]);
  return (
    <>
      {text.slice(0, start)}
      <span className="underline-offset-2 group-hover:text-green group-hover:underline">
        {match[0]}
      </span>
      {text.slice(start + match[0].length)}
    </>
  );
}

export function CourseTargetDate({ courseId, initialDate, pace }: CourseTargetDateProps) {
  const router = useRouter();
  const [value, setValue] = useState(initialDate?.slice(0, 10) ?? '');
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const collapsed = Boolean(initialDate) && Boolean(pace) && !editing;

  async function save() {
    setSaving(true);
    setMessage('');
    const supabase = createClient();
    const { error } = await supabase.rpc('set_course_target_date', {
      p_course: courseId,
      p_date: value || null,
    });
    setSaving(false);
    setMessage(error ? error.message : 'Saved.');
    if (!error) {
      if (value) setEditing(false);
      router.refresh();
    }
  }

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        aria-label="Change target date"
        className="group block w-full truncate text-start text-xs text-ink-muted"
      >
        <PaceText text={pace!} />
      </button>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
      <label htmlFor={`target-${courseId}`}>By</label>
      <input
        id={`target-${courseId}`}
        type="date"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        className={`${fieldClass} w-32`}
      />
      <button
        type="button"
        onClick={() => void save()}
        disabled={saving}
        className="inline-flex h-8 items-center justify-center rounded-lg border border-line bg-surface px-2.5 text-xs text-green transition-colors hover:border-gold focus-visible:outline-2 focus-visible:outline-gold disabled:opacity-60"
      >
        {saving ? 'Saving…' : 'Save'}
      </button>
      {message && <span aria-live="polite">{message}</span>}
    </div>
  );
}
