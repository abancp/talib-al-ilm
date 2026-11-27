import { BADGES, BADGE_ORDER, type BadgeKey } from '@/lib/badges';
import type { UserBadge } from '@/lib/types/database';
import { EmptyState } from '@/components/EmptyState';

interface BadgeShelfProps {
  badges: UserBadge[];
}

export function BadgeShelf({ badges }: BadgeShelfProps) {
  const earned = new Set(badges.map((badge) => badge.badge_key as BadgeKey));

  if (earned.size === 0) {
    return (
      <EmptyState
        title="No badges yet."
        description="Your first lesson, note, or completed course will earn a badge here."
      />
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {BADGE_ORDER.filter((key) => earned.has(key)).map((key) => {
        const badge = BADGES[key];
        const row = badges.find((item) => item.badge_key === key);
        return (
          <article
            key={key}
            className="space-y-1 rounded-[var(--radius)] border border-line bg-surface p-4"
          >
            <p className="text-sm font-medium text-ink">{badge.label}</p>
            <p className="text-xs text-ink-muted">{badge.description}</p>
            {row && (
              <p className="text-[11px] text-ink-muted">
                Earned {new Date(row.earned_at).toLocaleDateString('en')}
              </p>
            )}
          </article>
        );
      })}
    </div>
  );
}
