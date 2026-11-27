import type { SupabaseClient } from '@supabase/supabase-js';
import type { CourseCardData, CourseScholarAttribution } from '@/components/CourseCard';
import type { Book, Course, CourseScholar, Scholar, Subject } from './types/database';

/**
 * Adds the display metadata used by CourseCard to a list of courses.
 * Keeps the public scholar/book/tag pages consistent with the catalog.
 */
export async function enrichCourses(
  supabase: SupabaseClient,
  courses: Course[],
): Promise<CourseCardData[]> {
  if (courses.length === 0) return [];

  const courseIds = courses.map((course) => course.id);
  const [subjectsRes, scholarsRes, booksRes, linksRes] = await Promise.all([
    supabase.from('subjects').select('id, name_en'),
    supabase.from('scholars').select('id, name_en'),
    supabase.from('books').select('id, title_en'),
    supabase
      .from('course_scholars')
      .select('course_id, scholar_id, role, position')
      .in('course_id', courseIds)
      .order('position'),
  ]);

  const subjectMap = new Map(
    ((subjectsRes.data as Pick<Subject, 'id' | 'name_en'>[] | null) ?? []).map((subject) => [
      subject.id,
      subject.name_en,
    ]),
  );
  const scholarMap = new Map(
    ((scholarsRes.data as Pick<Scholar, 'id' | 'name_en'>[] | null) ?? []).map((scholar) => [
      scholar.id,
      scholar.name_en,
    ]),
  );
  const bookMap = new Map(
    ((booksRes.data as Pick<Book, 'id' | 'title_en'>[] | null) ?? []).map((book) => [
      book.id,
      book.title_en,
    ]),
  );

  const attributions = new Map<string, CourseScholarAttribution[]>();
  for (const link of (linksRes.data as CourseScholar[] | null) ?? []) {
    const name = scholarMap.get(link.scholar_id);
    if (!name) continue;
    const list = attributions.get(link.course_id) ?? [];
    list.push({ name, role: link.role });
    attributions.set(link.course_id, list);
  }

  return courses.map((course) => ({
    ...course,
    subjectName: subjectMap.get(course.subject_id) ?? null,
    scholarName: course.scholar_id ? (scholarMap.get(course.scholar_id) ?? null) : null,
    scholars: attributions.get(course.id) ?? [],
    bookTitle: course.book_id ? (bookMap.get(course.book_id) ?? null) : null,
  }));
}
