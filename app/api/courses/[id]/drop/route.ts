import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { courseProgressPct } from '@/lib/progress';
import type { CourseItem, Enrollment } from '@/lib/types/database';

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id: courseId } = await context.params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  }

  const [enrollmentRes, itemsRes, progressRes] = await Promise.all([
    supabase
      .from('enrollments')
      .select('*')
      .eq('user_id', user.id)
      .eq('course_id', courseId)
      .maybeSingle(),
    supabase
      .from('course_items')
      .select('id, duration_sec')
      .eq('course_id', courseId),
    supabase
      .from('item_progress')
      .select('item_id, max_position_sec')
      .eq('user_id', user.id)
      .eq('course_id', courseId),
  ]);

  const enrollment = enrollmentRes.data as Enrollment | null;
  if (!enrollment) {
    return NextResponse.json({ error: 'You are not enrolled in this course.' }, { status: 404 });
  }

  const items = (itemsRes.data as Pick<CourseItem, 'id' | 'duration_sec'>[] | null) ?? [];
  const positions =
    (progressRes.data as { item_id: string; max_position_sec: number }[] | null) ?? [];
  const completedIds = enrollment.completed_item_ids ?? [];
  const progressPct = courseProgressPct(items, positions, completedIds);

  if (enrollment.completed_at || progressPct > 50) {
    return NextResponse.json(
      { error: 'Courses with more than 50% progress cannot be dropped.' },
      { status: 400 },
    );
  }

  const [deleteProgressRes, deleteEnrollmentRes] = await Promise.all([
    supabase
      .from('item_progress')
      .delete()
      .eq('user_id', user.id)
      .eq('course_id', courseId),
    supabase
      .from('enrollments')
      .delete()
      .eq('user_id', user.id)
      .eq('course_id', courseId),
  ]);

  if (deleteProgressRes.error) {
    return NextResponse.json({ error: deleteProgressRes.error.message }, { status: 500 });
  }

  if (deleteEnrollmentRes.error) {
    return NextResponse.json({ error: deleteEnrollmentRes.error.message }, { status: 500 });
  }

  // Notes are intentionally preserved in `notes` when a student drops a course.
  return NextResponse.json({ ok: true });
}
