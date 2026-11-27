'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { AppRole } from '@/lib/types/database';

interface FoundUser {
  id: string;
  email: string;
  display_name: string;
  role: AppRole;
  avatar_url: string | null;
}

const inputClass =
  'w-full rounded-lg border border-line bg-surface p-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-gold focus:outline-none';

export function AdminRoleManager() {
  const [email, setEmail] = useState('');
  const [found, setFound] = useState<FoundUser | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  async function findUser() {
    setError('');
    setSuccess('');
    setNotFound(false);
    setFound(null);
    if (!email.trim()) {
      setError('Enter an email address.');
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const { data, error: rpcError } = await supabase.rpc('find_profile_by_email', {
        p_email: email.trim(),
      });
      if (rpcError) throw rpcError;
      const user = ((data as FoundUser[] | null) ?? [])[0] ?? null;
      if (!user) {
        setNotFound(true);
      } else {
        setFound(user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not look up that email.');
    } finally {
      setBusy(false);
    }
  }

  async function promote() {
    if (!found) return;
    setError('');
    setSuccess('');
    setBusy(true);
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ role: 'curator' })
        .eq('id', found.id);
      if (updateError) throw updateError;
      setFound({ ...found, role: 'curator' });
      setSuccess(`${found.display_name} is now a curator.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not promote that user.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4 rounded-[var(--radius)] border border-line bg-surface p-6">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void findUser();
        }}
        className="space-y-3"
      >
        <label className="block space-y-1 text-sm font-medium text-ink">
          User email
          <input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="student@example.com"
            className={inputClass}
          />
        </label>
        <button
          type="submit"
          disabled={busy}
          className="rounded-lg border border-line px-4 py-2 text-sm font-medium text-ink hover:border-gold disabled:opacity-50"
        >
          {busy ? 'Looking…' : 'Find user'}
        </button>
      </form>

      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      {notFound && <p className="text-sm text-ink-muted">No account found for that email.</p>}
      {success && <p className="text-sm text-green">{success}</p>}

      {found && (
        <div className="space-y-3 rounded-lg border border-line bg-bg p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-ink">{found.display_name}</p>
              <p className="text-xs text-ink-muted">{found.email}</p>
            </div>
            <span className="rounded-full border border-line px-2 py-0.5 text-xs text-ink-muted">
              Current role: {found.role}
            </span>
          </div>
          <button
            type="button"
            disabled={busy || found.role === 'curator' || found.role === 'admin'}
            onClick={() => void promote()}
            className="rounded-lg bg-green px-4 py-2 text-sm font-medium text-surface disabled:opacity-50"
          >
            {found.role === 'curator'
              ? 'Already a curator'
              : found.role === 'admin'
                ? 'Already an admin'
                : 'Promote to curator'}
          </button>
        </div>
      )}
    </div>
  );
}
