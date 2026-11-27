import { requireUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { ReportForm } from '@/components/CommunityForms';
import type { Course } from '@/lib/types/database';

export default async function ReportPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ course?: string; item?: string }>;
}) {
  const { locale } = await params;
  const { course: courseSlug, item } = await searchParams;
  const currentUser = await requireUser(locale);
  const supabase = await createClient();

  const [{ data: coursesData }, { data: selectedData }] = await Promise.all([
    supabase
      .from('courses')
      .select('id, title')
      .eq('status', 'published')
      .order('title'),
    courseSlug
      ? supabase.from('courses').select('id').eq('slug', courseSlug).eq('status', 'published').maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const courses = ((coursesData as { id: string; title: string }[] | null) ?? []).filter(Boolean);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-2">
        <p className="meta-label text-gold">Community</p>
        <h1 className="font-en-display text-3xl font-semibold text-ink sm:text-4xl">
          Report an issue
        </h1>
        <p className="text-sm text-ink-muted">
          Tell curators about a dead video, mixed-up lesson order, or wrong attribution. Reports are
          private and reviewed by the curation team.
        </p>
      </div>
      <ReportForm
        userId={currentUser.userId}
        courses={courses}
        initialCourseId={(selectedData as Pick<Course, 'id'> | null)?.id ?? ''}
        initialItemId={item ?? ''}
      />
    </div>
  );
}
