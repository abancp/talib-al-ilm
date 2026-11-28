'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Link, useRouter } from '@/lib/i18n/routing';
import { iconButton, primaryButton, secondaryButton, quietLink } from '@/lib/ui';
import { ShieldIcon, SignOutIcon, UserIcon } from '@/components/Icons';
import type { AppRole } from '@/lib/types/database';

interface AuthControlsProps {
  user: {
    displayName: string;
    role: AppRole;
  } | null;
}

export function AuthControls({ user }: AuthControlsProps) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  if (!user) {
    return (
      <Link href="/sign-in" className={primaryButton}>
        Sign in
      </Link>
    );
  }

  const isCurator = user.role === 'curator' || user.role === 'admin';
  const initial = user.displayName.slice(0, 1).toUpperCase();

  return (
    <div className="flex items-center gap-2">
      {isCurator && (
        <Link href="/admin" className={`${quietLink} text-gold`} title="Admin dashboard">
          <ShieldIcon className="h-4 w-4" />
          <span className="hidden text-xs font-medium sm:inline">Admin</span>
        </Link>
      )}

      <Link
        href="/me/profile"
        title="Your profile"
        aria-label="Your profile"
        className={`${secondaryButton} gap-2 px-2 py-1.5`}
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-green/10 text-xs font-semibold text-green">
          {initial || <UserIcon className="h-3.5 w-3.5" />}
        </span>
        <span className="hidden max-w-28 truncate text-xs sm:inline" dir="auto">
          {user.displayName}
        </span>
      </Link>

      <button
        type="button"
        onClick={handleSignOut}
        disabled={signingOut}
        aria-label="Sign out"
        title="Sign out"
        className={iconButton}
      >
        <SignOutIcon className="h-4 w-4" />
      </button>
    </div>
  );
}
