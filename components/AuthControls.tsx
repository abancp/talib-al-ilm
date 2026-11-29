import { Link } from '@/lib/i18n/routing';
import { secondaryButton } from '@/lib/ui';
import { ShieldIcon, UserIcon } from '@/components/Icons';
import type { AppRole } from '@/lib/types/database';

interface AuthControlsProps {
  user: {
    displayName: string;
    role: AppRole;
  } | null;
}

export function AuthControls({ user }: AuthControlsProps) {
  if (!user) {
    return (
      <Link href="/sign-in" className={secondaryButton}>
        Sign in
      </Link>
    );
  }

  const isCurator = user.role === 'curator' || user.role === 'admin';
  const initial = user.displayName.slice(0, 1).toUpperCase();

  return (
    <div className="flex items-center gap-2">
      {isCurator && (
        <Link
          href="/admin"
          title="Admin dashboard"
          className={`${secondaryButton} flex items-center px-3 py-1.5 text-xs text-gold`}
        >
          <ShieldIcon className="h-4 w-4" />
          <span>Admin</span>
        </Link>
      )}

      <Link
        href="/me/profile"
        title="Your profile"
        aria-label="Your profile"
        className={`${secondaryButton} gap-2 px-2 py-1.5 sm:px-3`}
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-green/10 text-xs font-semibold text-green">
          {initial || <UserIcon className="h-3.5 w-3.5" />}
        </span>
        <span className="hidden max-w-28 truncate text-xs sm:inline" dir="auto">
          {user.displayName}
        </span>
      </Link>
    </div>
  );
}
