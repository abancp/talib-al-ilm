/* eslint-disable @next/next/no-img-element */

'use client';

import { useState } from 'react';
import { Link } from '@/lib/i18n/routing';
import { ArrowIcon, BookIcon } from '@/components/Icons';
import { CourseTargetDate } from '@/components/CourseTargetDate';
import { EmptyState } from '@/components/EmptyState';
import { ProgressBar } from '@/components/ProgressBar';
import { cardGlow, cardSurface, secondaryButton } from '@/lib/ui';
import { paceMessage } from '@/lib/activity';
import type { LearningCourse } from '@/lib/learning';
import { LEVEL_LABELS, formatDuration } from '@/lib/types/database';

interface ProfileCourseSwitcherProps {
  active: LearningCourse[];
  completed: LearningCourse[];
  today: string;
}

type Tab = 'active' | 'completed';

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

function CourseRow({
  entry,
  today,
  completed,
}: {
  entry: LearningCourse;
  today: string;
  completed: boolean;
}) {
  const remaining = Math.max(0, entry.course.item_count - entry.completedCount);

  return (
    <article className={`${cardSurface} ${cardGlow} overflow-hidden`}>
      <div className="flex flex-col">
        <div className="relative aspect-video w-full shrink-0 overflow-hidden bg-bg">
          {entry.course.cover_url ? (
            <img
              src={entry.course.cover_url}
              alt=""
              loading="lazy"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-gold/60">
              <BookIcon className="h-8 w-8" />
            </div>
          )}
          <span className="absolute start-2 top-2 rounded-full bg-bg/85 px-2 py-0.5 text-[10px] font-medium text-ink backdrop-blur-sm">
            {completed ? 'Done' : `${entry.progressPct}%`}
          </span>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-2 p-3 sm:p-4">
          <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 space-y-0.5">
              <p className="meta-label text-gold">
                {entry.subjectName ?? 'Course'} · {LEVEL_LABELS[entry.course.level]}
              </p>
              <h3
                dir="auto"
                lang={entry.course.language}
                className={`${titleClass(entry.course.language)} truncate text-base font-semibold text-ink`}
              >
                {entry.course.title}
              </h3>
            </div>
            {completed ? (
              <span className="rounded-full bg-green/15 px-2.5 py-1 text-xs font-medium text-green">
                Completed
              </span>
            ) : (
              <Link
                href={lessonHref(entry)}
                className={`${secondaryButton} px-3 py-1 text-xs text-green`}
              >
                Continue
                <ArrowIcon className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
              <span>Course progress</span>
              <span className="font-semibold text-green">{entry.progressPct}%</span>
            </div>
            <ProgressBar value={entry.progressPct} label={`${entry.course.title} progress`} />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
            <span>
              {entry.completedCount} of {entry.course.item_count} lessons
            </span>
            <span>{formatDuration(entry.course.total_duration_sec)}</span>
          </div>

          {completed ? (
            <p className="text-xs text-ink-muted">
              {entry.enrollment.completed_at
                ? `Finished ${entry.enrollment.completed_at.slice(0, 10)}`
                : 'Finished'}
            </p>
          ) : (
            <div className="space-y-1 border-t border-line pt-2">
              <p className="text-xs text-ink-muted">
                {paceMessage(remaining, entry.enrollment.target_date, today)}
              </p>
              <CourseTargetDate
                courseId={entry.course.id}
                initialDate={entry.enrollment.target_date}
              />
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

export function ProfileCourseSwitcher({
  active,
  completed,
  today,
}: ProfileCourseSwitcherProps) {
  const [tab, setTab] = useState<Tab>('active');
  const entries = tab === 'active' ? active : completed;

  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <p className="meta-label text-gold">Your courses</p>
          <h2 className="font-en-display text-2xl font-semibold text-ink">Course progress</h2>
        </div>

        <div
          role="tablist"
          aria-label="Course progress status"
          className="inline-flex rounded-full border border-line bg-surface p-1"
        >
          {(
            [
              { key: 'active' as Tab, label: 'In Progress', count: active.length },
              { key: 'completed' as Tab, label: 'Completed', count: completed.length },
            ]
          ).map((item) => {
            const selected = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                id={`profile-tab-${item.key}`}
                aria-controls={`profile-panel-${item.key}`}
                aria-selected={selected}
                onClick={() => setTab(item.key)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-gold ${
                  selected ? 'bg-green text-surface' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {item.label}
                <span className="ms-1.5 opacity-80">{item.count}</span>
              </button>
            );
          })}
        </div>
      </header>

      <div
        role="tabpanel"
        id={`profile-panel-${tab}`}
        aria-labelledby={`profile-tab-${tab}`}
        className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      >
        {entries.length === 0 ? (
          <div className="sm:col-span-2 lg:col-span-3 xl:col-span-4">
            <EmptyState
              title={tab === 'active' ? 'No courses in progress.' : 'No completed courses yet.'}
              description={
                tab === 'active'
                  ? 'Start a course to see it here.'
                  : 'Finish a course to see it here.'
              }
            />
          </div>
        ) : (
          entries.map((entry) => (
            <CourseRow
              key={`${tab}-${entry.course.id}`}
              entry={entry}
              today={today}
              completed={tab === 'completed'}
            />
          ))
        )}
      </div>
    </section>
  );
}
