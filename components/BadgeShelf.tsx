import {
  BADGES,
  BADGE_ORDER,
  type BadgeCategory,
  type BadgeKey,
} from '@/lib/badges';
import {
  BookIcon,
  CheckIcon,
  ClockIcon,
  FlameIcon,
  LockIcon,
  NoteIcon,
  SparkIcon,
  TrophyIcon,
  UserIcon,
} from '@/components/Icons';
import { cardGlow, cardSurface } from '@/lib/ui';
import { EmptyState } from '@/components/EmptyState';
import type { UserBadge } from '@/lib/types/database';

interface BadgeShelfProps {
  badges: UserBadge[];
  showLocked?: boolean;
}

const dateFormatter = new Intl.DateTimeFormat('en', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

function CategoryIcon({ category }: { category: BadgeCategory }) {
  const className = 'h-5 w-5';
  switch (category) {
    case 'lesson':
      return <BookIcon className={className} />;
    case 'note':
      return <NoteIcon className={className} />;
    case 'streak':
      return <FlameIcon className={className} />;
    case 'time':
      return <ClockIcon className={className} />;
    case 'course':
      return <TrophyIcon className={className} />;
    case 'track':
      return <SparkIcon className={className} />;
    case 'return':
      return <UserIcon className={className} />;
  }
}

export function BadgeShelf({ badges, showLocked = true }: BadgeShelfProps) {
  const earnedRows = badges
    .filter((badge) => badge.badge_key in BADGES)
    .sort((a, b) => a.earned_at.localeCompare(b.earned_at));
  const earned = new Set(earnedRows.map((badge) => badge.badge_key as BadgeKey));
  const upcoming = BADGE_ORDER.filter((key) => !earned.has(key)).slice(0, 3);

  return (
    <div className="space-y-6">
      {earnedRows.length === 0 ? (
        <EmptyState
          title="No badges yet."
          description="Your first lesson, note, or completed course will earn a badge here."
        />
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-medium text-ink">Earned</h3>
            <span className="text-xs text-ink-muted">
              {earnedRows.length} of {BADGE_ORDER.length}
            </span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {earnedRows.map((row, index) => {
              const badge = BADGES[row.badge_key as BadgeKey];
              return (
                <article
                  key={row.badge_key}
                  className={`${cardSurface} ${cardGlow} relative overflow-hidden p-5 transition-[transform,box-shadow] duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] hover:-translate-y-0.5 hover:shadow-[0_18px_44px_rgba(27,42,34,0.10)] ${
                    index === 0 && earnedRows.length > 2 ? 'sm:col-span-2' : ''
                  }`}
                >
                  <span className="absolute end-4 top-4 grid h-6 w-6 place-items-center rounded-full bg-green/15 text-green">
                    <CheckIcon className="h-3.5 w-3.5" />
                  </span>
                  <span className="grid h-11 w-11 place-items-center rounded-2xl border border-gold/30 bg-gold/15 text-gold">
                    <CategoryIcon category={badge.category} />
                  </span>
                  <p className="mt-4 font-en-display text-lg font-semibold text-ink">{badge.label}</p>
                  <p className="mt-1 text-sm text-ink-muted">{badge.description}</p>
                  <p className="mt-4 text-xs text-ink-muted">
                    Earned {dateFormatter.format(new Date(row.earned_at))}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {showLocked && upcoming.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-ink-muted">
            <SparkIcon className="h-4 w-4 text-gold" />
            <h3 className="text-sm font-medium">Next milestones</h3>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {upcoming.map((key) => {
              const badge = BADGES[key];
              return (
                <article
                  key={key}
                  className="rounded-[var(--radius)] border border-dashed border-line bg-bg/40 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="grid h-9 w-9 place-items-center rounded-xl bg-surface text-ink-muted">
                      <CategoryIcon category={badge.category} />
                    </span>
                    <LockIcon className="h-4 w-4 text-ink-muted" />
                  </div>
                  <p className="mt-3 text-sm font-medium text-ink">{badge.label}</p>
                  <p className="mt-1 text-xs text-ink-muted">{badge.hint}</p>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
