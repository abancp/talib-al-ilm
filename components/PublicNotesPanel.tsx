'use client';

import { useEffect, useState } from 'react';
import Markdown from 'react-markdown';
import { useQuery } from '@tanstack/react-query';
import { createClient } from '@/lib/supabase/client';
import { Link } from '@/lib/i18n/routing';
import { BookmarkButton } from '@/components/BookmarkButton';
import { EmptyState } from '@/components/EmptyState';
import { formatTimestamp, type PublicNote } from '@/lib/types/database';

interface PublicNotesPanelProps {
  courseId: string;
  initialNotes: PublicNote[];
  savedNoteIds: string[];
  canBookmark: boolean;
}

export function PublicNotesPanel({
  courseId,
  initialNotes,
  savedNoteIds,
  canBookmark,
}: PublicNotesPanelProps) {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 250);
    return () => clearTimeout(timer);
  }, [query]);

  const { data: notes = [], isFetching } = useQuery<PublicNote[]>({
    queryKey: ['public-notes', courseId, debouncedQuery.trim()],
    queryFn: async () => {
      const term = debouncedQuery.trim();
      if (!term) return initialNotes;
      const supabase = createClient();
      const { data, error } = await supabase.rpc('search_public_notes', {
        q: term,
        p_course: courseId,
        p_limit: 50,
        p_offset: 0,
      });
      if (error) throw error;
      return (data as PublicNote[] | null) ?? [];
    },
    initialData: debouncedQuery.trim() ? undefined : initialNotes,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-en-display text-2xl font-semibold text-ink">Public Notes</h2>
          <p className="text-sm text-ink-muted">
            Student notes approved by a curator. Search by the short description.
          </p>
        </div>
        <label className="flex w-full max-w-sm flex-col gap-1 text-xs font-medium text-ink">
          Search descriptions
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="e.g. grammar summary"
            className="w-full rounded-lg border border-line bg-surface p-2 text-sm text-ink placeholder:text-ink-muted focus:border-gold focus:outline-none"
          />
        </label>
      </div>

      {isFetching && <p className="text-xs text-ink-muted">Searching…</p>}

      {notes.length === 0 ? (
        <EmptyState
          title={debouncedQuery.trim() ? 'No notes match that description.' : 'No public notes yet.'}
          description={
            debouncedQuery.trim()
              ? 'Try a shorter or different description.'
              : 'Notes appear here after a student requests public sharing and a curator approves it.'
          }
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {notes.map((note) => (
            <article
              key={note.id}
              className="space-y-3 rounded-[var(--radius)] border border-line bg-surface p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span dir="auto" className="text-sm font-semibold text-ink">
                  {note.public_description ?? 'Study note'}
                </span>
                <span className="text-xs text-ink-muted">{note.author_name}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                {note.timestamp_sec !== null && (
                  <span className="rounded-full bg-gold/15 px-2 py-0.5 font-medium text-gold">
                    {formatTimestamp(note.timestamp_sec)}
                  </span>
                )}
                {note.item_id && (
                  <Link
                    href={`/learn/${note.course_slug}?item=${note.item_id}`}
                    className="text-green hover:underline"
                  >
                    Open lesson
                  </Link>
                )}
                {canBookmark && (
                  <BookmarkButton
                    targetType="note"
                    targetId={note.id}
                    initialSaved={savedNoteIds.includes(note.id)}
                    compact
                  />
                )}
              </div>
              <div dir="auto" className="text-sm text-ink prose-sm max-w-none break-words">
                <Markdown>{note.body_md}</Markdown>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
