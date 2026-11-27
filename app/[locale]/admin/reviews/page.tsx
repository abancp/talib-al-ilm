import { requireCurator } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { AdminNav } from '@/components/admin/AdminNav';
import { ReviewQueue } from '@/components/admin/ReviewQueue';
import type { NotePublicState, ReportType, RequestStatus } from '@/lib/types/database';

interface ReviewNoteRow {
  id: string;
  body_md: string;
  public_state: NotePublicState;
  public_description: string | null;
  review_note: string | null;
  created_at: string;
  courses: { title: string } | null;
  profiles: { display_name: string } | null;
}

interface ReviewSuggestionRow {
  id: string;
  playlist_url: string;
  note: string | null;
  status: RequestStatus;
  created_at: string;
  profiles: { display_name: string } | null;
}

interface ReviewCollectionRow {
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

interface ReviewReportRow {
  id: string;
  type: ReportType;
  message: string | null;
  status: RequestStatus;
  created_at: string;
  profiles: { display_name: string } | null;
  courses: { title: string } | null;
  course_items: { title: string } | null;
}

export default async function AdminReviewsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const currentUser = await requireCurator(locale);
  const supabase = await createClient();

  const [notesRes, collectionsRes, suggestionsRes, reportsRes] = await Promise.all([
    supabase
      .from('notes')
      .select('id, body_md, public_state, public_description, review_note, created_at, courses(title), profiles(display_name)')
      .in('public_state', ['requested', 'published', 'rejected'])
      .order('created_at', { ascending: false })
      .limit(100),
    supabase
      .from('note_collections')
      .select('*, profiles(display_name), courses(title), note_collection_items(note_id)')
      .in('state', ['requested', 'published', 'rejected'])
      .order('created_at', { ascending: false })
      .limit(100),
    supabase
      .from('suggestions')
      .select('id, playlist_url, note, status, created_at, profiles(display_name)')
      .order('created_at', { ascending: false })
      .limit(100),
    supabase
      .from('reports')
      .select('id, type, message, status, created_at, profiles(display_name), courses(title), course_items(title)')
      .order('created_at', { ascending: false })
      .limit(100),
  ]);

  return (
    <div className="space-y-6">
      <AdminNav active="reviews" />
      <div className="space-y-2">
        <p className="meta-label text-gold">Curation</p>
        <h1 className="font-en-display text-3xl font-semibold text-ink sm:text-4xl">Review Queue</h1>
        <p className="text-sm text-ink-muted">
          Publish or reject student note requests and full note sets, and triage playlist
          suggestions and problem reports. Admins have the same review powers as curators.
        </p>
      </div>
      <ReviewQueue
        notes={(notesRes.data as ReviewNoteRow[] | null) ?? []}
        collections={(collectionsRes.data as ReviewCollectionRow[] | null) ?? []}
        suggestions={(suggestionsRes.data as ReviewSuggestionRow[] | null) ?? []}
        reports={(reportsRes.data as ReviewReportRow[] | null) ?? []}
        curatorId={currentUser.userId}
      />
    </div>
  );
}
