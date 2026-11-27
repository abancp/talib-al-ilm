import { Suspense } from 'react';
import { createClient } from '@/lib/supabase/server';
import { CatalogFilters } from '@/components/CatalogFilters';
import { CourseCard, type CourseCardData, type CourseScholarAttribution } from '@/components/CourseCard';
import type { Book, Course, CourseScholar, Scholar, Subject, Tag } from '@/lib/types/database';

interface CoursesPageProps {
  searchParams: Promise<{
    q?: string;
    subject?: string;
    level?: string;
    language?: string;
    tag?: string;
  }>;
}

export default async function CoursesPage({ searchParams }: CoursesPageProps) {
  const filters = await searchParams;
  let courses: Course[] = [];
  let subjects: Subject[] = [];
  let tags: Tag[] = [];
  const subjectMap = new Map<string, string>();
  const scholarMap = new Map<string, string>();
  const bookMap = new Map<string, string>();
  const courseScholarsMap = new Map<string, CourseScholarAttribution[]>();

  try {
    const supabase = await createClient();

    const [coursesRes, subjectsRes, scholarsRes, booksRes, tagsRes, courseScholarsRes] =
      await Promise.all([
        supabase.rpc('search_courses', {
          q: filters.q || null,
          p_subject: filters.subject || null,
          p_level: filters.level || null,
          p_language: filters.language || null,
          p_tag: filters.tag || null,
          p_limit: 30,
          p_offset: 0,
        }),
        supabase.from('subjects').select('*').order('position'),
        supabase.from('scholars').select('id, name_en'),
        supabase.from('books').select('id, title_en'),
        supabase.from('tags').select('*').order('label_en'),
        supabase.from('course_scholars').select('*').order('position'),
      ]);

    courses = (coursesRes.data as Course[] | null) ?? [];
    subjects = (subjectsRes.data as Subject[] | null) ?? [];
    tags = (tagsRes.data as Tag[] | null) ?? [];

    for (const s of subjects) subjectMap.set(s.id, s.name_en);
    for (const sc of (scholarsRes.data as Pick<Scholar, 'id' | 'name_en'>[] | null) ?? []) {
      scholarMap.set(sc.id, sc.name_en);
    }
    for (const b of (booksRes.data as Pick<Book, 'id' | 'title_en'>[] | null) ?? []) {
      bookMap.set(b.id, b.title_en);
    }
    for (const cs of (courseScholarsRes.data as CourseScholar[] | null) ?? []) {
      const name = scholarMap.get(cs.scholar_id);
      if (!name) continue;
      const list = courseScholarsMap.get(cs.course_id) ?? [];
      list.push({ name, role: cs.role });
      courseScholarsMap.set(cs.course_id, list);
    }
  } catch {
    // Graceful fallback when Supabase env vars are not yet configured
  }

  const enriched: CourseCardData[] = courses.map((c) => ({
    ...c,
    subjectName: subjectMap.get(c.subject_id) ?? null,
    scholarName: c.scholar_id ? (scholarMap.get(c.scholar_id) ?? null) : null,
    scholars: courseScholarsMap.get(c.id) ?? [],
    bookTitle: c.book_id ? (bookMap.get(c.book_id) ?? null) : null,
  }));

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <p className="meta-label text-gold">Catalog</p>
        <h1 className="font-en-display text-3xl font-semibold text-ink">Courses</h1>
        <p className="max-w-2xl text-sm text-ink-muted">
          Curated lecture series and kitab explanations with structured lesson order and scholar
          attribution.
        </p>
      </div>

      <Suspense fallback={null}>
        <CatalogFilters subjects={subjects} tags={tags} />
      </Suspense>

      {enriched.length === 0 ? (
        <div className="rounded-[var(--radius)] border border-line bg-surface p-8 text-center text-sm text-ink-muted">
          No published courses match your filters yet.
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {enriched.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      )}
    </div>
  );
}
