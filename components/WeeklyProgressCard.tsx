'use client';

import { useState } from 'react';
import { useRouter } from '@/lib/i18n/routing';
import { createClient } from '@/lib/supabase/client';
import { ProgressRing } from '@/components/ProgressRing';
import { cardGlow, cardSurface, primaryButton, secondaryButton } from '@/lib/ui';
import type { WeeklyGoalType } from '@/lib/types/database';

interface WeeklyProgressCardProps {
  userId: string;
  current: number;
  target: number | null;
  type: WeeklyGoalType | null;
  pct: number;
  totalSeconds: number;
  totalLessons: number;
  streakCurrent: number;
}

const PRESETS: Array<{ label: string; type: WeeklyGoalType; target: number }> = [
  { label: '3 lessons', type: 'lessons', target: 3 },
  { label: '5 lessons', type: 'lessons', target: 5 },
  { label: '60 min', type: 'minutes', target: 60 },
  { label: '4 days', type: 'days', target: 4 },
];

export function WeeklyProgressCard({
  userId,
  current,
  target,
  type,
  pct,
  totalSeconds,
  totalLessons,
  streakCurrent,
}: WeeklyProgressCardProps) {
  const router = useRouter();
  const hasGoal = Boolean(target && type);
  const [editing, setEditing] = useState(false);
  const [goalType, setGoalType] = useState<WeeklyGoalType>(type ?? 'lessons');
  const [goalTarget, setGoalTarget] = useState(String(target ?? 3));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function saveGoal(nextType: WeeklyGoalType | null, nextTarget: number | null) {
    setSaving(true);
    setError(null);
    const supabase = createClient();
    const { error: updateError } = await supabase
      .from('profiles')
      .update({
        weekly_goal_type: nextType,
        weekly_goal_target: nextTarget,
      })
      .eq('id', userId);

    setSaving(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    setEditing(false);
    router.refresh();
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = Math.max(1, Math.min(100, Math.round(Number(goalTarget) || 3)));
    void saveGoal(goalType, parsed);
  }

  return (
    <div className={`${cardSurface} ${cardGlow} flex flex-col justify-between gap-4 p-5`}>
      <div className="flex flex-wrap items-center gap-4">
        <ProgressRing value={hasGoal ? pct : 0} label="Weekly goal progress" size={84} />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="meta-label text-gold">This week</p>
            {!editing && (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className={
                  hasGoal
                    ? 'text-xs font-medium text-ink-muted hover:text-ink'
                    : `${secondaryButton} px-3 py-1 text-xs`
                }
              >
                {hasGoal ? 'Edit goal' : 'Set weekly goal'}
              </button>
            )}
          </div>

          <p className="text-sm font-medium text-ink">
            {hasGoal ? `${current} of ${target} ${type}` : 'No weekly goal set'}
          </p>
          <p className="text-xs text-ink-muted">
            {(totalSeconds / 3600).toFixed(1)} hours · {totalLessons} lessons · {streakCurrent}-day
            streak
          </p>
        </div>
      </div>

      {editing && (
        <form onSubmit={handleSubmit} className="space-y-3 border-t border-line pt-3">
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                disabled={saving}
                onClick={() => {
                  setGoalType(preset.type);
                  setGoalTarget(String(preset.target));
                  void saveGoal(preset.type, preset.target);
                }}
                className="rounded-full border border-line bg-bg px-2.5 py-1 text-xs text-ink-muted transition-colors hover:border-gold hover:text-ink"
              >
                {preset.label}/wk
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1 text-[11px] text-ink-muted">
              Goal type
              <select
                value={goalType}
                onChange={(event) => setGoalType(event.target.value as WeeklyGoalType)}
                className="w-full rounded-lg border border-line bg-bg px-2.5 py-1.5 text-xs text-ink"
              >
                <option value="lessons">Lessons / week</option>
                <option value="minutes">Minutes / week</option>
                <option value="days">Active days / week</option>
              </select>
            </label>
            <label className="space-y-1 text-[11px] text-ink-muted">
              Target (1–100)
              <input
                type="number"
                min={1}
                max={100}
                value={goalTarget}
                onChange={(event) => setGoalTarget(event.target.value)}
                className="w-full rounded-lg border border-line bg-bg px-2.5 py-1.5 text-xs text-ink"
              />
            </label>
          </div>

          {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}

          <div className="flex flex-wrap items-center gap-2">
            <button type="submit" disabled={saving} className={`${primaryButton} px-3.5 py-1.5 text-xs`}>
              {saving ? 'Saving…' : 'Save goal'}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => {
                setEditing(false);
                setError(null);
              }}
              className={`${secondaryButton} px-3 py-1.5 text-xs`}
            >
              Cancel
            </button>
            {hasGoal && (
              <button
                type="button"
                disabled={saving}
                onClick={() => void saveGoal(null, null)}
                className="ms-auto text-xs text-ink-muted hover:text-ink"
              >
                Clear goal
              </button>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
