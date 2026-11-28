'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { Profile, ProfileVisibility, WeeklyGoalType } from '@/lib/types/database';

interface SettingsFormProps {
  profile: Profile;
}

const COMMON_TIMEZONES = [
  'Asia/Kolkata',
  'Asia/Dubai',
  'Europe/London',
  'America/New_York',
  'UTC',
];

export function SettingsForm({ profile }: SettingsFormProps) {
  const router = useRouter();
  const [timezone, setTimezone] = useState(profile.timezone || 'Asia/Kolkata');
  const [weekStart, setWeekStart] = useState(profile.week_start ?? 0);
  const [goalType, setGoalType] = useState<WeeklyGoalType | ''>(profile.weekly_goal_type ?? '');
  const [goalTarget, setGoalTarget] = useState(String(profile.weekly_goal_target ?? ''));
  const [visibility, setVisibility] = useState<ProfileVisibility>(
    profile.profile_visibility || 'private',
  );
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setMessage('');
    const target = Number(goalTarget);
    const supabase = createClient();
    const { error } = await supabase
      .from('profiles')
      .update({
        timezone,
        week_start: weekStart,
        weekly_goal_type: goalType || null,
        weekly_goal_target: goalType && target > 0 ? Math.min(100, target) : null,
        profile_visibility: visibility,
      })
      .eq('id', profile.id);
    setSaving(false);
    setMessage(error ? error.message : 'Settings saved.');
    if (!error) router.refresh();
  }

  return (
    <form onSubmit={save} className="space-y-5 rounded-[var(--radius)] border border-line bg-surface p-5 sm:p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1 text-sm text-ink-muted">
          <span>Time zone</span>
          <select
            value={timezone}
            onChange={(event) => setTimezone(event.target.value)}
            className="w-full rounded-lg border border-line bg-bg px-3 py-2 text-ink"
          >
            {[...new Set([timezone, ...COMMON_TIMEZONES])].map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 text-sm text-ink-muted">
          <span>Week starts on</span>
          <select
            value={weekStart}
            onChange={(event) => setWeekStart(Number(event.target.value))}
            className="w-full rounded-lg border border-line bg-bg px-3 py-2 text-ink"
          >
            {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map(
              (label, value) => (
                <option key={label} value={value}>
                  {label}
                </option>
              ),
            )}
          </select>
        </label>

        <label className="space-y-1 text-sm text-ink-muted">
          <span>Weekly goal</span>
          <select
            value={goalType}
            onChange={(event) => setGoalType(event.target.value as WeeklyGoalType | '')}
            className="w-full rounded-lg border border-line bg-bg px-3 py-2 text-ink"
          >
            <option value="">No goal yet</option>
            <option value="lessons">Lessons</option>
            <option value="minutes">Minutes</option>
            <option value="days">Active days</option>
          </select>
        </label>

        <label className="space-y-1 text-sm text-ink-muted">
          <span>Goal target</span>
          <input
            type="number"
            min={1}
            max={100}
            value={goalTarget}
            onChange={(event) => setGoalTarget(event.target.value)}
            className="w-full rounded-lg border border-line bg-bg px-3 py-2 text-ink"
          />
        </label>
      </div>

      <fieldset className="space-y-2 text-sm">
        <legend className="text-ink-muted">Public showcase</legend>
        <label className="flex items-center gap-2 text-ink">
          <input
            type="radio"
            name="visibility"
            value="private"
            checked={visibility === 'private'}
            onChange={() => setVisibility('private')}
          />
          Private — only I can see my profile
        </label>
        <label className="flex items-center gap-2 text-ink">
          <input
            type="radio"
            name="visibility"
            value="badges_public"
            checked={visibility === 'badges_public'}
            onChange={() => setVisibility('badges_public')}
          />
          Share badges and completed courses only
        </label>
      </fieldset>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-green px-5 py-2.5 text-sm font-medium text-surface transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {saving ? 'Saving…' : 'Save settings'}
        </button>
        {message && <p aria-live="polite" className="text-xs text-ink-muted">{message}</p>}
      </div>
    </form>
  );
}
