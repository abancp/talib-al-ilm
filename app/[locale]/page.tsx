import { getLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/routing';
import { getCurrentUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { getContinueLearning, type LearningCourse } from '@/lib/learning';
import { CourseCard, type CourseCardData } from '@/components/CourseCard';
import { LearningCourseCard } from '@/components/LearningCourseCard';
import { ArrowIcon } from '@/components/Icons';
import { primaryButton, secondaryButton } from '@/lib/ui';
import type { Course } from '@/lib/types/database';

export default async function HomePage() {
  const locale = await getLocale();
  const tSite = await getTranslations('site');
  const tHome = await getTranslations('home');

  const displayFontClass =
    locale === 'ar'
      ? 'font-ar-display'
      : locale === 'ml'
        ? 'font-ml-display'
        : 'font-en-display';

  const currentUser = await getCurrentUser();
  let latestCourses: CourseCardData[] = [];
  let continueLearning: LearningCourse[] = [];
  try {
    const supabase = await createClient();
    const { data } = await supabase.rpc('search_courses', {
      p_limit: 3,
      p_offset: 0,
    });
    latestCourses = ((data as Course[] | null) ?? []).map((c) => ({ ...c }));

    if (currentUser) {
      continueLearning = await getContinueLearning(supabase, currentUser.userId, 3);
    }
  } catch {
    // Graceful fallback when Supabase env vars are not yet configured
  }

  return (
    <div className="space-y-12">
      <section className="space-y-5">
        <p className="meta-label text-gold">{tSite('metaLabel')}</p>
        <p lang="ar" dir="rtl" className="font-ar-display text-3xl text-gold sm:text-4xl">
          {tHome('arabicBanner')}
        </p>
        <h1 className={`${displayFontClass} max-w-3xl text-3xl font-semibold text-ink sm:text-4xl`}>
          {tHome('heading')}
        </h1>
        <p className="max-w-2xl text-base text-ink-muted">{tHome('description')}</p>
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Link href="/courses" className={primaryButton}>
            Browse Courses
            <ArrowIcon className="h-4 w-4" />
          </Link>
          <Link href="/books" className={secondaryButton}>
            Browse Kitabs
          </Link>
          <Link href="/tracks" className={secondaryButton}>
            Learning Tracks
          </Link>
        </div>
      </section>

      {continueLearning.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-en-display text-2xl font-semibold text-ink">Continue Learning</h2>
            <Link href="/me" className="text-sm text-green hover:underline">
              My Learning →
            </Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {continueLearning.map((entry) => (
              <LearningCourseCard key={entry.course.id} entry={entry} compact />
            ))}
          </div>
        </section>
      )}

      {latestCourses.length > 0 ? (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-en-display text-2xl font-semibold text-ink">Latest Courses</h2>
            <Link href="/courses" className="text-sm text-green hover:underline">
              View all →
            </Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {latestCourses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        </section>
      ) : (
        <section className="grid gap-6 sm:grid-cols-2">
          <article className="rounded-[var(--radius)] border border-line bg-surface p-6">
            <p className="meta-label text-gold">{tHome('sampleCardLabel')}</p>
            <h2 className={`${displayFontClass} mt-3 text-xl font-semibold text-ink`}>
              {tHome('sampleCardTitle')}
            </h2>
            <p className="mt-2 text-sm text-ink-muted">{tHome('sampleCardMeta')}</p>
          </article>

          <aside className="flex items-center rounded-[var(--radius)] border border-line bg-surface p-6">
            <p className="text-sm text-ink-muted">
              Sign in as a curator in <strong>/admin</strong> to import your first YouTube playlist.
            </p>
          </aside>
        </section>
      )}
    </div>
  );
}
