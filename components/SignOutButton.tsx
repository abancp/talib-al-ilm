'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from '@/lib/i18n/routing';
import { secondaryButton } from '@/lib/ui';
import { SignOutIcon } from '@/components/Icons';

export function SignOutButton() {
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

  return (
    <button type="button" onClick={handleSignOut} disabled={signingOut} className={secondaryButton}>
      <SignOutIcon className="h-4 w-4" />
      {signingOut ? 'Signing out…' : 'Sign out'}
    </button>
  );
}
