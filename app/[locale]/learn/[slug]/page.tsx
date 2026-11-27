import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { LearnWorkspace } from '@/components/LearnWorkspace';
import type { Course, CourseItem, Enrollment } from '@/lib/types/database';

export default async function LearnCoursePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ item?: string }>;
}) {
  const { locale, slug } = await params;
  const { item: requestedItemId } = await searchParams;

  const currentUser = await requireUser(locale);
  const supabase = await createClient();

  const { data: courseData } = await supabase
    .from('courses')
    .select('*')
    .eq('slug', slug)
    .single();

  const course = courseData as Course | null;
  if (!course) notFound();

  const [itemsRes, enrollmentRes] = await Promise.all([
    supabase.from('course_items').select('*').eq('course_id', course.id).order('position'),
    supabase
      .from('enrollments')
      .select('*')
      .eq('user_id', currentUser.userId)
      .eq('course_id', course.id)
      .maybeSingle(),
  ]);

  const items = (itemsRes.data as CourseItem[] | null) ?? [];
  let enrollment = enrollmentRes.data as Enrollment | null;

  if (!enrollment && items.length > 0) {
    const { data: created } = await supabase
      .from('enrollments')
      .insert({
        user_id: currentUser.userId,
        course_id: course.id,
        last_item_id: items[0].id,
        last_position_sec: 0,
      })
      .select('*')
      .single();
    enrollment = created as Enrollment | null;
  }

  const initialItemId =
    (requestedItemId && items.some((i) => i.id === requestedItemId) ? requestedItemId : null) ??
    (enrollment?.last_item_id && items.some((i) => i.id === enrollment.last_item_id)
      ? enrollment.last_item_id
      : null) ??
    items[0]?.id ??
    '';

  const initialPositionSec =
    !requestedItemId && enrollment?.last_item_id === initialItemId
      ? enrollment.last_position_sec
      : 0;

  return (
    <LearnWorkspace
      course={course}
      items={items}
      initialItemId={initialItemId}
      initialPositionSec={initialPositionSec}
      initialCompletedIds={enrollment?.completed_item_ids ?? []}
      userId={currentUser.userId}
    />
  );
}
