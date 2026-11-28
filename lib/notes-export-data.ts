import type { SupabaseClient } from '@supabase/supabase-js';
import { requireUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import type { ExportNoteRow } from '@/lib/notes-export';

interface JoinedCourse {
  slug: string | null;
  title: string | null;
}

interface JoinedItem {
  title: string | null;
  position: number | null;
}

type Joined<T> = T | T[] | null;

interface RawNoteRow {
  id: string;
  course_id: string;
  item_id: string | null;
  timestamp_sec: number | null;
  body_md: string;
  updated_at: string;
  courses: Joined<JoinedCourse>;
  course_items: Joined<JoinedItem>;
}

const PAGE_SIZE = 250;

function first<T>(value: Joined<T>): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value;
}

export async function getNotesForExport(
  supabase: SupabaseClient,
  userId: string,
): Promise<ExportNoteRow[]> {
  const rows: ExportNoteRow[] = [];
  let from = 0;

  while (true) {
    const { data, error } = await supabase
      .from('notes')
      .select(
        'id, course_id, item_id, timestamp_sec, body_md, updated_at, courses(slug, title), course_items(title, position)',
      )
      .eq('user_id', userId)
      .order('created_at', { ascending: true })
      .range(from, from + PAGE_SIZE - 1);

    if (error) throw error;

    const batch = (data as RawNoteRow[] | null) ?? [];
    rows.push(
      ...batch.map((row) => {
        const course = first(row.courses);
        const item = first(row.course_items);
        return {
          id: row.id,
          courseId: row.course_id,
          courseTitle: course?.title?.trim() || `Course ${row.course_id.slice(0, 8)}`,
          courseSlug: course?.slug ?? null,
          itemId: row.item_id,
          itemTitle: item?.title?.trim() || null,
          itemPosition: item?.position ?? null,
          timestampSec: row.timestamp_sec,
          bodyMd: row.body_md,
          updatedAt: row.updated_at,
        };
      }),
    );

    if (batch.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  return rows;
}

export async function loadNotesExport(locale = 'en') {
  const currentUser = await requireUser(locale);
  const supabase = await createClient();
  const rows = await getNotesForExport(supabase, currentUser.userId);

  return {
    rows,
    displayName:
      currentUser.profile?.display_name ?? currentUser.email?.split('@')[0] ?? 'Student',
  };
}
