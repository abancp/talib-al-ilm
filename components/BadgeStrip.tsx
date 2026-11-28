import { BADGES, type BadgeKey } from '@/lib/badges';
import { BadgeIcon } from '@/components/BadgeIcon';
import { SparkIcon } from '@/components/Icons';
import type { UserBadge } from '@/lib/types/database';

interface BadgeStripProps {
  badges: UserBadge[];
}

export function BadgeStrip({ badges }: BadgeStripProps) {
  const earned = badges
    .filter((badge) => badge.badge_key in BADGES)
    .sort((a, b) => b.earned_at.localeCompare(a.earned_at));

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-xs text-ink-muted">
        <SparkIcon className="h-3.5 w-3.5 text-gold" />
        <span>
          {earned.length === 0
            ? 'No badges yet'
            : `${earned.length} badge${earned.length === 1 ? '' : 's'} earned`}
        </span>
      </div>

      <div
        aria-label="Earned badges"
        className="themed-scrollbar flex gap-2 overflow-x-auto pb-2"
      >
        {earned.map((row) => {
          const badge = BADGES[row.badge_key as BadgeKey];
          return (
            <span
              key={row.badge_key}
              title={`${badge.label} — ${badge.description}`}
              className="flex shrink-0 items-center gap-2 rounded-full border border-line bg-surface px-3 py-2"
            >
              <span className="grid h-7 w-7 place-items-center rounded-full bg-gold/15 text-gold">
                <BadgeIcon category={badge.category} className="h-3.5 w-3.5" />
              </span>
              <span className="whitespace-nowrap text-xs font-medium text-ink">{badge.label}</span>
            </span>
          );
        })}

        {earned.length === 0 && (
          <span className="rounded-full border border-dashed border-line px-3 py-2 text-xs text-ink-muted">
            Your first lesson will unlock one
          </span>
        )}
      </div>
    </div>
  );
}
