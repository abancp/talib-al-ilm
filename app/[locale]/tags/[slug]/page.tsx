import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { enrichCourses } from '@/lib/catalog';
import { CourseCard } from '@/components/CourseCard';
import { EmptyState } from '@/components/EmptyState';
import { Link } from '@/lib/i18n/routing';
import type { Course, Tag } from '@/lib/types/database';

export default async function TagDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: tagData } = await supabase.from('tags').select('*').eq('slug', slug).single();
  const tag = tagData as Tag | null;
  if (!tag) notFound();

  const { data: linkData } = await supabase
    .from('course_tags')
    .select('course_id')
    .eq('tag_id', tag.id);

  const courseIds = [
    ...new Set(
      ((linkData as Pick<{ course_id: string }, 'course_id'>[] | null) ?? []).map(
        (link) => link.course_id,
      ),
    ),
  ];

  const { data: courseData } =
    courseIds.length > 0
      ? await supabase.from('courses').select('*').in('id', courseIds).eq('status', 'published')
      : { data: [] as Course[] };

  const courses = (courseData as Course[] | null) ?? [];
  const enriched = await enrichCourses(supabase, courses);

  return (
    <div className="space-y-10">
      <div className="space-y-4 rounded-[var(--radius)] border border-line bg-surface p-6 sm:p-8">
        <Link href="/tags" className="text-sm text-ink-muted hover:text-ink">
          ← All tags
        </Link>
        <div className="space-y-2">
          <p className="meta-label text-gold">Tag</p>
          <h1 dir="auto" className="font-en-display text-3xl font-semibold text-ink sm:text-4xl">
            {tag.label_en}
          </h1>
          {tag.label_ar && (
            <p dir="rtl" lang="ar" className="font-ar-display text-2xl text-ink-muted">
              {tag.label_ar}
            </p>
          )}
          {tag.label_ml && (
            <p dir="ltr" lang="ml" className="font-ml-display text-xl text-ink-muted">
              {tag.label_ml}
            </p>
          )}
        </div>
        {tag.description && (
          <p dir="auto" className="max-w-3xl whitespace-pre-line text-base text-ink-muted">
            {tag.description}
          </p>
        )}
        <p className="border-t border-line pt-4 text-sm text-ink-muted">
          {courses.length} published course{courses.length === 1 ? '' : 's'}
        </p>
      </div>

      {enriched.length === 0 ? (
        <EmptyState
          title="No published courses with this tag yet."
          description="Courses carrying this tag will appear here once they are published."
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {enriched.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      )}
    </div>
  );
}
