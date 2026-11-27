import Markdown from 'react-markdown';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { Link } from '@/lib/i18n/routing';
import { formatTimestamp, type SharedNoteCollectionRow } from '@/lib/types/database';

export default async function SharedNoteCollectionPage({
  params,
}: {
  params: Promise<{ locale: string; token: string }>;
}) {
  const { token } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(token)) notFound();

  const supabase = await createClient();
  const { data } = await supabase.rpc('get_shared_note_collection', { p_token: token });
  const rows = ((data as SharedNoteCollectionRow[] | null) ?? []).filter((row) => row.note_id);
  if (rows.length === 0) notFound();

  const first = rows[0];
  const isPublished = first.state === 'published';

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="space-y-2">
        <p className="meta-label text-gold">Full Course Notes</p>
        <h1 className="font-en-display text-3xl font-semibold text-ink sm:text-4xl">{first.title}</h1>
        <p dir="auto" className="text-sm text-ink-muted">
          {first.description}
        </p>
        <p className="text-sm text-ink-muted">
          By <strong className="font-medium text-ink">{first.author_name}</strong> ·{' '}
          <Link href={`/courses/${first.course_slug}`} className="text-green hover:underline">
            {first.course_title}
          </Link>
        </p>
        {!isPublished && (
          <p className="rounded-lg border border-gold/30 bg-gold/10 p-3 text-xs text-ink-muted">
            This set is shared by the student and has not been approved by a curator yet.
          </p>
        )}
      </div>

      <div className="space-y-4">
        {rows.map((row) => (
          <article
            key={row.note_id}
            className="space-y-3 rounded-[var(--radius)] border border-line bg-surface p-5"
          >
            <div className="flex flex-wrap items-center gap-3 text-xs text-ink-muted">
              {row.timestamp_sec !== null && (
                <span className="rounded-full bg-gold/15 px-2.5 py-1 font-medium text-gold">
                  {formatTimestamp(row.timestamp_sec)}
                </span>
              )}
              <span>Note {row.position !== null ? row.position + 1 : ''}</span>
            </div>
            <div dir="auto" className="text-sm text-ink prose-sm max-w-none break-words">
              <Markdown>{row.body_md ?? ''}</Markdown>
            </div>
          </article>
        ))}
      </div>

      <p className="text-xs text-ink-muted">
        Notes are the work of the named student. Talab al-Ilm organizes study resources and does not
        issue religious rulings.
      </p>
    </div>
  );
}
