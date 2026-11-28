import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user || !['curator', 'admin'].includes(user.profile?.role ?? '')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: 'Invalid course id.' }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: course, error: courseError } = await supabase
    .from('courses')
    .select('id, title')
    .eq('id', id)
    .single();
  if (courseError || !course) {
    return NextResponse.json({ error: 'Course not found.' }, { status: 404 });
  }

  const [itemsRes, notesRes] = await Promise.all([
    supabase.from('course_items').select('id').eq('course_id', id),
    supabase.from('notes').select('id').eq('course_id', id),
  ]);
  if (itemsRes.error || notesRes.error) {
    return NextResponse.json(
      { error: itemsRes.error?.message ?? notesRes.error?.message ?? 'Could not read course data.' },
      { status: 400 },
    );
  }

  const itemIds = ((itemsRes.data as { id: string }[] | null) ?? []).map((item) => item.id);
  const noteIds = ((notesRes.data as { id: string }[] | null) ?? []).map((note) => note.id);

  const courseBookmark = await supabase
    .from('bookmarks')
    .delete()
    .eq('target_type', 'course')
    .eq('target_id', id);
  if (courseBookmark.error) {
    return NextResponse.json({ error: courseBookmark.error.message }, { status: 400 });
  }

  if (itemIds.length > 0) {
    const { error } = await supabase
      .from('bookmarks')
      .delete()
      .eq('target_type', 'item')
      .in('target_id', itemIds);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  }

  if (noteIds.length > 0) {
    const { error } = await supabase
      .from('bookmarks')
      .delete()
      .eq('target_type', 'note')
      .in('target_id', noteIds);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  }

  const { error } = await supabase.from('courses').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await supabase.storage.from('course-thumbnails').remove([`courses/${id}/thumbnail`]);

  return NextResponse.json({ id, title: (course as { title: string }).title });
}
