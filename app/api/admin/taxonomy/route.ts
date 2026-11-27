import { NextResponse } from 'next/server';
import { z } from 'zod';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getCurrentUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { slugify, slugWithSuffix } from '@/lib/slug';

const optionalText = (max: number) => z.string().max(max).optional();
const optionalUrl = z.string().url().or(z.literal('')).optional();

const createSubjectSchema = z.object({
  kind: z.literal('subject'),
  slug: z.string().max(80).optional(),
  nameEn: z.string().min(1).max(120),
  nameMl: optionalText(120),
  nameAr: optionalText(120),
  description: optionalText(4000),
  position: z.number().int().min(0).optional(),
});

const createScholarSchema = z.object({
  kind: z.literal('scholar'),
  slug: z.string().max(80).optional(),
  nameEn: z.string().min(1).max(120),
  nameMl: optionalText(120),
  nameAr: optionalText(120),
  bio: optionalText(4000),
  notes: optionalText(4000),
  channelUrl: optionalUrl,
});

const createBookSchema = z.object({
  kind: z.literal('book'),
  slug: z.string().max(80).optional(),
  titleEn: z.string().min(1).max(160),
  titleMl: optionalText(160),
  titleAr: optionalText(160),
  author: optionalText(120),
  originalLanguage: optionalText(20),
  subjectId: z.string().uuid().optional().nullable(),
  description: optionalText(4000),
});

const createTagSchema = z.object({
  kind: z.literal('tag'),
  slug: z.string().max(80).optional(),
  labelEn: z.string().min(1).max(80),
  labelMl: optionalText(80),
  labelAr: optionalText(80),
  description: optionalText(4000),
});

const payloadSchema = z.discriminatedUnion('kind', [
  createSubjectSchema,
  createScholarSchema,
  createBookSchema,
  createTagSchema,
]);

const updateSchema = z.discriminatedUnion('kind', [
  createSubjectSchema.extend({ id: z.string().uuid() }),
  createScholarSchema.extend({ id: z.string().uuid() }),
  createBookSchema.extend({ id: z.string().uuid() }),
  createTagSchema.extend({ id: z.string().uuid() }),
]);

const deleteSchema = z.object({
  kind: z.enum(['subject', 'scholar', 'book', 'tag']),
  id: z.string().uuid(),
});

function clean(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function resolveSlug(value: string | undefined, fallback: string): string {
  return value?.trim() ? slugify(value) : slugWithSuffix(fallback);
}

async function isCurator(): Promise<boolean> {
  const current = await getCurrentUser();
  const role = current?.profile?.role;
  return role === 'curator' || role === 'admin';
}

async function countReferences(
  supabase: SupabaseClient,
  table: string,
  column: string,
  value: string,
): Promise<number> {
  const { count } = await supabase
    .from(table)
    .select('*', { count: 'exact', head: true })
    .eq(column, value);
  return count ?? 0;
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

  const parsed = payloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed' }, { status: 400 });
  }

  const supabase = await createClient();
  const data = parsed.data;

  if (data.kind === 'subject') {
    const { data: subject, error } = await supabase
      .from('subjects')
      .insert({
        slug: resolveSlug(data.slug, data.nameEn),
        name_en: data.nameEn.trim(),
        name_ml: clean(data.nameMl),
        name_ar: clean(data.nameAr),
        description: clean(data.description),
        position: data.position ?? 0,
      })
      .select('*')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json(subject);
  }

  if (data.kind === 'scholar') {
    const { data: scholar, error } = await supabase
      .from('scholars')
      .insert({
        slug: resolveSlug(data.slug, data.nameEn),
        name_en: data.nameEn.trim(),
        name_ml: clean(data.nameMl),
        name_ar: clean(data.nameAr),
        bio: clean(data.bio),
        notes: clean(data.notes),
        channel_url: clean(data.channelUrl),
      })
      .select('*')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json(scholar);
  }

  if (data.kind === 'book') {
    const { data: book, error } = await supabase
      .from('books')
      .insert({
        slug: resolveSlug(data.slug, data.titleEn),
        title_en: data.titleEn.trim(),
        title_ml: clean(data.titleMl),
        title_ar: clean(data.titleAr),
        author: clean(data.author),
        original_language: clean(data.originalLanguage) ?? 'ar',
        subject_id: data.subjectId ?? null,
        description: clean(data.description),
      })
      .select('*')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json(book);
  }

  const { data: tag, error } = await supabase
    .from('tags')
    .insert({
      slug: resolveSlug(data.slug, data.labelEn),
      label_en: data.labelEn.trim(),
      label_ml: clean(data.labelMl),
      label_ar: clean(data.labelAr),
      description: clean(data.description),
    })
    .select('*')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json(tag);
}

export async function PATCH(request: Request) {
  if (!(await isCurator())) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed' }, { status: 400 });
  }

  const supabase = await createClient();
  const data = parsed.data;
  const slug = data.slug?.trim() ? slugify(data.slug) : undefined;

  if (data.kind === 'subject') {
    const { data: subject, error } = await supabase
      .from('subjects')
      .update({
        ...(slug ? { slug } : {}),
        name_en: data.nameEn.trim(),
        name_ml: clean(data.nameMl),
        name_ar: clean(data.nameAr),
        description: clean(data.description),
        position: data.position ?? 0,
      })
      .eq('id', data.id)
      .select('*')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json(subject);
  }

  if (data.kind === 'scholar') {
    const { data: scholar, error } = await supabase
      .from('scholars')
      .update({
        ...(slug ? { slug } : {}),
        name_en: data.nameEn.trim(),
        name_ml: clean(data.nameMl),
        name_ar: clean(data.nameAr),
        bio: clean(data.bio),
        notes: clean(data.notes),
        channel_url: clean(data.channelUrl),
      })
      .eq('id', data.id)
      .select('*')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json(scholar);
  }

  if (data.kind === 'book') {
    const { data: book, error } = await supabase
      .from('books')
      .update({
        ...(slug ? { slug } : {}),
        title_en: data.titleEn.trim(),
        title_ml: clean(data.titleMl),
        title_ar: clean(data.titleAr),
        author: clean(data.author),
        original_language: clean(data.originalLanguage) ?? 'ar',
        subject_id: data.subjectId ?? null,
        description: clean(data.description),
      })
      .eq('id', data.id)
      .select('*')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json(book);
  }

  const { data: tag, error } = await supabase
    .from('tags')
    .update({
      ...(slug ? { slug } : {}),
      label_en: data.labelEn.trim(),
      label_ml: clean(data.labelMl),
      label_ar: clean(data.labelAr),
      description: clean(data.description),
    })
    .eq('id', data.id)
    .select('*')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json(tag);
}

export async function DELETE(request: Request) {
  if (!(await isCurator())) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const url = new URL(request.url);
  const parsed = deleteSchema.safeParse({
    kind: url.searchParams.get('kind'),
    id: url.searchParams.get('id'),
  });

  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed' }, { status: 400 });
  }

  const { kind, id } = parsed.data;
  const supabase = await createClient();

  if (kind === 'subject') {
    const [courseCount, bookCount, trackCount] = await Promise.all([
      countReferences(supabase, 'courses', 'subject_id', id),
      countReferences(supabase, 'books', 'subject_id', id),
      countReferences(supabase, 'tracks', 'subject_id', id),
    ]);
    if (courseCount + bookCount + trackCount > 0) {
      return NextResponse.json(
        {
          error: `This subject is still used by ${courseCount} course(s), ${bookCount} book(s), and ${trackCount} track(s). Remove those references first.`,
        },
        { status: 409 },
      );
    }
  }

  if (kind === 'scholar') {
    const [courseCount, linkCount] = await Promise.all([
      countReferences(supabase, 'courses', 'scholar_id', id),
      countReferences(supabase, 'course_scholars', 'scholar_id', id),
    ]);
    if (courseCount + linkCount > 0) {
      return NextResponse.json(
        {
          error: `This scholar is still attributed to ${linkCount} course attribution(s) and ${courseCount} primary course(s). Remove those references first.`,
        },
        { status: 409 },
      );
    }
  }

  if (kind === 'book') {
    const courseCount = await countReferences(supabase, 'courses', 'book_id', id);
    if (courseCount > 0) {
      return NextResponse.json(
        { error: `This book is still used by ${courseCount} course(s). Remove those references first.` },
        { status: 409 },
      );
    }
  }

  if (kind === 'tag') {
    const courseCount = await countReferences(supabase, 'course_tags', 'tag_id', id);
    if (courseCount > 0) {
      return NextResponse.json(
        { error: `This tag is still used by ${courseCount} course(s). Remove those references first.` },
        { status: 409 },
      );
    }
  }

  const table = kind === 'subject' ? 'subjects' : kind === 'scholar' ? 'scholars' : kind === 'book' ? 'books' : 'tags';
  const { error } = await supabase.from(table).delete().eq('id', id);

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
