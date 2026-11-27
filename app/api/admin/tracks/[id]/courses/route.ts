import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';

const coursesSchema = z.object({
  courses: z
    .array(
      z.object({
        courseId: z.string().uuid(),
        level: z.enum(['foundation', 'beginner', 'intermediate', 'advanced', 'specialist']),
        position: z.number().int().min(0),
      }),
    )
    .max(200),
});

async function isCurator(): Promise<boolean> {
  const current = await getCurrentUser();
  const role = current?.profile?.role;
  return role === 'curator' || role === 'admin';
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await isCurator())) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = coursesSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed' }, { status: 400 });
  }

  const { courses } = parsed.data;
  const uniqueIds = new Set(courses.map((course) => course.courseId));
  if (uniqueIds.size !== courses.length) {
    return NextResponse.json(
      { error: 'A course can only appear once in a track.' },
      { status: 400 },
    );
  }

  const supabase = await createClient();

  const { data: track, error: trackError } = await supabase
    .from('tracks')
    .select('id')
    .eq('id', id)
    .single();

  if (trackError || !track) {
    return NextResponse.json({ error: 'Track not found.' }, { status: 404 });
  }

  if (courses.length > 0) {
    const { error: upsertError } = await supabase.from('track_courses').upsert(
      courses.map((course) => ({
        track_id: id,
        course_id: course.courseId,
        level: course.level,
        position: course.position,
      })),
      { onConflict: 'track_id,course_id' },
    );

    if (upsertError) {
      return NextResponse.json({ error: upsertError.message }, { status: 400 });
    }
  }

  const keep = new Set(courses.map((course) => course.courseId));
  const { data: existing } = await supabase
    .from('track_courses')
    .select('course_id')
    .eq('track_id', id);

  const toDelete = ((existing as Pick<{ course_id: string }, 'course_id'>[] | null) ?? [])
    .map((row) => row.course_id)
    .filter((courseId) => !keep.has(courseId));

  if (toDelete.length > 0) {
    const { error: deleteError } = await supabase
      .from('track_courses')
      .delete()
      .eq('track_id', id)
      .in('course_id', toDelete);

    if (deleteError) {
      return NextResponse.json({ error: deleteError.message }, { status: 400 });
    }
  }

  return NextResponse.json({ ok: true });
}
