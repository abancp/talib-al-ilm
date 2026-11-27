import Markdown from 'react-markdown';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { Link } from '@/lib/i18n/routing';
import { formatTimestamp } from '@/lib/types/database';

interface SharedNote {
  id: string;
  course_id: string;
  item_id: string | null;
  timestamp_sec: number | null;
  body_md: string;
  public_description: string | null;
  author_name: string;
  course_slug: string;
  course_title: string;
  created_at: string;
}

export default async function SharedNotePage({
  params,
}: {
  params: Promise<{ locale: string; token: string }>;
}) {
  const { token } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(token)) notFound();

  const supabase = await createClient();
  const { data } = await supabase.rpc('get_shared_note', { p_token: token });
  const note = ((data as SharedNote[] | null) ?? [])[0];
  if (!note) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="space-y-2">
        <p className="meta-label text-gold">Shared Study Note</p>
        <h1 className="font-en-display text-3xl font-semibold text-ink sm:text-4xl">
          {note.public_description ?? 'Lesson note'}
        </h1>
        <p className="text-sm text-ink-muted">
          By <strong className="font-medium text-ink">{note.author_name}</strong> ·{' '}
          <Link href={`/courses/${note.course_slug}`} className="text-green hover:underline">
            {note.course_title}
          </Link>
        </p>
      </div>

      <article className="space-y-4 rounded-[var(--radius)] border border-line bg-surface p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-3 text-xs text-ink-muted">
          {note.timestamp_sec !== null && (
            <span className="rounded-full bg-gold/15 px-2.5 py-1 font-medium text-gold">
              {formatTimestamp(note.timestamp_sec)}
            </span>
          )}
          <span>
            Shared{' '}
            {new Date(note.created_at).toLocaleDateString('en', {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
            })}
          </span>
        </div>
        <div dir="auto" className="text-sm text-ink prose-sm max-w-none break-words">
          <Markdown>{note.body_md}</Markdown>
        </div>
      </article>

      <p className="text-xs text-ink-muted">
        Notes are the work of the named student. Talab al-Ilm organizes study resources and does not
        issue religious rulings.
      </p>
    </div>
  );
}
