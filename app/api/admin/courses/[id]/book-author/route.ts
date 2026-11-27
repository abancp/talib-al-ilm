import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { ensureBookAuthorAttribution } from '@/lib/book-author';
import { createClient } from '@/lib/supabase/server';

const bodySchema = z.object({
  bookId: z.string().uuid().nullable(),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const current = await getCurrentUser();
  const role = current?.profile?.role;
  if (role !== 'curator' && role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed' }, { status: 400 });
  }

  const supabase = await createClient();
  await ensureBookAuthorAttribution(supabase, id, parsed.data.bookId);
  return NextResponse.json({ ok: true });
}
