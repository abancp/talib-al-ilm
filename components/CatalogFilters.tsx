'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { usePathname, useRouter } from '@/lib/i18n/routing';
import { primaryButton } from '@/lib/ui';
import { SearchIcon } from '@/components/Icons';
import { LEVEL_LABELS, type CourseLevel, type Subject, type Tag } from '@/lib/types/database';

interface CatalogFiltersProps {
  subjects: Subject[];
  tags: Tag[];
}

export function CatalogFilters({ subjects, tags }: CatalogFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [query, setQuery] = useState(searchParams.get('q') ?? '');

  function updateParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname);
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    updateParam('q', query.trim());
  }

  return (
    <div className="space-y-4 rounded-[var(--radius)] border border-line bg-surface p-4 sm:p-5">
      <form onSubmit={handleSearchSubmit} className="flex flex-col gap-2 sm:flex-row">
        <input
          type="search"
          dir="auto"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search courses, scholars, or kitabs (English, Malayalam, Arabic)…"
          className="min-w-0 flex-1 rounded-xl border border-line bg-bg px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-gold focus:outline-none"
        />
        <button type="submit" className={`${primaryButton} shrink-0 justify-center py-2.5`}>
          <SearchIcon className="h-4 w-4" />
          Search
        </button>
      </form>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <select
          aria-label="Filter by subject"
          value={searchParams.get('subject') ?? ''}
          onChange={(e) => updateParam('subject', e.target.value)}
          className="rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink"
        >
          <option value="">All Subjects</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name_en}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by level"
          value={searchParams.get('level') ?? ''}
          onChange={(e) => updateParam('level', e.target.value)}
          className="rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink"
        >
          <option value="">All Levels</option>
          {(Object.keys(LEVEL_LABELS) as CourseLevel[]).map((lvl) => (
            <option key={lvl} value={lvl}>
              {LEVEL_LABELS[lvl]}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by language"
          value={searchParams.get('language') ?? ''}
          onChange={(e) => updateParam('language', e.target.value)}
          className="rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink"
        >
          <option value="">All Languages</option>
          <option value="ml">Malayalam</option>
          <option value="en">English</option>
          <option value="ar">Arabic</option>
        </select>

        <select
          aria-label="Filter by tag"
          value={searchParams.get('tag') ?? ''}
          onChange={(e) => updateParam('tag', e.target.value)}
          className="rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink"
        >
          <option value="">All Tags</option>
          {tags.map((tag) => (
            <option key={tag.id} value={tag.id}>
              {tag.label_en}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
