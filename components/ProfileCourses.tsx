import { Link } from '@/lib/i18n/routing';
import { ProgressBar } from '@/components/ProgressBar';
import { ArrowIcon, TrophyIcon } from '@/components/Icons';
import { EmptyState } from '@/components/EmptyState';
import { cardGlow, cardSurface, primaryButton, secondaryButton } from '@/lib/ui';
import { paceMessage } from '@/lib/activity';
import type { LearningCourse } from '@/lib/learning';
import { LANGUAGE_LABELS, LEVEL_LABELS, formatDuration } from '@/lib/types/database';

interface ProfileCoursesProps {
  entries: LearningCourse[];
  today: string;
}

const dateFormatter = new Intl.DateTimeFormat('en', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

function formatDate(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? null : dateFormatter.format(date);
}

function titleClass(language: string) {
  return language === 'ar'
    ? 'font-ar-display'
    : language === 'ml'
      ? 'font-ml-display'
      : 'font-en-display';
}

function lessonHref(entry: LearningCourse) {
  const itemId = entry.enrollment.last_item_id;
  return itemId ? `/learn/${entry.course.slug}?item=${itemId}` : `/learn/${entry.course.slug}`;
}

export function InProgressCourses({ entries, today }: ProfileCoursesProps) {
  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="meta-label text-gold">Keep moving</p>
          <h2 className="font-en-display text-2xl font-semibold text-ink">In Progress</h2>
        </div>
        <span className="rounded-full border border-line bg-surface px-3 py-1 text-xs text-ink-muted">
          {entries.length} active
        </span>
      </header>

      {entries.length === 0 ? (
        <EmptyState
          title="No courses in progress."
          description="Start a course to see it here."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {entries.map((entry, index) => {
            const remaining = Math.max(0, entry.course.item_count - entry.completedCount);
            const targetDate = formatDate(entry.enrollment.target_date);
            return (
              <article
                key={entry.course.id}
                className={`${cardSurface} ${cardGlow} space-y-5 p-5 sm:p-6 ${
                  index === 0 && entries.length > 2 ? 'lg:col-span-2' : ''
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <p className="meta-label text-gold">
                      {entry.subjectName ?? 'Course'} · {LEVEL_LABELS[entry.course.level]}
                    </p>
                    <h3
                      dir="auto"
                      lang={entry.course.language}
                      className={`${titleClass(entry.course.language)} text-xl font-semibold text-ink`}
                    >
                      {entry.course.title}
                    </h3>
                    {entry.lastItemTitle && (
                      <p className="text-xs text-ink-muted">
                        Next: <span className="text-ink">{entry.lastItemTitle}</span>
                      </p>
                    )}
                  </div>
                  <Link href={lessonHref(entry)} className={primaryButton}>
                    Continue
                    <ArrowIcon className="h-4 w-4" />
                  </Link>
                </div>

                <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                  <div className="space-y-2 rounded-2xl border border-line/70 bg-bg/50 p-3">
                    <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
                      <span>Course progress</span>
                      <span className="font-semibold text-green">{entry.progressPct}%</span>
                    </div>
                    <ProgressBar
                      value={entry.progressPct}
                      label={`${entry.course.title} progress`}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                      <span>
                        {entry.completedCount} of {entry.course.item_count} lessons
                      </span>
                      <span>{formatDuration(entry.course.total_duration_sec)}</span>
                    </div>
                  </div>

                  <div className="space-y-1 rounded-2xl border border-line/70 bg-bg/50 p-3 text-xs">
                    <p className="meta-label text-gold">Target</p>
                    <p className="text-ink">{targetDate ?? 'No target date'}</p>
                    <p className="text-ink-muted">
                      {paceMessage(remaining, entry.enrollment.target_date, today)}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function CompletedCourses({ entries }: { entries: LearningCourse[] }) {
  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="meta-label text-gold">Milestones</p>
          <h2 className="font-en-display text-2xl font-semibold text-ink">Completed</h2>
        </div>
        <span className="rounded-full border border-line bg-surface px-3 py-1 text-xs text-ink-muted">
          {entries.length} finished
        </span>
      </header>

      {entries.length === 0 ? (
        <EmptyState
          title="No completed courses yet."
          description="Finish a course to see it here."
        />
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {entries.map((entry) => {
            const completedDate = formatDate(entry.enrollment.completed_at);
            return (
              <article
                key={entry.course.id}
                className={`${cardSurface} flex flex-wrap items-center gap-4 p-5`}
              >
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-green/15 text-green">
                  <TrophyIcon className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="meta-label text-gold">
                    {LANGUAGE_LABELS[entry.course.language]} · {LEVEL_LABELS[entry.course.level]}
                  </p>
                  <h3
                    dir="auto"
                    lang={entry.course.language}
                    className={`${titleClass(entry.course.language)} text-lg font-semibold text-ink`}
                  >
                    {entry.course.title}
                  </h3>
                  <p className="text-xs text-ink-muted">
                    {completedDate ? `Completed ${completedDate}` : 'Completed'} ·{' '}
                    {entry.course.item_count} lessons
                  </p>
                </div>
                <Link href={`/learn/${entry.course.slug}`} className={secondaryButton}>
                  Review
                  <ArrowIcon className="h-4 w-4" />
                </Link>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
