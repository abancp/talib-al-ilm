import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { slugify } from '@/lib/slug';

const trackUpdateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  slug: z.string().max(80).optional(),
  subjectId: z.string().uuid().nullable().optional(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
  description: z.string().max(4000).optional(),
  coverUrl: z.string().url().or(z.literal('')).optional(),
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

  const parsed = trackUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed' }, { status: 400 });
  }

  const data = parsed.data;
  const patch: Record<string, unknown> = {};

  if (data.title !== undefined) patch.title = data.title.trim();
  if (data.slug?.trim()) patch.slug = slugify(data.slug);
  if (data.subjectId !== undefined) patch.subject_id = data.subjectId;
  if (data.status !== undefined) patch.status = data.status;
  if (data.description !== undefined) patch.description = data.description.trim() || null;
  if (data.coverUrl !== undefined) patch.cover_url = data.coverUrl.trim() || null;

  const supabase = await createClient();
  const { data: track, error } = await supabase
    .from('tracks')
    .update(patch)
    .eq('id', id)
    .select('*')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json(track);
}
