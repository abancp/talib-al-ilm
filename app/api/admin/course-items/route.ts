import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { extractVideoId, fetchVideoDurationSeconds, fetchVideoMetadata } from '@/lib/youtube/client';

const addItemSchema = z.object({
  courseId: z.string().uuid(),
  urlOrId: z.string().min(5).max(300),
  title: z.string().max(200).optional(),
  durationSec: z.number().int().min(0).optional(),
});

const deleteItemSchema = z.object({
  itemId: z.string().uuid(),
});

export async function POST(request: Request) {
  const current = await getCurrentUser();
  const role = current?.profile?.role;

  if (!current || (role !== 'curator' && role !== 'admin')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = addItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed' }, { status: 400 });
  }

  const { courseId, urlOrId, title, durationSec } = parsed.data;
  const videoId = extractVideoId(urlOrId);
  if (!videoId) {
    return NextResponse.json({ error: 'Invalid YouTube video URL or ID.' }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from('course_items')
    .select('position')
    .eq('course_id', courseId)
    .order('position', { ascending: false })
    .limit(1);

  const nextPos = ((existing?.[0]?.position as number | undefined) ?? 0) + 1;
  const hasDuration = typeof durationSec === 'number' && durationSec > 0;
  let resolvedTitle = title?.trim() ?? '';
  let resolvedDuration = hasDuration ? durationSec : 0;

  if (!resolvedTitle) {
    const meta = await fetchVideoMetadata(videoId);
    resolvedTitle = meta.title;
    if (!hasDuration) resolvedDuration = meta.durationSec;
  } else if (!hasDuration) {
    resolvedDuration = await fetchVideoDurationSeconds(videoId);
  }

  const { data: inserted, error } = await supabase
    .from('course_items')
    .insert({
      course_id: courseId,
      position: nextPos,
      youtube_video_id: videoId,
      title: resolvedTitle,
      duration_sec: resolvedDuration,
      is_available: true,
    })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json(inserted);
}

export async function DELETE(request: Request) {
  const current = await getCurrentUser();
  const role = current?.profile?.role;

  if (!current || (role !== 'curator' && role !== 'admin')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = deleteItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed' }, { status: 400 });
  }

  const supabase = await createClient();
  const { error } = await supabase.from('course_items').delete().eq('id', parsed.data.itemId);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
