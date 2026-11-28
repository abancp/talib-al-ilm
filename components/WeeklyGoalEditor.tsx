'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from '@/lib/i18n/routing';
import { ProgressRing } from '@/components/ProgressRing';
import { primaryButton, cardGlow, cardSurface } from '@/lib/ui';
import type { WeeklyGoalType } from '@/lib/types/database';

interface WeeklyGoalEditorProps {
  profileId: string;
  goalType: WeeklyGoalType | null;
  goalTarget: number | null;
  current: number;
  pct: number;
}

const fieldClass =
  'rounded-xl border border-line bg-bg px-3 py-2 text-sm text-ink focus:border-gold focus:outline-none';

export function WeeklyGoalEditor({
  profileId,
  goalType,
  goalTarget,
  current,
  pct,
}: WeeklyGoalEditorProps) {
  const router = useRouter();
  const [type, setType] = useState<WeeklyGoalType | ''>(goalType ?? '');
  const [target, setTarget] = useState(goalTarget ? String(goalTarget) : '');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setMessage('');

    const numericTarget = Number(target);
    if (type && (!Number.isFinite(numericTarget) || numericTarget < 1 || numericTarget > 100)) {
      setMessage('Choose a target between 1 and 100.');
      return;
    }

    setSaving(true);
    const supabase = createClient();
    const { error } = await supabase
      .from('profiles')
      .update({
        weekly_goal_type: type || null,
        weekly_goal_target: type ? Math.round(numericTarget) : null,
      })
      .eq('id', profileId);
    setSaving(false);
    setMessage(error ? error.message : 'Weekly target saved.');
    if (!error) router.refresh();
  }

  return (
    <form onSubmit={save} className={`${cardSurface} ${cardGlow} p-5 sm:p-6`}>
      <div className="flex flex-wrap items-center gap-5">
        <div className="flex min-w-0 flex-1 items-center gap-4">
          <ProgressRing value={pct} label="Weekly goal progress" size={84} />
          <div className="min-w-0 space-y-1">
            <p className="meta-label text-gold">This week</p>
            <p className="text-sm text-ink">
              {goalTarget && goalType
                ? `${current} of ${goalTarget} ${goalType}`
                : 'No weekly target yet'}
            </p>
            <p className="text-xs text-ink-muted">
              {goalTarget && goalType ? `${pct}% of your target` : 'Set a target to see your progress.'}
            </p>
          </div>
        </div>

        <div className="flex w-full flex-wrap items-end gap-2 sm:w-auto sm:ms-auto">
          <label className="space-y-1 text-xs text-ink-muted">
            <span>Goal type</span>
            <select
              value={type}
              onChange={(event) => setType(event.target.value as WeeklyGoalType | '')}
              className={fieldClass}
            >
              <option value="">No goal</option>
              <option value="lessons">Lessons</option>
              <option value="minutes">Minutes</option>
              <option value="days">Active days</option>
            </select>
          </label>
          <label className="space-y-1 text-xs text-ink-muted">
            <span>Target</span>
            <input
              type="number"
              min={1}
              max={100}
              value={target}
              onChange={(event) => setTarget(event.target.value)}
              disabled={!type}
              className={`${fieldClass} w-24 disabled:opacity-50`}
            />
          </label>
          <button type="submit" disabled={saving} className={primaryButton}>
            {saving ? 'Saving…' : 'Set target'}
          </button>
        </div>
      </div>

      {message && (
        <p aria-live="polite" className="mt-3 text-xs text-ink-muted">
          {message}
        </p>
      )}
    </form>
  );
}
