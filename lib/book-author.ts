import type { SupabaseClient } from '@supabase/supabase-js';
import { slugWithSuffix } from './slug';
import type { Scholar } from './types/database';

/**
 * Ensures the selected kitab's author is present as a scholar and attributed
 * to the course with the "author" role. Existing scholar records are reused.
 */
export async function ensureBookAuthorAttribution(
  supabase: SupabaseClient,
  courseId: string,
  bookId: string | null | undefined,
): Promise<void> {
  if (!bookId) return;

  const { data: book } = await supabase
    .from('books')
    .select('id, author')
    .eq('id', bookId)
    .maybeSingle();

  const author = book?.author?.trim();
  if (!author) return;

  let scholar: Scholar | null = null;
  const { data: matches } = await supabase
    .from('scholars')
    .select('*')
    .ilike('name_en', author)
    .limit(1);
  scholar = (matches?.[0] as Scholar | undefined) ?? null;

  if (!scholar) {
    const { data: created } = await supabase
      .from('scholars')
      .insert({ slug: slugWithSuffix(author), name_en: author })
      .select('*')
      .single();
    scholar = (created as Scholar | null) ?? null;
  }
  if (!scholar) return;

  const { data: existing } = await supabase
    .from('course_scholars')
    .select('id')
    .eq('course_id', courseId)
    .eq('scholar_id', scholar.id)
    .eq('role', 'author')
    .maybeSingle();
  if (existing) return;

  const { count } = await supabase
    .from('course_scholars')
    .select('*', { count: 'exact', head: true })
    .eq('course_id', courseId);

  await supabase.from('course_scholars').insert({
    course_id: courseId,
    scholar_id: scholar.id,
    role: 'author',
    position: count ?? 0,
  });
}
