'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Markdown from 'react-markdown';
import { createClient } from '@/lib/supabase/client';
import { noteStateLabel, shareUrl, validatePublicDescription } from '@/lib/notes';
import {
  formatTimestamp,
  type Note,
  type NotePublicState,
  type NoteVisibility,
} from '@/lib/types/database';

type NotePatch = {
  body_md?: string;
  timestamp_sec?: number | null;
  visibility?: NoteVisibility;
  public_state?: NotePublicState;
  public_description?: string | null;
};

interface NotesPanelProps {
  courseId: string;
  itemId: string;
  userId: string;
  getCurrentTime: () => number;
  onSeek: (seconds: number) => void;
}

export function NotesPanel({
  courseId,
  itemId,
  userId,
  getCurrentTime,
  onSeek,
}: NotesPanelProps) {
  const queryClient = useQueryClient();
  const [bodyMd, setBodyMd] = useState('');
  const [capturedSec, setCapturedSec] = useState<number | null>(null);
  const [tab, setTab] = useState<'write' | 'preview'>('write');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [requestingId, setRequestingId] = useState<string | null>(null);
  const [requestDescription, setRequestDescription] = useState('');
  const [requestError, setRequestError] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const queryKey = ['notes', courseId, itemId];

  const { data: notes = [], isLoading } = useQuery<Note[]>({
    queryKey,
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('notes')
        .select('*')
        .eq('course_id', courseId)
        .eq('item_id', itemId)
        .eq('user_id', userId)
        .order('timestamp_sec', { ascending: true, nullsFirst: false })
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data as Note[]) ?? [];
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const trimmed = bodyMd.trim();
      if (!trimmed) throw new Error('Note cannot be empty.');
      if (trimmed.length > 10000) throw new Error('Note exceeds 10,000 characters.');

      const supabase = createClient();
      if (editingId) {
        const { error } = await supabase
          .from('notes')
          .update({ body_md: trimmed, timestamp_sec: capturedSec })
          .eq('id', editingId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('notes').insert({
          user_id: userId,
          course_id: courseId,
          item_id: itemId,
          timestamp_sec: capturedSec,
          body_md: trimmed,
          visibility: 'private',
        });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      setBodyMd('');
      setCapturedSec(null);
      setEditingId(null);
      setTab('write');
      setErrorMsg('');
      queryClient.invalidateQueries({ queryKey });
    },
    onError: (err) => {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save note.');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (noteId: string) => {
      const supabase = createClient();
      const { error } = await supabase.from('notes').delete().eq('id', noteId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: NotePatch }) => {
      const supabase = createClient();
      const { error } = await supabase.from('notes').update(patch).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
    },
    onError: (err) => {
      setRequestError(err instanceof Error ? err.message : 'Unable to update note.');
    },
  });

  function handleShareLink(note: Note) {
    setRequestError('');
    const next: NoteVisibility = note.visibility === 'link' ? 'private' : 'link';
    updateMutation.mutate({ id: note.id, patch: { visibility: next } });
  }

  async function handleCopyLink(note: Note) {
    try {
      await navigator.clipboard.writeText(shareUrl(note.share_token, window.location.origin));
      setCopiedId(note.id);
    } catch {
      setRequestError('Could not copy link. Check clipboard permissions.');
    }
  }

  function handleRequestPublic(note: Note) {
    const validationError = validatePublicDescription(requestDescription);
    if (validationError) {
      setRequestError(validationError);
      return;
    }
    setRequestError('');
    updateMutation.mutate(
      {
        id: note.id,
        patch: {
          public_state: 'requested',
          public_description: requestDescription.trim(),
        },
      },
      {
        onSuccess: () => {
          setRequestingId(null);
          setRequestDescription('');
        },
      },
    );
  }

  function handleCaptureTimestamp() {
    const sec = getCurrentTime();
    setCapturedSec(sec);
  }

  function startEdit(note: Note) {
    setEditingId(note.id);
    setBodyMd(note.body_md);
    setCapturedSec(note.timestamp_sec);
    setTab('write');
  }

  function cancelEdit() {
    setEditingId(null);
    setBodyMd('');
    setCapturedSec(null);
    setErrorMsg('');
  }

  return (
    <div className="flex flex-col gap-4 rounded-[var(--radius)] border border-line bg-surface p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-ink">Lesson Notes</h2>
        <div className="flex gap-1 text-xs">
          <button
            type="button"
            onClick={() => setTab('write')}
            className={`rounded px-2 py-1 ${tab === 'write' ? 'bg-green text-surface' : 'text-ink-muted'}`}
          >
            Write
          </button>
          <button
            type="button"
            onClick={() => setTab('preview')}
            className={`rounded px-2 py-1 ${tab === 'preview' ? 'bg-green text-surface' : 'text-ink-muted'}`}
          >
            Preview
          </button>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          saveMutation.mutate();
        }}
        className="space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleCaptureTimestamp}
            className="rounded-lg border border-line bg-bg px-2.5 py-1 text-xs text-ink hover:border-gold"
          >
            {capturedSec !== null
              ? `Timestamp: ${formatTimestamp(capturedSec)} (refresh)`
              : '+ Capture timestamp'}
          </button>
          {capturedSec !== null && (
            <button
              type="button"
              onClick={() => setCapturedSec(null)}
              className="text-xs text-ink-muted hover:text-ink"
            >
              Clear
            </button>
          )}
        </div>

        {tab === 'write' ? (
          <textarea
            rows={4}
            maxLength={10000}
            dir="auto"
            value={bodyMd}
            onChange={(e) => setBodyMd(e.target.value)}
            placeholder="Write study notes in Markdown (English, Malayalam, Arabic supported)…"
            className="w-full rounded-lg border border-line bg-bg p-3 text-sm text-ink placeholder:text-ink-muted focus:border-gold focus:outline-none"
          />
        ) : (
          <div
            dir="auto"
            className="min-h-24 rounded-lg border border-line bg-bg p-3 text-sm text-ink prose-sm"
          >
            {bodyMd.trim() ? (
              <Markdown>{bodyMd}</Markdown>
            ) : (
              <span className="text-ink-muted">Nothing to preview.</span>
            )}
          </div>
        )}

        {errorMsg && <p className="text-xs text-red-600 dark:text-red-400">{errorMsg}</p>}
        {requestError && !requestingId && (
          <p className="text-xs text-red-600 dark:text-red-400">{requestError}</p>
        )}

        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-ink-muted">{bodyMd.length}/10000</span>
          <div className="flex items-center gap-2">
            {editingId && (
              <button
                type="button"
                onClick={cancelEdit}
                className="rounded-lg border border-line px-3 py-1.5 text-xs text-ink-muted"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={saveMutation.isPending || !bodyMd.trim()}
              className="rounded-lg bg-green px-3.5 py-1.5 text-xs font-medium text-surface disabled:opacity-50"
            >
              {saveMutation.isPending
                ? 'Saving…'
                : editingId
                  ? 'Update Note'
                  : 'Save Note'}
            </button>
          </div>
        </div>
      </form>

      <div className="space-y-3 border-t border-line pt-3">
        {isLoading ? (
          <p className="text-xs text-ink-muted">Loading notes…</p>
        ) : notes.length === 0 ? (
          <p className="text-xs text-ink-muted">No notes for this lesson yet.</p>
        ) : (
          notes.map((note) => {
            const isPublished = note.public_state === 'published';
            const isRequested = note.public_state === 'requested';
            const stateLabel =
              note.visibility === 'link' && note.public_state === 'none'
                ? 'Link shared'
                : noteStateLabel(note.public_state);

            return (
              <article
                key={note.id}
                className="space-y-2 rounded-lg border border-line bg-bg p-3 text-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  {note.timestamp_sec !== null ? (
                    <button
                      type="button"
                      onClick={() => onSeek(note.timestamp_sec!)}
                      className="rounded bg-gold/15 px-2 py-0.5 text-xs font-medium text-gold hover:bg-gold/25"
                    >
                      {formatTimestamp(note.timestamp_sec)}
                    </button>
                  ) : (
                    <span className="text-xs text-ink-muted">General note</span>
                  )}
                  <div className="flex items-center gap-2 text-xs text-ink-muted">
                    {!isPublished && (
                      <button
                        type="button"
                        onClick={() => startEdit(note)}
                        className="hover:text-ink"
                      >
                        Edit
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteMutation.mutate(note.id)}
                      className="hover:text-red-500"
                    >
                      Delete
                    </button>
                  </div>
                </div>
                <div dir="auto" className="text-sm text-ink break-words">
                  <Markdown>{note.body_md}</Markdown>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-line pt-2 text-xs">
                  <span className="rounded-full border border-line px-2 py-0.5 text-ink-muted">
                    {stateLabel}
                  </span>
                  {!isPublished && (
                    <>
                      <button
                        type="button"
                        disabled={updateMutation.isPending}
                        onClick={() => handleShareLink(note)}
                        className="text-green hover:underline disabled:opacity-50"
                      >
                        {note.visibility === 'link' ? 'Make private' : 'Share link'}
                      </button>
                      {note.visibility === 'link' && (
                        <button
                          type="button"
                          onClick={() => void handleCopyLink(note)}
                          className="text-ink-muted hover:text-ink"
                        >
                          {copiedId === note.id ? 'Copied' : 'Copy link'}
                        </button>
                      )}
                      {!isRequested && (
                        <button
                          type="button"
                          onClick={() => {
                            setRequestingId(note.id);
                            setRequestDescription(note.public_description ?? '');
                            setRequestError('');
                          }}
                          className="text-gold hover:underline"
                        >
                          {note.public_state === 'rejected' ? 'Request again' : 'Request public'}
                        </button>
                      )}
                    </>
                  )}
                  {isRequested && <span className="text-ink-muted">Awaiting curator review</span>}
                  {isPublished && note.public_description && (
                    <span dir="auto" className="text-ink-muted">
                      {note.public_description}
                    </span>
                  )}
                  {note.public_state === 'rejected' && note.review_note && (
                    <span dir="auto" className="text-ink-muted">
                      Feedback: {note.review_note}
                    </span>
                  )}
                </div>

                {requestingId === note.id && (
                  <div className="space-y-2 rounded-lg border border-line bg-bg p-2">
                    <label
                      htmlFor={`public-description-${note.id}`}
                      className="block text-xs font-medium text-ink"
                    >
                      What kind of notes are these?
                    </label>
                    <input
                      id={`public-description-${note.id}`}
                      maxLength={160}
                      value={requestDescription}
                      onChange={(event) => setRequestDescription(event.target.value)}
                      placeholder="e.g. Concept summary with Arabic terms"
                      className="w-full rounded-lg border border-line bg-surface p-2 text-xs text-ink placeholder:text-ink-muted focus:border-gold focus:outline-none"
                    />
                    {requestError && (
                      <p className="text-xs text-red-600 dark:text-red-400">{requestError}</p>
                    )}
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={updateMutation.isPending}
                        onClick={() => handleRequestPublic(note)}
                        className="rounded-lg bg-green px-3 py-1.5 text-xs font-medium text-surface disabled:opacity-50"
                      >
                        Send request
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRequestingId(null);
                          setRequestDescription('');
                          setRequestError('');
                        }}
                        className="rounded-lg border border-line px-3 py-1.5 text-xs text-ink-muted"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
