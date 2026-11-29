import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { isDriveLink } from '@/lib/book-library';
import { slugify, slugWithSuffix } from '@/lib/slug';
import { createClient } from '@/lib/supabase/server';
import type { BookAuthorRole } from '@/lib/types/database';

const pdfEntrySchema = z.object({
  language: z.string().trim().min(1).max(30),
  label: z.string().trim().max(120).nullable().optional(),
  pdfUrl: z
    .string()
    .trim()
    .min(1)
    .max(2000)
    .refine((value) => isDriveLink(value), 'Use a public Google Drive file link.'),
});

const bookSchema = z.object({
  id: z.string().uuid().optional(),
  titleEn: z.string().trim().min(1).max(160),
  titleMl: z.string().trim().max(160).nullable().optional(),
  titleAr: z.string().trim().max(160).nullable().optional(),
  author: z.string().trim().max(120).nullable().optional(),
  slug: z.string().trim().max(80).optional(),
  originalLanguage: z.string().trim().max(20).nullable().optional(),
  subjectId: z.string().uuid().nullable().optional(),
  description: z.string().trim().max(4000).nullable().optional(),
  pdfUrl: z
    .string()
    .trim()
    .max(2000)
    .nullable()
    .optional()
    .refine((value) => !value || isDriveLink(value), 'Use a public Google Drive file link.'),
  pdfs: z.array(pdfEntrySchema).max(20).optional(),
  thumbnailUrl: z
    .string()
    .trim()
    .max(2000)
    .nullable()
    .optional()
    .refine((value) => !value || value.startsWith('https://'), 'Use an HTTPS image URL.'),
  authorIds: z.array(z.string().uuid()).max(20).optional(),
  translatorIds: z.array(z.string().uuid()).max(20).optional(),
  explanationIds: z.array(z.string().uuid()).max(50).optional(),
  sourceIds: z.array(z.string().uuid()).max(50).optional(),
});

type BookInput = z.infer<typeof bookSchema>;

function clean(value: string | null | undefined): string | null {
  const trimmed = value?.trim() ?? '';
  return trimmed || null;
}

function roleRows(ids: string[] | undefined, role: BookAuthorRole) {
  return [...new Set(ids ?? [])].map((scholarId, position) => ({
    scholar_id: scholarId,
    role,
    position,
  }));
}

async function requireCurator() {
  const user = await getCurrentUser();
  if (!user || !['curator', 'admin'].includes(user.profile?.role ?? '')) return null;
  return createClient();
}

function bookRecord(input: BookInput) {
  const primaryPdf = input.pdfs?.[0]?.pdfUrl ?? input.pdfUrl;
  return {
    slug: input.slug?.trim() ? slugify(input.slug) : slugWithSuffix(input.titleEn),
    title_en: input.titleEn,
    title_ml: clean(input.titleMl),
    title_ar: clean(input.titleAr),
    author: clean(input.author),
    original_language: clean(input.originalLanguage) || 'ar',
    subject_id: input.subjectId ?? null,
    description: clean(input.description),
    pdf_url: clean(primaryPdf),
    thumbnail_url: clean(input.thumbnailUrl),
  };
}

export async function POST(request: Request) {
  const supabase = await requireCurator();
  if (!supabase) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const parsed = bookSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Check the form and try again.' },
      { status: 400 },
    );
  }

  const record: Record<string, unknown> = bookRecord(parsed.data);
  if (parsed.data.id) record.id = parsed.data.id;

  const { data: created, error } = await supabase
    .from('books')
    .insert(record)
    .select('id')
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  const id = (created as { id: string }).id;
  const authorError = await replaceAuthors(supabase, id, parsed.data);
  if (authorError) return NextResponse.json({ error: authorError }, { status: 400 });

  const explanationError = await replaceExplanations(supabase, id, parsed.data);
  if (explanationError) return NextResponse.json({ error: explanationError }, { status: 400 });

  const pdfError = await replacePdfs(supabase, id, parsed.data);
  if (pdfError) return NextResponse.json({ error: pdfError }, { status: 400 });

  return NextResponse.json({ id });
}

export async function PATCH(request: Request) {
  const supabase = await requireCurator();
  if (!supabase) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const parsed = bookSchema.safeParse(await request.json());
  if (!parsed.success || !parsed.data.id) {
    return NextResponse.json(
      { error: parsed.success ? 'Missing book id.' : parsed.error.issues[0]?.message },
      { status: 400 },
    );
  }

  const { error } = await supabase.from('books').update(bookRecord(parsed.data)).eq('id', parsed.data.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  const authorError = await replaceAuthors(supabase, parsed.data.id, parsed.data);
  if (authorError) return NextResponse.json({ error: authorError }, { status: 400 });

  const explanationError = await replaceExplanations(supabase, parsed.data.id, parsed.data);
  if (explanationError) return NextResponse.json({ error: explanationError }, { status: 400 });

  const pdfError = await replacePdfs(supabase, parsed.data.id, parsed.data);
  if (pdfError) return NextResponse.json({ error: pdfError }, { status: 400 });

  return NextResponse.json({ id: parsed.data.id });
}

export async function DELETE(request: Request) {
  const supabase = await requireCurator();
  if (!supabase) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const id = new URL(request.url).searchParams.get('id');
  if (!id || !z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: 'Invalid book id.' }, { status: 400 });
  }

  const { count } = await supabase
    .from('courses')
    .select('id', { count: 'exact', head: true })
    .eq('book_id', id);
  if ((count ?? 0) > 0) {
    return NextResponse.json(
      { error: 'This kitab is used by courses. Remove or reassign those courses first.' },
      { status: 409 },
    );
  }

  const { error } = await supabase.from('books').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await supabase.storage.from('book-thumbnails').remove([`books/${id}/thumbnail`]);
  return NextResponse.json({ id });
}

async function replaceAuthors(
  supabase: Awaited<ReturnType<typeof createClient>>,
  bookId: string,
  input: BookInput,
): Promise<string | null> {
  const { error: deleteError } = await supabase.from('book_authors').delete().eq('book_id', bookId);
  if (deleteError) return deleteError.message;

  const rows = [
    ...roleRows(input.authorIds, 'author'),
    ...roleRows(input.translatorIds, 'translator'),
  ];
  if (rows.length === 0) return null;

  const { error } = await supabase
    .from('book_authors')
    .insert(rows.map((row) => ({ ...row, book_id: bookId })));
  return error?.message ?? null;
}

async function replaceExplanations(
  supabase: Awaited<ReturnType<typeof createClient>>,
  bookId: string,
  input: BookInput,
): Promise<string | null> {
  const { error: deleteError } = await supabase
    .from('book_explanations')
    .delete()
    .or(`source_book_id.eq.${bookId},explanation_book_id.eq.${bookId}`);
  if (deleteError) return deleteError.message;

  const rows = [
    ...[...new Set(input.explanationIds ?? [])]
      .filter((id) => id !== bookId)
      .map((id, position) => ({
        source_book_id: bookId,
        explanation_book_id: id,
        position,
      })),
    ...[...new Set(input.sourceIds ?? [])]
      .filter((id) => id !== bookId)
      .map((id, position) => ({
        source_book_id: id,
        explanation_book_id: bookId,
        position,
      })),
  ];
  if (rows.length === 0) return null;

  const { error } = await supabase.from('book_explanations').insert(rows);
  return error?.message ?? null;
}

async function replacePdfs(
  supabase: Awaited<ReturnType<typeof createClient>>,
  bookId: string,
  input: BookInput,
): Promise<string | null> {
  if (!input.pdfs) return null;

  const { error: deleteError } = await supabase.from('book_pdfs').delete().eq('book_id', bookId);
  if (deleteError) {
    // Allow saving single legacy pdf_url if 0014_book_pdfs.sql has not been applied yet.
    if (input.pdfs.length <= 1 && /book_pdfs/i.test(deleteError.message)) {
      return null;
    }
    return deleteError.message;
  }

  if (input.pdfs.length === 0) return null;

  const rows = input.pdfs.map((pdf, position) => ({
    book_id: bookId,
    language: pdf.language.trim(),
    label: clean(pdf.label),
    pdf_url: pdf.pdfUrl.trim(),
    position,
  }));

  const { error } = await supabase.from('book_pdfs').insert(rows);
  return error?.message ?? null;
}
