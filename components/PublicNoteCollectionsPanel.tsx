'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { createClient } from '@/lib/supabase/client';
import { Link } from '@/lib/i18n/routing';
import { EmptyState } from '@/components/EmptyState';
import type { PublicNoteCollection } from '@/lib/types/database';

interface PublicNoteCollectionsPanelProps {
  courseId: string;
  initialCollections: PublicNoteCollection[];
}

export function PublicNoteCollectionsPanel({
  courseId,
  initialCollections,
}: PublicNoteCollectionsPanelProps) {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 250);
    return () => clearTimeout(timer);
  }, [query]);

  const { data: collections = [], isFetching } = useQuery<PublicNoteCollection[]>({
    queryKey: ['public-note-collections', courseId, debouncedQuery.trim()],
    queryFn: async () => {
      const term = debouncedQuery.trim();
      if (!term) return initialCollections;
      const supabase = createClient();
      const { data, error } = await supabase.rpc('search_public_note_collections', {
        q: term,
        p_course: courseId,
        p_limit: 20,
        p_offset: 0,
      });
      if (error) throw error;
      return (data as PublicNoteCollection[] | null) ?? [];
    },
    initialData: debouncedQuery.trim() ? undefined : initialCollections,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-en-display text-2xl font-semibold text-ink">Full Course Notes</h2>
          <p className="text-sm text-ink-muted">
            Complete timestamped note sets prepared by students and approved by curators.
          </p>
        </div>
        <label className="flex w-full max-w-sm flex-col gap-1 text-xs font-medium text-ink">
          Search title or description
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="e.g. complete fiqh notes"
            className="w-full rounded-lg border border-line bg-surface p-2 text-sm text-ink placeholder:text-ink-muted focus:border-gold focus:outline-none"
          />
        </label>
      </div>

      {isFetching && <p className="text-xs text-ink-muted">Searching…</p>}

      {collections.length === 0 ? (
        <EmptyState
          title={debouncedQuery.trim() ? 'No full note sets match that search.' : 'No full note sets yet.'}
          description={
            debouncedQuery.trim()
              ? 'Try a shorter or different title or description.'
              : 'Full note sets appear here after a student bundles their notes and a curator approves them.'
          }
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {collections.map((collection) => (
            <article
              key={collection.id}
              className="space-y-3 rounded-[var(--radius)] border border-line bg-surface p-4"
            >
              <div className="space-y-1">
                <Link
                  href={`/notes/collections/share/${collection.share_token}`}
                  className="font-en-display text-lg font-semibold text-ink hover:text-gold"
                >
                  {collection.title}
                </Link>
                <p dir="auto" className="text-sm text-ink-muted">
                  {collection.description}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                <span className="rounded-full bg-gold/15 px-2 py-0.5 font-medium text-gold">
                  {collection.note_count} note(s)
                </span>
                <span>By {collection.author_name}</span>
                <Link
                  href={`/notes/collections/share/${collection.share_token}`}
                  className="text-green hover:underline"
                >
                  Open full notes
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
