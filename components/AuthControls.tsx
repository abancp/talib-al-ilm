'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Link, useRouter } from '@/lib/i18n/routing';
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
      <Link
        href="/sign-in"
        className="rounded-lg bg-green px-3 py-1.5 text-sm font-medium text-surface transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
      >
        Sign in
      </Link>
    );
  }

  const isCurator = user.role === 'curator' || user.role === 'admin';

  return (
    <div className="flex items-center gap-3">
      {isCurator && (
        <Link
          href="/admin"
          className="rounded-lg border border-gold/40 bg-surface px-2.5 py-1 text-xs font-medium text-gold hover:border-gold"
        >
          Admin
        </Link>
      )}
      <span className="hidden text-sm text-ink-muted sm:inline" dir="auto">
        {user.displayName}
      </span>
      <button
        type="button"
        onClick={handleSignOut}
        disabled={signingOut}
        className="rounded-lg border border-line bg-surface px-3 py-1.5 text-sm text-ink transition-colors hover:border-gold disabled:opacity-50"
      >
        {signingOut ? 'Signing out…' : 'Sign out'}
      </button>
    </div>
  );
}
