import { Link } from '@/lib/i18n/routing';
import { ProgressBar } from '@/components/ProgressBar';
import { ArrowIcon } from '@/components/Icons';
import { cardGlow, cardSurface, primaryButton } from '@/lib/ui';
import { formatDuration } from '@/lib/types/database';
import type { LearningCourse } from '@/lib/learning';
import { paceMessage } from '@/lib/activity';

interface ContinueLearningCardProps {
  entry: LearningCourse;
  today: string;
  nextItemId?: string | null;
  nextItemTitle?: string | null;
}

export function ContinueLearningCard({
  entry,
  today,
  nextItemId,
  nextItemTitle,
}: ContinueLearningCardProps) {
  const remaining = Math.max(0, entry.course.item_count - entry.completedCount);
  const targetItemId = nextItemId ?? entry.enrollment.last_item_id;
  const href = targetItemId
    ? `/learn/${entry.course.slug}?item=${targetItemId}`
    : `/learn/${entry.course.slug}`;

  return (
    <article className={`${cardSurface} ${cardGlow} p-5 sm:p-6`}>
      <div className="flex flex-wrap items-center gap-5">
        <div className="min-w-[200px] flex-1 space-y-2 rounded-2xl border border-line/70 bg-bg/50 p-4">
          <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
            <span>Course progress</span>
            <span className="font-semibold text-green">{entry.progressPct}%</span>
          </div>
          <ProgressBar value={entry.progressPct} label={`${entry.course.title} progress`} />
          <p className="text-xs text-ink-muted">
            {entry.completedCount} of {entry.course.item_count} lessons
          </p>
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <p className="meta-label text-gold">Continue learning</p>
          <h2
            dir="auto"
            lang={entry.course.language}
            className="font-en-display text-xl font-semibold text-ink"
          >
            {entry.course.title}
          </h2>
          {(nextItemTitle ?? entry.lastItemTitle) && (
            <p className="text-sm text-ink-muted">
              Next: <span className="text-ink">{nextItemTitle ?? entry.lastItemTitle}</span>
            </p>
          )}
          <p className="text-xs text-ink-muted">
            {formatDuration(entry.course.total_duration_sec)} total · {remaining} lesson
            {remaining === 1 ? '' : 's'} left
          </p>
          <p className="text-xs text-ink-muted">
            {paceMessage(remaining, entry.enrollment.target_date, today)}
          </p>
        </div>

        <Link href={href} className={`${primaryButton} w-full shrink-0 sm:w-auto`}>
          Resume
          <ArrowIcon className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}
