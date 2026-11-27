import { requireUser } from '@/lib/auth';
import { SuggestionForm } from '@/components/CommunityForms';

export default async function SuggestPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const currentUser = await requireUser(locale);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-2">
        <p className="meta-label text-gold">Community</p>
        <h1 className="font-en-display text-3xl font-semibold text-ink sm:text-4xl">
          Suggest a course
        </h1>
        <p className="text-sm text-ink-muted">
          Share a YouTube playlist you think belongs here. A curator reviews every suggestion before
          anything is published.
        </p>
      </div>
      <SuggestionForm userId={currentUser.userId} />
    </div>
  );
}
