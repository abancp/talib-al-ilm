import { notFound } from 'next/navigation';
import { requireCurator } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { Link } from '@/lib/i18n/routing';
import { CourseEditForm } from '@/components/admin/CourseEditForm';
import {
  CourseScholarsEditor,
  type AssignedScholar,
} from '@/components/admin/CourseScholarsEditor';
import { CourseItemsEditor } from '@/components/admin/CourseItemsEditor';
import {
  type Book,
  type Course,
  type CourseItem,
  type CourseScholar,
  type Scholar,
  type Subject,
} from '@/lib/types/database';

export default async function EditCoursePage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  await requireCurator(locale);

  const supabase = await createClient();
  const [courseRes, itemsRes, subjectsRes, scholarsRes, booksRes, assignedRes] = await Promise.all([
    supabase.from('courses').select('*').eq('id', id).single(),
    supabase.from('course_items').select('*').eq('course_id', id).order('position'),
    supabase.from('subjects').select('*').order('position'),
    supabase.from('scholars').select('*').order('name_en'),
    supabase.from('books').select('*').order('title_en'),
    supabase.from('course_scholars').select('*').eq('course_id', id).order('position'),
  ]);

  const course = courseRes.data as Course | null;
  if (!course) notFound();

  const items = (itemsRes.data as CourseItem[] | null) ?? [];
  const allScholars = (scholarsRes.data as Scholar[] | null) ?? [];
  const scholarNameMap = new Map(allScholars.map((s) => [s.id, s.name_en]));
  const assignedScholars: AssignedScholar[] = (
    (assignedRes.data as CourseScholar[] | null) ?? []
  ).map((cs) => ({
    scholar_id: cs.scholar_id,
    role: cs.role,
    name_en: scholarNameMap.get(cs.scholar_id) ?? 'Scholar',
  }));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="meta-label text-gold">Edit Course</p>
          <h1 dir="auto" className="font-en-display mt-1 text-2xl font-semibold text-ink">
            {course.title}
          </h1>
        </div>
        <div className="flex items-center gap-4 text-sm">
          {course.status === 'published' && (
            <Link href={`/courses/${course.slug}`} className="text-green hover:underline">
              View public page →
            </Link>
          )}
          <Link href="/admin" className="text-ink-muted hover:text-ink">
            ← Back
          </Link>
        </div>
      </div>

      <CourseEditForm
        course={course}
        subjects={(subjectsRes.data as Subject[] | null) ?? []}
        scholars={allScholars}
        books={(booksRes.data as Book[] | null) ?? []}
      />

      <CourseScholarsEditor
        key={assignedScholars.map((a) => `${a.scholar_id}-${a.role}`).join('|')}
        courseId={course.id}
        scholars={allScholars}
        assigned={assignedScholars}
      />

      <CourseItemsEditor courseId={course.id} language={course.language} items={items} />
    </div>
  );
}
