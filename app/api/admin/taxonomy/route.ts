import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';

const createScholarSchema = z.object({
  kind: z.literal('scholar'),
  nameEn: z.string().min(2).max(120),
  nameMl: z.string().max(120).optional(),
  nameAr: z.string().max(120).optional(),
  channelUrl: z.string().url().optional().or(z.literal('')),
});

const createBookSchema = z.object({
  kind: z.literal('book'),
  titleEn: z.string().min(2).max(160),
  titleMl: z.string().max(160).optional(),
  titleAr: z.string().max(160).optional(),
  author: z.string().max(120).optional(),
  subjectId: z.string().uuid().optional().nullable(),
});

const createTagSchema = z.object({
  kind: z.literal('tag'),
  labelEn: z.string().min(2).max(80),
  labelMl: z.string().max(80).optional(),
  labelAr: z.string().max(80).optional(),
});

const payloadSchema = z.discriminatedUnion('kind', [
  createScholarSchema,
  createBookSchema,
  createTagSchema,
]);

function toSlug(text: string): string {
  const base = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50);
  return `${base || 'entry'}-${Math.random().toString(36).slice(2, 6)}`;
}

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

  const parsed = payloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed' }, { status: 400 });
  }

  const admin = await createClient();
  const data = parsed.data;

  if (data.kind === 'scholar') {
    const { data: scholar, error } = await admin
      .from('scholars')
      .insert({
        slug: toSlug(data.nameEn),
        name_en: data.nameEn.trim(),
        name_ml: data.nameMl?.trim() || null,
        name_ar: data.nameAr?.trim() || null,
        channel_url: data.channelUrl || null,
      })
      .select('id, name_en, name_ml, name_ar')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json(scholar);
  }

  if (data.kind === 'tag') {
    const { data: tag, error } = await admin
      .from('tags')
      .insert({
        slug: toSlug(data.labelEn),
        label_en: data.labelEn.trim(),
        label_ml: data.labelMl?.trim() || null,
        label_ar: data.labelAr?.trim() || null,
      })
      .select('id, slug, label_en, label_ml, label_ar')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json(tag);
  }

  const { data: book, error } = await admin
    .from('books')
    .insert({
      slug: toSlug(data.titleEn),
      title_en: data.titleEn.trim(),
      title_ml: data.titleMl?.trim() || null,
      title_ar: data.titleAr?.trim() || null,
      author: data.author?.trim() || null,
      subject_id: data.subjectId ?? null,
    })
    .select('id, title_en, title_ml, title_ar')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json(book);
}
