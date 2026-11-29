import { Link } from '@/lib/i18n/routing';
import { ProgressBar } from '@/components/ProgressBar';
import { DropCourseButton } from '@/components/DropCourseButton';
import { ArrowIcon } from '@/components/Icons';
import { cardGlow, cardSurface, secondaryButton } from '@/lib/ui';
import { paceMessage } from '@/lib/activity';
import type { LearningCourse } from '@/lib/learning';
import { LANGUAGE_LABELS, LEVEL_LABELS, formatDuration } from '@/lib/types/database';

interface LearningCourseCardProps {
  entry: LearningCourse;
  compact?: boolean;
  today?: string;
}

export function LearningCourseCard({ entry, compact = false, today }: LearningCourseCardProps) {
  const { course, enrollment, subjectName, completedCount, progressPct, lastItemTitle } = entry;
  const completed = Boolean(enrollment.completed_at);
  const titleFontClass =
    course.language === 'ar'
      ? 'font-ar-display'
      : course.language === 'ml'
        ? 'font-ml-display'
        : 'font-en-display';

  return (
    <article
      className={`${cardSurface} ${cardGlow} flex h-full flex-col gap-4 p-5 sm:p-6`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <span className="meta-label text-gold">
            {subjectName ?? 'Course'} · {LEVEL_LABELS[course.level]}
          </span>
          <h3
            dir="auto"
            lang={course.language}
            className={`${titleFontClass} ${compact ? 'text-lg' : 'text-xl'} font-semibold text-ink`}
          >
            {course.title}
          </h3>
        </div>
        {completed ? (
          <span className="shrink-0 rounded-full bg-green/15 px-2.5 py-1 text-xs font-medium text-green">
            Completed
          </span>
        ) : (
          <span className="shrink-0 rounded-full border border-line bg-bg/60 px-2.5 py-1 text-xs text-ink-muted">
            {LANGUAGE_LABELS[course.language]}
          </span>
        )}
      </div>

      {!compact && lastItemTitle && !completed && (
        <p dir="auto" className="text-xs text-ink-muted">
          Last watched: <span className="text-ink">{lastItemTitle}</span>
        </p>
      )}

      <div className="space-y-2 rounded-2xl border border-line/70 bg-bg/50 p-3">
        <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
          <span>Course progress</span>
          <span className="font-semibold text-green">{progressPct}%</span>
        </div>
        <ProgressBar value={progressPct} label={`${course.title} progress`} />
        <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
          <span>
            {completedCount} of {course.item_count} lessons · {formatDuration(course.total_duration_sec)}
          </span>
        </div>
        {!completed && (
          <p className="text-xs text-ink-muted">
            {paceMessage(
              Math.max(0, course.item_count - completedCount),
              enrollment.target_date,
              today ?? new Date().toISOString().slice(0, 10),
            )}
          </p>
        )}
      </div>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <span className="text-xs text-ink-muted">{LANGUAGE_LABELS[course.language]}</span>
        <div className="flex flex-wrap items-center gap-2">
          {!compact && !completed && progressPct <= 50 && (
            <DropCourseButton courseId={course.id} progressPct={progressPct} compact />
          )}
          <Link href={`/learn/${course.slug}`} className={`${secondaryButton} px-3 py-1.5 text-xs`}>
            {completed ? 'Review' : 'Continue'}
            <ArrowIcon className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
