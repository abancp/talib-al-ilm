import { requireAdmin } from '@/lib/auth';
import { AdminNav } from '@/components/admin/AdminNav';
import { AdminRoleManager } from '@/components/admin/AdminRoleManager';

export default async function AdminRolesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  await requireAdmin(locale);

  return (
    <div className="space-y-6">
      <AdminNav active="roles" />
      <div className="space-y-2">
        <p className="meta-label text-gold">Administration</p>
        <h1 className="font-en-display text-3xl font-semibold text-ink sm:text-4xl">Curator Roles</h1>
        <p className="text-sm text-ink-muted">
          Look up an account by email and promote an existing student to curator. Curators can
          publish notes and manage the review queue; only admins can promote other users.
        </p>
      </div>
      <AdminRoleManager />
    </div>
  );
}
