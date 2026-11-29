import { cache } from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { Profile } from '@/lib/types/database';

export const getCurrentUser = cache(async (): Promise<{
  userId: string;
  email: string | undefined;
  profile: Profile | null;
} | null> => {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return null;

    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    return {
      userId: user.id,
      email: user.email,
      profile: (profile as Profile | null) ?? null,
    };
  } catch {
    return null;
  }
});

export async function requireUser(locale = 'en') {
  const current = await getCurrentUser();
  if (!current) {
    redirect(`/${locale}/sign-in`);
  }
  return current;
}

export async function requireCurator(locale = 'en') {
  const current = await requireUser(locale);
  const role = current.profile?.role;
  if (role !== 'curator' && role !== 'admin') {
    redirect(`/${locale}`);
  }
  return current;
}

export async function requireAdmin(locale = 'en') {
  const current = await requireUser(locale);
  if (current.profile?.role !== 'admin') {
    redirect(`/${locale}`);
  }
  return current;
}
