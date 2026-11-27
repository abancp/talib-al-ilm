import { Link } from '@/lib/i18n/routing';
import { ProgressBar } from '@/components/ProgressBar';
import type { LearningCourse } from '@/lib/learning';
import { LANGUAGE_LABELS, LEVEL_LABELS } from '@/lib/types/database';

interface LearningCourseCardProps {
  entry: LearningCourse;
  compact?: boolean;
}

export function LearningCourseCard({ entry, compact = false }: LearningCourseCardProps) {
  const { course, enrollment, subjectName, completedCount, progressPct, lastItemTitle } = entry;
  const completed = Boolean(enrollment.completed_at);
  const titleFontClass =
    course.language === 'ar'
      ? 'font-ar-display'
      : course.language === 'ml'
        ? 'font-ml-display'
        : 'font-en-display';

  return (
    <article className="flex flex-col gap-3 rounded-[var(--radius)] border border-line bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <span className="meta-label text-gold">
          {subjectName ?? 'Course'} · {LEVEL_LABELS[course.level]}
        </span>
        {completed ? (
          <span className="rounded-full bg-green/15 px-2 py-0.5 text-xs font-medium text-green">
            Completed
          </span>
        ) : (
          <span className="rounded-full border border-line px-2 py-0.5 text-xs text-ink-muted">
            {LANGUAGE_LABELS[course.language]}
          </span>
        )}
      </div>

      <h3
        dir="auto"
        lang={course.language}
        className={`${titleFontClass} ${compact ? 'text-lg' : 'text-xl'} font-semibold text-ink`}
      >
        {course.title}
      </h3>

      {!compact && lastItemTitle && !completed && (
        <p dir="auto" className="text-xs text-ink-muted">
          Last watched: <span className="text-ink">{lastItemTitle}</span>
        </p>
      )}

      <div className="space-y-1.5">
        <ProgressBar value={progressPct} label={`${course.title} progress`} />
        <div className="flex items-center justify-between text-xs text-ink-muted">
          <span>
            {completedCount} of {course.item_count} lessons
          </span>
          <span>{progressPct}%</span>
        </div>
      </div>

      <div className="mt-auto flex items-center justify-between border-t border-line pt-3">
        <span className="text-xs text-ink-muted">{LANGUAGE_LABELS[course.language]}</span>
        <Link
          href={`/learn/${course.slug}`}
          className="text-sm font-medium text-green hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
        >
          {completed ? 'Review' : 'Continue'} →
        </Link>
      </div>
    </article>
  );
}
