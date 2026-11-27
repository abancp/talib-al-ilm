import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { slugify, slugWithSuffix } from '@/lib/slug';

const trackSchema = z.object({
  title: z.string().min(1).max(200),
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

export async function POST(request: Request) {
  if (!(await isCurator())) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = trackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed' }, { status: 400 });
  }

  const data = parsed.data;
  const supabase = await createClient();
  const { data: track, error } = await supabase
    .from('tracks')
    .insert({
      slug: data.slug?.trim() ? slugify(data.slug) : slugWithSuffix(data.title),
      title: data.title.trim(),
      subject_id: data.subjectId ?? null,
      status: data.status ?? 'draft',
      description: data.description?.trim() || null,
      cover_url: data.coverUrl?.trim() || null,
    })
    .select('*')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json(track);
}
