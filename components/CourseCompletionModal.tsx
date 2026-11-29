'use client';

import { useEffect } from 'react';
import { Link } from '@/lib/i18n/routing';
import { ConfettiBurst } from '@/components/ConfettiBurst';
import { ArrowIcon, CloseIcon, SparkIcon, TrophyIcon } from '@/components/Icons';
import { cardGlow, cardSurface, iconButton, primaryButton, secondaryButton } from '@/lib/ui';
import { formatDuration } from '@/lib/types/database';

export interface CompletionStats {
  courseTitle: string;
  courseLanguage: string;
  lessonsCount: number;
  courseDurationSec: number;
  courseNotesCount: number;
  totalCoursesCompleted: number;
  totalHoursWatched: string;
  totalNotesCount: number;
  isFirstCourse: boolean;
}

interface CourseCompletionModalProps {
  stats: CompletionStats;
  onClose: () => void;
}

export function CourseCompletionModal({ stats, onClose }: CourseCompletionModalProps) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const titleFontClass =
    stats.courseLanguage === 'ar'
      ? 'font-ar-display'
      : stats.courseLanguage === 'ml'
        ? 'font-ml-display'
        : 'font-en-display';

  return (
    <>
      <ConfettiBurst intensity={stats.isFirstCourse ? 'first' : 'small'} />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="course-complete-title"
        className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      >
        <div
          aria-hidden="true"
          onClick={onClose}
          className="fixed inset-0 bg-ink/50 backdrop-blur-xs"
        />

        <div
          className={`${cardSurface} ${cardGlow} relative z-10 w-full max-w-lg space-y-5 p-6 shadow-2xl sm:p-7`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span
                className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${
                  stats.isFirstCourse
                    ? 'bg-gold/20 text-gold ring-2 ring-gold/40'
                    : 'bg-green/15 text-green'
                }`}
              >
                {stats.isFirstCourse ? (
                  <TrophyIcon className="h-6 w-6" />
                ) : (
                  <SparkIcon className="h-5 w-5" />
                )}
              </span>
              <div>
                <p className="meta-label text-gold">
                  {stats.isFirstCourse ? 'First course milestone' : 'Course completed'}
                </p>
                <h2 id="course-complete-title" className="font-en-display text-2xl font-semibold text-ink">
                  {stats.isFirstCourse ? 'BarakAllahu feek!' : 'Well done!'}
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close celebration dialog"
              className={iconButton}
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>

          {stats.isFirstCourse ? (
            <div className="space-y-1.5 rounded-2xl border border-gold/40 bg-gold/10 p-4">
              <p className="text-sm font-semibold text-ink">
                You completed your very first course on Talab al-Ilm!
              </p>
              <p className="text-xs text-ink-muted">
                Finishing your first structured study path is a major step. May Allah accept your
                effort, grant you beneficial knowledge, and keep you steady.
              </p>
            </div>
          ) : (
            <p className="text-sm text-ink-muted">
              You finished all lessons in{' '}
              <span dir="auto" className={`${titleFontClass} font-medium text-ink`}>
                {stats.courseTitle}
              </span>
              . May the knowledge benefit you.
            </p>
          )}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-line bg-bg/60 p-3">
              <p className="text-[11px] text-ink-muted">This course</p>
              <p className="mt-0.5 font-en-display text-lg font-semibold text-ink">
                {stats.lessonsCount} lessons
              </p>
              <p className="text-[11px] text-ink-muted">
                {formatDuration(stats.courseDurationSec)}
              </p>
            </div>

            <div className="rounded-xl border border-line bg-bg/60 p-3">
              <p className="text-[11px] text-ink-muted">Courses finished</p>
              <p className="mt-0.5 font-en-display text-lg font-semibold text-green">
                {stats.totalCoursesCompleted}
              </p>
              <p className="text-[11px] text-ink-muted">
                {stats.totalHoursWatched}h watched total
              </p>
            </div>

            <div className="col-span-2 rounded-xl border border-line bg-bg/60 p-3 sm:col-span-1">
              <p className="text-[11px] text-ink-muted">Study notes</p>
              <p className="mt-0.5 font-en-display text-lg font-semibold text-ink">
                {stats.courseNotesCount}
              </p>
              <p className="text-[11px] text-ink-muted">
                {stats.totalNotesCount} total notes
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <Link href="/me" className={primaryButton}>
              View My Learning
              <ArrowIcon className="h-4 w-4" />
            </Link>
            <Link href="/courses" className={secondaryButton}>
              Browse Courses
            </Link>
            <button
              type="button"
              onClick={onClose}
              className="ms-auto text-xs text-ink-muted hover:text-ink"
            >
              Stay here
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
