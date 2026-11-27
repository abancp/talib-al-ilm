'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/client';
import { noteStateLabel } from '@/lib/notes';
import { formatTimestamp, type NoteCollection, type NotePublicState } from '@/lib/types/database';

interface FullNotesPanelProps {
  courseId: string;
  courseSlug: string;
  userId: string;
}

interface OwnNote {
  id: string;
  body_md: string;
  timestamp_sec: number | null;
  public_state: NotePublicState;
}

const collectionSchema = z.object({
  title: z.string().trim().min(3, 'Give the set a title (at least 3 characters).').max(120),
  description: z
    .string()
    .trim()
    .min(3, 'Add a short description (at least 3 characters).')
    .max(160, 'Keep the description under 160 characters.'),
});

const inputClass =
  'w-full rounded-lg border border-line bg-surface p-2 text-sm text-ink placeholder:text-ink-muted focus:border-gold focus:outline-none';

export function FullNotesPanel({ courseId, userId }: FullNotesPanelProps) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);
  const [copiedId, setCopiedId] = useState('');

  const notesKey = ['full-notes-source', courseId];
  const collectionsKey = ['full-notes-collections', courseId];

  const { data: notes = [] } = useQuery<OwnNote[]>({
    queryKey: notesKey,
    queryFn: async () => {
      const supabase = createClient();
      const { data, error: queryError } = await supabase
        .from('notes')
        .select('id, body_md, timestamp_sec, public_state')
        .eq('course_id', courseId)
        .order('created_at', { ascending: true });
      if (queryError) throw queryError;
      return (data as OwnNote[] | null) ?? [];
    },
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });

  const { data: collections = [] } = useQuery<NoteCollection[]>({
    queryKey: collectionsKey,
    queryFn: async () => {
      const supabase = createClient();
      const { data, error: queryError } = await supabase
        .from('note_collections')
        .select('*, note_collection_items(note_id, position)')
        .eq('course_id', courseId)
        .order('created_at', { ascending: false });
      if (queryError) throw queryError;
      return (data as NoteCollection[] | null) ?? [];
    },
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });

  async function saveCollection(state: 'none' | 'requested') {
    setError('');
    setSuccess('');
    const parsed = collectionSchema.safeParse({ title, description });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Check the form and try again.');
      return;
    }
    if (selectedIds.length === 0) {
      setError('Select at least one note to include.');
      return;
    }

    setBusy(true);
    try {
      const supabase = createClient();
      const { data: created, error: insertError } = await supabase
        .from('note_collections')
        .insert({
          user_id: userId,
          course_id: courseId,
          title: parsed.data.title,
          description: parsed.data.description,
          state,
        })
        .select('id')
        .single();
      if (insertError) throw insertError;

      const { error: itemsError } = await supabase.from('note_collection_items').insert(
        selectedIds.map((noteId, position) => ({
          collection_id: (created as { id: string }).id,
          note_id: noteId,
          position,
        })),
      );
      if (itemsError) throw itemsError;

      setTitle('');
      setDescription('');
      setSelectedIds([]);
      setSuccess(
        state === 'requested'
          ? 'Full notes sent to curators for review.'
          : 'Full notes saved as a draft.',
      );
      await queryClient.invalidateQueries({ queryKey: collectionsKey });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save full notes.');
    } finally {
      setBusy(false);
    }
  }

  async function updateState(collection: NoteCollection, state: 'none' | 'requested') {
    setError('');
    setBusy(true);
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase
        .from('note_collections')
        .update({ state })
        .eq('id', collection.id);
      if (updateError) throw updateError;
      setSuccess(state === 'requested' ? 'Request sent.' : 'Request withdrawn.');
      await queryClient.invalidateQueries({ queryKey: collectionsKey });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update request.');
    } finally {
      setBusy(false);
    }
  }

  async function deleteCollection(collection: NoteCollection) {
    setError('');
    setBusy(true);
    try {
      const supabase = createClient();
      const { error: deleteError } = await supabase
        .from('note_collections')
        .delete()
        .eq('id', collection.id);
      if (deleteError) throw deleteError;
      await queryClient.invalidateQueries({ queryKey: collectionsKey });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete full notes.');
    } finally {
      setBusy(false);
    }
  }

  async function copyLink(collection: NoteCollection) {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/notes/collections/share/${collection.share_token}`,
      );
      setCopiedId(collection.id);
    } catch {
      setError('Could not copy link. Check clipboard permissions.');
    }
  }

  function toggleNote(noteId: string) {
    setSelectedIds((previous) =>
      previous.includes(noteId) ? previous.filter((id) => id !== noteId) : [...previous, noteId],
    );
  }

  return (
    <section className="space-y-4 border-t border-line pt-5">
      <div className="space-y-1">
        <h2 className="text-sm font-semibold text-ink">Full Course Notes</h2>
        <p className="text-xs text-ink-muted">
          Bundle your timestamped notes into one set, share it by link, or request that curators
          publish it for other students.
        </p>
      </div>

      {notes.length === 0 ? (
        <p className="text-xs text-ink-muted">
          Write a few lesson notes first — then you can bundle them here.
        </p>
      ) : (
        <div className="space-y-3 rounded-lg border border-line bg-bg p-3">
          <label className="block space-y-1 text-xs font-medium text-ink">
            Set title
            <input
              value={title}
              maxLength={120}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. Complete notes: fiqh of prayer"
              className={inputClass}
            />
          </label>
          <label className="block space-y-1 text-xs font-medium text-ink">
            Short description
            <textarea
              value={description}
              maxLength={160}
              rows={2}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="e.g. Timestamped summaries with Arabic terms"
              className={inputClass}
            />
          </label>
          <fieldset className="space-y-2">
            <legend className="text-xs font-medium text-ink">Include notes</legend>
            <div className="max-h-52 space-y-2 overflow-y-auto pr-1 themed-scrollbar">
              {notes.map((note) => (
                <label
                  key={note.id}
                  className="flex cursor-pointer items-start gap-2 rounded-lg border border-line bg-surface p-2 text-xs"
                >
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(note.id)}
                    onChange={() => toggleNote(note.id)}
                    className="mt-0.5 accent-green"
                  />
                  <span className="min-w-0 space-y-0.5">
                    <span className="block font-medium text-ink">
                      {note.timestamp_sec !== null ? formatTimestamp(note.timestamp_sec) : 'General note'}
                    </span>
                    <span dir="auto" className="block text-ink-muted line-clamp-2">
                      {note.body_md}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void saveCollection('none')}
              className="rounded-lg border border-line px-3 py-1.5 text-xs text-ink-muted disabled:opacity-50"
            >
              Save draft
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void saveCollection('requested')}
              className="rounded-lg bg-green px-3 py-1.5 text-xs font-medium text-surface disabled:opacity-50"
            >
              Save &amp; request public
            </button>
          </div>
        </div>
      )}

      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
      {success && <p className="text-xs text-green">{success}</p>}

      {collections.length > 0 && (
        <div className="space-y-3">
          <p className="text-xs font-medium text-ink">Your full-note sets</p>
          {collections.map((collection) => (
            <article
              key={collection.id}
              className="space-y-2 rounded-lg border border-line bg-bg p-3 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span dir="auto" className="text-sm font-medium text-ink">
                  {collection.title}
                </span>
                <span className="rounded-full border border-line px-2 py-0.5 text-ink-muted">
                  {noteStateLabel(collection.state)}
                </span>
              </div>
              <p dir="auto" className="text-ink-muted">
                {collection.description} · {collection.note_collection_items?.length ?? 0} note(s)
              </p>
              {collection.review_note && (
                <p dir="auto" className="text-ink-muted">
                  Feedback: {collection.review_note}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void copyLink(collection)}
                  className={copiedId === collection.id ? 'text-gold' : 'text-ink-muted hover:text-ink'}
                >
                  {copiedId === collection.id ? 'Copied' : 'Copy link'}
                </button>
                {collection.state === 'none' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void updateState(collection, 'requested')}
                    className="text-gold hover:underline disabled:opacity-50"
                  >
                    Request public
                  </button>
                )}
                {collection.state === 'requested' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void updateState(collection, 'none')}
                    className="text-ink-muted hover:text-ink disabled:opacity-50"
                  >
                    Withdraw request
                  </button>
                )}
                {collection.state !== 'published' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void deleteCollection(collection)}
                    className="text-red-600 hover:underline disabled:opacity-50 dark:text-red-400"
                  >
                    Delete
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
