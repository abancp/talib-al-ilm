import { createClient } from '@/lib/supabase/server';
import { Link } from '@/lib/i18n/routing';
import { EmptyState } from '@/components/EmptyState';
import type { Scholar } from '@/lib/types/database';

export default async function ScholarsPage() {
  const supabase = await createClient();

  const [scholarsRes, coursesRes, linksRes] = await Promise.all([
    supabase.from('scholars').select('*').order('name_en'),
    supabase.from('courses').select('id').eq('status', 'published'),
    supabase.from('course_scholars').select('scholar_id, course_id'),
  ]);

  const scholars = (scholarsRes.data as Scholar[] | null) ?? [];
  const publishedIds = new Set(
    ((coursesRes.data as Pick<{ id: string }, 'id'>[] | null) ?? []).map((course) => course.id),
  );
  const courseCounts = new Map<string, number>();
  for (const link of (linksRes.data as Pick<{ scholar_id: string; course_id: string }, 'scholar_id' | 'course_id'>[] | null) ?? []) {
    if (!publishedIds.has(link.course_id)) continue;
    courseCounts.set(link.scholar_id, (courseCounts.get(link.scholar_id) ?? 0) + 1);
  }

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <p className="meta-label text-gold">Directory</p>
        <h1 className="font-en-display text-3xl font-semibold text-ink sm:text-4xl">Scholars</h1>
        <p className="max-w-2xl text-sm text-ink-muted">
          Teachers, explainers, authors, and translators whose lectures are organised on Talab
          al-Ilm.
        </p>
      </div>

      {scholars.length === 0 ? (
        <EmptyState
          title="No scholars listed yet."
          description="Curators can add scholars from the admin taxonomy manager."
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {scholars.map((scholar) => {
            const count = courseCounts.get(scholar.id) ?? 0;
            return (
              <article
                key={scholar.id}
                className="flex flex-col gap-3 rounded-[var(--radius)] border border-line bg-surface p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h2 dir="auto" className="font-en-display text-xl font-semibold text-ink">
                    {scholar.name_en}
                  </h2>
                  <span className="rounded-full border border-line px-2 py-0.5 text-xs text-ink-muted">
                    {count} course{count === 1 ? '' : 's'}
                  </span>
                </div>

                {scholar.name_ar && (
                  <p dir="rtl" lang="ar" className="font-ar-display text-lg text-ink-muted">
                    {scholar.name_ar}
                  </p>
                )}
                {scholar.name_ml && (
                  <p dir="ltr" lang="ml" className="font-ml-display text-base text-ink-muted">
                    {scholar.name_ml}
                  </p>
                )}

                {scholar.bio && (
                  <p dir="auto" className="line-clamp-3 text-sm text-ink-muted">
                    {scholar.bio}
                  </p>
                )}

                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-sm">
                  <Link
                    href={`/scholars/${scholar.slug}`}
                    className="font-medium text-green hover:underline"
                  >
                    View profile →
                  </Link>
                  {scholar.channel_url && (
                    <a
                      href={scholar.channel_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-ink-muted hover:text-ink"
                    >
                      YouTube channel ↗
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
