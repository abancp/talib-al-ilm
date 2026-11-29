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

  const [itemsRes, enrollmentRes, progressRes, bookmarksRes] = await Promise.all([
    supabase.from('course_items').select('*').eq('course_id', course.id).order('position'),
    supabase
      .from('enrollments')
      .select('*')
      .eq('user_id', currentUser.userId)
      .eq('course_id', course.id)
      .maybeSingle(),
    supabase
      .from('item_progress')
      .select('item_id, last_position_sec, max_position_sec')
      .eq('user_id', currentUser.userId)
      .eq('course_id', course.id),
    supabase
      .from('bookmarks')
      .select('target_type, target_id')
      .eq('user_id', currentUser.userId)
      .eq('target_type', 'item'),
  ]);

  const items = (itemsRes.data as CourseItem[] | null) ?? [];
  const savedItemIds =
    ((bookmarksRes.data as { target_id: string }[] | null) ?? []).map((row) => row.target_id) ?? [];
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

  const initialPositions: Record<string, { last: number; max: number }> = {};
  for (const row of progressRes.data ?? []) {
    initialPositions[row.item_id] = {
      last: row.last_position_sec,
      max: row.max_position_sec,
    };
  }
  if (
    !initialPositions[initialItemId] &&
    enrollment?.last_item_id === initialItemId &&
    !requestedItemId
  ) {
    initialPositions[initialItemId] = {
      last: enrollment.last_position_sec,
      max: enrollment.last_position_sec,
    };
  }

  const initialPositionSec = initialPositions[initialItemId]?.last ?? 0;

  return (
    <LearnWorkspace
      course={course}
      items={items}
      initialItemId={initialItemId}
      initialPositionSec={initialPositionSec}
      initialCompletedIds={enrollment?.completed_item_ids ?? []}
      initialCompletedAt={enrollment?.completed_at ?? null}
      initialPositions={initialPositions}
      savedItemIds={savedItemIds}
      userId={currentUser.userId}
    />
  );
}
