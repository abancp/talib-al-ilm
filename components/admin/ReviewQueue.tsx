'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import {
  NOTE_PUBLIC_STATE_LABELS,
  REPORT_TYPE_LABELS,
  REQUEST_STATUS_LABELS,
  type NotePublicState,
  type RequestStatus,
} from '@/lib/types/database';

interface ReviewNote {
  id: string;
  body_md: string;
  public_state: NotePublicState;
  public_description: string | null;
  review_note: string | null;
  created_at: string;
  courses: { title: string } | null;
  profiles: { display_name: string } | null;
}

interface ReviewCollection {
  id: string;
  title: string;
  description: string;
  state: NotePublicState;
  review_note: string | null;
  created_at: string;
  profiles: { display_name: string } | null;
  courses: { title: string } | null;
  note_collection_items: { note_id: string }[] | null;
}

interface ReviewSuggestion {
  id: string;
  playlist_url: string;
  note: string | null;
  status: RequestStatus;
  created_at: string;
  profiles: { display_name: string } | null;
}

interface ReviewReport {
  id: string;
  type: keyof typeof REPORT_TYPE_LABELS;
  message: string | null;
  status: RequestStatus;
  created_at: string;
  profiles: { display_name: string } | null;
  courses: { title: string } | null;
  course_items: { title: string } | null;
}

interface ReviewQueueProps {
  notes: ReviewNote[];
  collections: ReviewCollection[];
  suggestions: ReviewSuggestion[];
  reports: ReviewReport[];
  curatorId: string;
}

type Tab = 'notes' | 'collections' | 'suggestions' | 'reports';

function currentTimestamp(): string {
  return new Date().toISOString();
}

const tabClass = (active: boolean) =>
  `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
    active
      ? 'bg-green text-surface'
      : 'border border-line bg-surface text-ink-muted hover:border-gold hover:text-ink'
  }`;

export function ReviewQueue({
  notes,
  collections,
  suggestions,
  reports,
  curatorId,
}: ReviewQueueProps) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('notes');
  const [reviewDrafts, setReviewDrafts] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  async function updateRow(
    table: 'notes' | 'note_collections' | 'suggestions' | 'reports',
    id: string,
    patch: Record<string, unknown>,
  ) {
    setError('');
    setBusyId(id);
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.from(table).update(patch).eq('id', id);
      if (updateError) throw updateError;
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update review state.');
    } finally {
      setBusyId('');
    }
  }

  return (
    <div className="space-y-6">
      <nav aria-label="Review queues" className="flex flex-wrap gap-2 border-b border-line pb-4">
        <button type="button" onClick={() => setTab('notes')} className={tabClass(tab === 'notes')}>
          Public notes ({notes.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('collections')}
          className={tabClass(tab === 'collections')}
        >
          Full note sets ({collections.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('suggestions')}
          className={tabClass(tab === 'suggestions')}
        >
          Suggestions ({suggestions.length})
        </button>
        <button type="button" onClick={() => setTab('reports')} className={tabClass(tab === 'reports')}>
          Reports ({reports.length})
        </button>
      </nav>

      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

      {tab === 'notes' && (
        <div className="space-y-4">
          {notes.length === 0 ? (
            <p className="text-sm text-ink-muted">No note requests to review.</p>
          ) : (
            notes.map((note) => (
              <article
                key={note.id}
                className="space-y-3 rounded-[var(--radius)] border border-line bg-surface p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-1">
                    <p dir="auto" className="text-sm font-semibold text-ink">
                      {note.public_description ?? 'Untitled note'}
                    </p>
                    <p className="text-xs text-ink-muted">
                      {note.profiles?.display_name ?? 'Student'} ·{' '}
                      {note.courses?.title ?? 'Unknown course'} · {NOTE_PUBLIC_STATE_LABELS[note.public_state]}
                    </p>
                  </div>
                  <span className="text-xs text-ink-muted">{note.created_at.slice(0, 10)}</span>
                </div>
                <div dir="auto" className="text-sm text-ink-muted break-words">
                  {note.body_md.slice(0, 300)}
                </div>
                {note.review_note && (
                  <p dir="auto" className="text-xs text-ink-muted">
                    Previous feedback: {note.review_note}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    value={reviewDrafts[note.id] ?? note.review_note ?? ''}
                    onChange={(event) =>
                      setReviewDrafts((previous) => ({ ...previous, [note.id]: event.target.value }))
                    }
                    maxLength={300}
                    placeholder="Optional feedback for the student"
                    className="min-w-52 flex-1 rounded-lg border border-line bg-bg p-2 text-xs text-ink placeholder:text-ink-muted focus:border-gold focus:outline-none"
                  />
                  {note.public_state !== 'published' ? (
                    <>
                      <button
                        type="button"
                        disabled={busyId === note.id}
                        onClick={() =>
                          void updateRow('notes', note.id, {
                            public_state: 'published',
                            visibility: 'public',
                            reviewed_by: curatorId,
                            reviewed_at: currentTimestamp(),
                            review_note: null,
                          })
                        }
                        className="rounded-lg bg-green px-3 py-1.5 text-xs font-medium text-surface disabled:opacity-50"
                      >
                        Publish
                      </button>
                      <button
                        type="button"
                        disabled={busyId === note.id}
                        onClick={() =>
                          void updateRow('notes', note.id, {
                            public_state: 'rejected',
                            visibility: 'private',
                            reviewed_by: curatorId,
                            reviewed_at: currentTimestamp(),
                            review_note: reviewDrafts[note.id]?.trim() || null,
                          })
                        }
                        className="rounded-lg border border-line px-3 py-1.5 text-xs text-ink-muted disabled:opacity-50"
                      >
                        Reject
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={busyId === note.id}
                      onClick={() =>
                        void updateRow('notes', note.id, {
                          public_state: 'none',
                          visibility: 'private',
                          reviewed_by: curatorId,
                          reviewed_at: currentTimestamp(),
                          review_note: null,
                        })
                      }
                      className="rounded-lg border border-line px-3 py-1.5 text-xs text-ink-muted disabled:opacity-50"
                    >
                      Unpublish
                    </button>
                  )}
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {tab === 'collections' && (
        <div className="space-y-4">
          {collections.length === 0 ? (
            <p className="text-sm text-ink-muted">No full note set requests to review.</p>
          ) : (
            collections.map((collection) => (
              <article
                key={collection.id}
                className="space-y-3 rounded-[var(--radius)] border border-line bg-surface p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-1">
                    <p dir="auto" className="text-sm font-semibold text-ink">
                      {collection.title}
                    </p>
                    <p className="text-xs text-ink-muted">
                      {collection.profiles?.display_name ?? 'Student'} ·{' '}
                      {collection.courses?.title ?? 'Unknown course'} ·{' '}
                      {collection.note_collection_items?.length ?? 0} note(s) ·{' '}
                      {NOTE_PUBLIC_STATE_LABELS[collection.state]}
                    </p>
                  </div>
                  <span className="text-xs text-ink-muted">{collection.created_at.slice(0, 10)}</span>
                </div>
                <p dir="auto" className="text-sm text-ink-muted">
                  {collection.description}
                </p>
                {collection.review_note && (
                  <p dir="auto" className="text-xs text-ink-muted">
                    Previous feedback: {collection.review_note}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    value={reviewDrafts[`collection-${collection.id}`] ?? collection.review_note ?? ''}
                    onChange={(event) =>
                      setReviewDrafts((previous) => ({
                        ...previous,
                        [`collection-${collection.id}`]: event.target.value,
                      }))
                    }
                    maxLength={300}
                    placeholder="Optional feedback for the student"
                    className="min-w-52 flex-1 rounded-lg border border-line bg-bg p-2 text-xs text-ink placeholder:text-ink-muted focus:border-gold focus:outline-none"
                  />
                  {collection.state !== 'published' ? (
                    <>
                      <button
                        type="button"
                        disabled={busyId === collection.id}
                        onClick={() =>
                          void updateRow('note_collections', collection.id, {
                            state: 'published',
                            reviewed_by: curatorId,
                            reviewed_at: currentTimestamp(),
                            review_note: null,
                          })
                        }
                        className="rounded-lg bg-green px-3 py-1.5 text-xs font-medium text-surface disabled:opacity-50"
                      >
                        Publish
                      </button>
                      <button
                        type="button"
                        disabled={busyId === collection.id}
                        onClick={() =>
                          void updateRow('note_collections', collection.id, {
                            state: 'rejected',
                            reviewed_by: curatorId,
                            reviewed_at: currentTimestamp(),
                            review_note:
                              reviewDrafts[`collection-${collection.id}`]?.trim() || null,
                          })
                        }
                        className="rounded-lg border border-line px-3 py-1.5 text-xs text-ink-muted disabled:opacity-50"
                      >
                        Reject
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={busyId === collection.id}
                      onClick={() =>
                        void updateRow('note_collections', collection.id, {
                          state: 'none',
                          reviewed_by: curatorId,
                          reviewed_at: currentTimestamp(),
                          review_note: null,
                        })
                      }
                      className="rounded-lg border border-line px-3 py-1.5 text-xs text-ink-muted disabled:opacity-50"
                    >
                      Unpublish
                    </button>
                  )}
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {tab === 'suggestions' && (
        <div className="space-y-3">
          {suggestions.length === 0 ? (
            <p className="text-sm text-ink-muted">No playlist suggestions yet.</p>
          ) : (
            suggestions.map((suggestion) => (
              <article
                key={suggestion.id}
                className="space-y-2 rounded-[var(--radius)] border border-line bg-surface p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <a
                    href={suggestion.playlist_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-medium text-green hover:underline"
                  >
                    {suggestion.playlist_url}
                  </a>
                  <span className="text-xs text-ink-muted">
                    {REQUEST_STATUS_LABELS[suggestion.status]} · {suggestion.created_at.slice(0, 10)}
                  </span>
                </div>
                <p className="text-xs text-ink-muted">
                  {suggestion.profiles?.display_name ?? 'Student'}
                  {suggestion.note ? ` · ${suggestion.note}` : ''}
                </p>
                <div className="flex flex-wrap gap-2">
                  {(['accepted', 'rejected', 'resolved'] as RequestStatus[]).map((status) => (
                    <button
                      key={status}
                      type="button"
                      disabled={busyId === suggestion.id}
                      onClick={() => void updateRow('suggestions', suggestion.id, { status })}
                      className="rounded-lg border border-line px-3 py-1.5 text-xs text-ink-muted hover:border-gold disabled:opacity-50"
                    >
                      Mark {REQUEST_STATUS_LABELS[status]}
                    </button>
                  ))}
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {tab === 'reports' && (
        <div className="space-y-3">
          {reports.length === 0 ? (
            <p className="text-sm text-ink-muted">No problem reports yet.</p>
          ) : (
            reports.map((report) => (
              <article
                key={report.id}
                className="space-y-2 rounded-[var(--radius)] border border-line bg-surface p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-ink">{REPORT_TYPE_LABELS[report.type]}</p>
                  <span className="text-xs text-ink-muted">
                    {REQUEST_STATUS_LABELS[report.status]} · {report.created_at.slice(0, 10)}
                  </span>
                </div>
                <p className="text-xs text-ink-muted">
                  {report.courses?.title ?? 'Unknown course'}
                  {report.course_items ? ` · ${report.course_items.title}` : ''} ·{' '}
                  {report.profiles?.display_name ?? 'Student'}
                </p>
                {report.message && <p dir="auto" className="text-sm text-ink">{report.message}</p>}
                <div className="flex flex-wrap gap-2">
                  {(['accepted', 'rejected', 'resolved'] as RequestStatus[]).map((status) => (
                    <button
                      key={status}
                      type="button"
                      disabled={busyId === report.id}
                      onClick={() => void updateRow('reports', report.id, { status })}
                      className="rounded-lg border border-line px-3 py-1.5 text-xs text-ink-muted hover:border-gold disabled:opacity-50"
                    >
                      Mark {REQUEST_STATUS_LABELS[status]}
                    </button>
                  ))}
                </div>
              </article>
            ))
          )}
        </div>
      )}
    </div>
  );
}
