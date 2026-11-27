import { createClient } from '@/lib/supabase/server';
import { Link } from '@/lib/i18n/routing';
import { EmptyState } from '@/components/EmptyState';
import type { Tag } from '@/lib/types/database';

export default async function TagsPage() {
  const supabase = await createClient();

  const [tagsRes, coursesRes, linksRes] = await Promise.all([
    supabase.from('tags').select('*').order('label_en'),
    supabase.from('courses').select('id').eq('status', 'published'),
    supabase.from('course_tags').select('tag_id, course_id'),
  ]);

  const tags = (tagsRes.data as Tag[] | null) ?? [];
  const publishedIds = new Set(
    ((coursesRes.data as Pick<{ id: string }, 'id'>[] | null) ?? []).map((course) => course.id),
  );
  const courseCounts = new Map<string, number>();
  for (const link of (linksRes.data as Pick<{ tag_id: string; course_id: string }, 'tag_id' | 'course_id'>[] | null) ?? []) {
    if (!publishedIds.has(link.course_id)) continue;
    courseCounts.set(link.tag_id, (courseCounts.get(link.tag_id) ?? 0) + 1);
  }

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <p className="meta-label text-gold">Browse by topic</p>
        <h1 className="font-en-display text-3xl font-semibold text-ink sm:text-4xl">Tags</h1>
        <p className="max-w-2xl text-sm text-ink-muted">
          Find courses by theme, discipline, or study focus.
        </p>
      </div>

      {tags.length === 0 ? (
        <EmptyState
          title="No tags listed yet."
          description="Curators can add tags from the admin taxonomy manager."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tags.map((tag) => {
            const count = courseCounts.get(tag.id) ?? 0;
            return (
              <article
                key={tag.id}
                className="flex flex-col gap-2 rounded-[var(--radius)] border border-line bg-surface p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h2 dir="auto" className="font-en-display text-lg font-semibold text-ink">
                    {tag.label_en}
                  </h2>
                  <span className="rounded-full border border-line px-2 py-0.5 text-xs text-ink-muted">
                    {count} course{count === 1 ? '' : 's'}
                  </span>
                </div>
                {tag.label_ar && (
                  <p dir="rtl" lang="ar" className="font-ar-display text-base text-ink-muted">
                    {tag.label_ar}
                  </p>
                )}
                {tag.label_ml && (
                  <p dir="ltr" lang="ml" className="font-ml-display text-sm text-ink-muted">
                    {tag.label_ml}
                  </p>
                )}
                {tag.description && (
                  <p dir="auto" className="line-clamp-3 text-sm text-ink-muted">
                    {tag.description}
                  </p>
                )}
                <div className="mt-auto border-t border-line pt-3">
                  <Link
                    href={`/tags/${tag.slug}`}
                    className="text-sm font-medium text-green hover:underline"
                  >
                    View courses →
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
