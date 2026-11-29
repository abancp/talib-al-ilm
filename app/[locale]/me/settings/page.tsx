import { requireUser } from '@/lib/auth';
import { SettingsForm } from '@/components/SettingsForm';
import { Link } from '@/lib/i18n/routing';
import { cardGlow, cardSurface } from '@/lib/ui';
import type { Profile } from '@/lib/types/database';

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const currentUser = await requireUser(locale);
  const profile: Profile = currentUser.profile ?? {
    id: currentUser.userId,
    display_name: currentUser.email?.split('@')[0] ?? 'Student',
    avatar_url: null,
    ui_lang: 'en',
    role: 'student',
    created_at: '',
    timezone: 'Asia/Kolkata',
    week_start: 0,
    weekly_goal_type: null,
    weekly_goal_target: null,
    profile_visibility: 'private',
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="space-y-2">
        <p className="meta-label text-gold">Profile settings</p>
        <h1 className="font-en-display text-3xl font-semibold text-ink">
          Make learning fit your routine
        </h1>
        <p className="text-sm text-ink-muted">
          Time zone, week start, weekly goal, and what you choose to share. Nothing here changes your
          role or progress.
        </p>
      </div>

      <SettingsForm profile={profile} />

      <section className={`${cardSurface} ${cardGlow} space-y-2 p-4`}>
        <p className="meta-label text-gold">Your data</p>
        <h2 className="font-en-display text-lg font-semibold text-ink">Export your notes</h2>
        <p className="text-sm text-ink-muted">
          Download a private Markdown copy or save a PDF from your browser. Nothing is uploaded.
        </p>
        <Link href="/me/notes/export" className="inline-flex text-sm font-medium text-green hover:underline">
          Open notes export →
        </Link>
      </section>

      <Link href="/me/profile" className="text-sm font-medium text-green hover:underline">
        ← Back to profile
      </Link>
    </div>
  );
}
