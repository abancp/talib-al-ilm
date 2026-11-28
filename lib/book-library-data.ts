import type { SupabaseClient } from '@supabase/supabase-js';
import type { CourseCardData } from '@/components/CourseCard';
import { enrichCourses } from '@/lib/catalog';
import type {
  Book,
  BookAuthorLink,
  BookAuthorRole,
  Course,
  Scholar,
  Subject,
} from '@/lib/types/database';

export interface BookPerson {
  scholar: Scholar;
  role: BookAuthorRole;
}

export interface BookLibraryData {
  book: Book;
  subjectName: string | null;
  people: BookPerson[];
  explanations: Book[];
  sources: Book[];
  courses: CourseCardData[];
}

interface AuthorLinkRow {
  scholar_id: string;
  role: BookAuthorRole;
  position: number;
}

interface ExplanationLinkRow {
  source_book_id: string;
  explanation_book_id: string;
  position: number;
}

function orderById<T extends { id: string }>(ids: string[], rows: T[]): T[] {
  const map = new Map(rows.map((row) => [row.id, row]));
  return ids.map((id) => map.get(id)).filter((row): row is T => Boolean(row));
}

export async function getBookLibrary(
  supabase: SupabaseClient,
  book: Book,
): Promise<BookLibraryData> {
  const bookId = book.id;

  const [subjectRes, coursesRes, authorLinksRes, explanationLinksRes] = await Promise.all([
    supabase.from('subjects').select('id, name_en'),
    supabase
      .from('courses')
      .select('*')
      .eq('book_id', bookId)
      .eq('status', 'published')
      .order('level'),
    supabase
      .from('book_authors')
      .select('scholar_id, role, position')
      .eq('book_id', bookId)
      .order('position'),
    supabase
      .from('book_explanations')
      .select('source_book_id, explanation_book_id, position')
      .or(`source_book_id.eq.${bookId},explanation_book_id.eq.${bookId}`)
      .order('position'),
  ]);

  const subjects = (subjectRes.data as Pick<Subject, 'id' | 'name_en'>[] | null) ?? [];
  const courses = (coursesRes.data as Course[] | null) ?? [];
  const authorLinks = (authorLinksRes.data as AuthorLinkRow[] | null) ?? [];
  const links = (explanationLinksRes.data as ExplanationLinkRow[] | null) ?? [];

  const scholarIds = [...new Set(authorLinks.map((link) => link.scholar_id))];
  const explanationIds = links
    .filter((link) => link.source_book_id === bookId)
    .map((link) => link.explanation_book_id);
  const sourceIds = links
    .filter((link) => link.explanation_book_id === bookId)
    .map((link) => link.source_book_id);
  const relatedIds = [...new Set([...explanationIds, ...sourceIds])];

  const [scholarsRes, relatedBooksRes] = await Promise.all([
    scholarIds.length > 0
      ? supabase.from('scholars').select('*').in('id', scholarIds)
      : Promise.resolve({ data: [] }),
    relatedIds.length > 0
      ? supabase.from('books').select('*').in('id', relatedIds)
      : Promise.resolve({ data: [] }),
  ]);

  const scholars = (scholarsRes.data as Scholar[] | null) ?? [];
  const scholarMap = new Map(scholars.map((scholar) => [scholar.id, scholar]));
  const relatedBooks = (relatedBooksRes.data as Book[] | null) ?? [];

  const people = authorLinks
    .filter((link): link is BookAuthorLink => Boolean(scholarMap.get(link.scholar_id)))
    .map((link) => ({
      scholar: scholarMap.get(link.scholar_id)!,
      role: link.role,
    }));

  return {
    book,
    subjectName: subjects.find((subject) => subject.id === book.subject_id)?.name_en ?? null,
    people,
    explanations: orderById(explanationIds, relatedBooks),
    sources: orderById(sourceIds, relatedBooks),
    courses: await enrichCourses(supabase, courses),
  };
}
