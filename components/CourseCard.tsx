import { Link } from '@/lib/i18n/routing';
import { CourseThumbnail } from '@/components/CourseThumbnail';
import {
  formatDuration,
  LANGUAGE_LABELS,
  LEVEL_LABELS,
  SCHOLAR_ROLE_LABELS,
  type Course,
  type ScholarRole,
} from '@/lib/types/database';

export interface CourseScholarAttribution {
  name: string;
  role: ScholarRole;
}

export interface CourseCardData extends Course {
  subjectName?: string | null;
  scholarName?: string | null;
  scholars?: CourseScholarAttribution[];
  bookTitle?: string | null;
}

export function CourseCard({ course }: { course: CourseCardData }) {
  const titleFontClass =
    course.language === 'ar'
      ? 'font-ar-display'
      : course.language === 'ml'
        ? 'font-ml-display'
        : 'font-en-display';

  const attributions =
    course.scholars && course.scholars.length > 0
      ? course.scholars
      : course.scholarName
        ? [{ name: course.scholarName, role: 'class_by' as const }]
        : [];

  return (
    <Link
      href={`/courses/${course.slug}`}
      className="group flex flex-col justify-between rounded-[var(--radius)] border border-line bg-surface p-5 transition-colors hover:border-gold"
    >
      <CourseThumbnail src={course.cover_url} title={course.title} className="mb-4" />

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="meta-label text-gold">
            {course.subjectName ?? 'Course'} · {LEVEL_LABELS[course.level]}
          </span>
          <span className="rounded-full border border-line px-2 py-0.5 text-xs text-ink-muted">
            {LANGUAGE_LABELS[course.language]}
          </span>
        </div>

        <h2
          dir="auto"
          lang={course.language}
          className={`${titleFontClass} text-xl font-semibold text-ink group-hover:text-green`}
        >
          {course.title}
        </h2>

        {attributions.length > 0 && (
          <div className="space-y-1 text-sm text-ink-muted">
            {attributions.map((attr, idx) => (
              <p key={`${attr.role}-${idx}`} dir="auto">
                {SCHOLAR_ROLE_LABELS[attr.role]}:{' '}
                <span className="text-ink">{attr.name}</span>
              </p>
            ))}
          </div>
        )}

        {course.bookTitle && (
          <p dir="auto" className="text-xs text-ink-muted">
            Kitab: {course.bookTitle}
          </p>
        )}
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-line pt-3 text-xs text-ink-muted">
        <span>{course.item_count} lessons</span>
        <span>{formatDuration(course.total_duration_sec)}</span>
      </div>
    </Link>
  );
}
