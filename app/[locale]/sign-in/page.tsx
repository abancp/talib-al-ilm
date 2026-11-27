'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from '@/lib/i18n/routing';

export default function SignInPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    if (mode === 'signup') {
      if (!name.trim()) {
        setErrorMsg('Please enter your name.');
        return;
      }
      if (password.length < 6) {
        setErrorMsg('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const supabase = createClient();

      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          setErrorMsg(error.message);
          return;
        }
        router.push('/courses');
        router.refresh();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: name.trim(),
            },
          },
        });
        if (error) {
          setErrorMsg(error.message);
          return;
        }
        if (data.session) {
          router.push('/courses');
          router.refresh();
        } else {
          setInfoMsg(
            'Account created. If email confirmation is enabled in Supabase Auth settings, disable "Confirm email" to sign in immediately.',
          );
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-6 rounded-[var(--radius)] border border-line bg-surface p-6 sm:p-8">
      <div className="space-y-2">
        <p className="meta-label text-gold">Student Account</p>
        <h1 className="font-en-display text-2xl font-semibold text-ink">
          {mode === 'signin' ? 'Sign in' : 'Create account'}
        </h1>
        <p className="text-sm text-ink-muted">
          Track your course progress and save private timestamped notes.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2 rounded-lg border border-line bg-bg p-1 text-sm">
        <button
          type="button"
          onClick={() => {
            setMode('signin');
            setErrorMsg('');
            setInfoMsg('');
          }}
          className={`rounded-md py-1.5 font-medium transition-colors ${
            mode === 'signin' ? 'bg-green text-surface' : 'text-ink-muted hover:text-ink'
          }`}
        >
          Sign in
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('signup');
            setErrorMsg('');
            setInfoMsg('');
          }}
          className={`rounded-md py-1.5 font-medium transition-colors ${
            mode === 'signup' ? 'bg-green text-surface' : 'text-ink-muted hover:text-ink'
          }`}
        >
          Register
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === 'signup' && (
          <div className="space-y-1.5">
            <label htmlFor="name" className="block text-sm font-medium text-ink">
              Name
            </label>
            <input
              id="name"
              type="text"
              required
              maxLength={80}
              autoComplete="name"
              dir="auto"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="w-full rounded-lg border border-line bg-bg px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-gold focus:outline-none"
            />
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor="email" className="block text-sm font-medium text-ink">
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-lg border border-line bg-bg px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-gold focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="password" className="block text-sm font-medium text-ink">
            Password
          </label>
          <input
            id="password"
            type="password"
            required
            minLength={6}
            autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
            className="w-full rounded-lg border border-line bg-bg px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-gold focus:outline-none"
          />
        </div>

        {mode === 'signup' && (
          <div className="space-y-1.5">
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-ink">
              Confirm Password
            </label>
            <input
              id="confirmPassword"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              className="w-full rounded-lg border border-line bg-bg px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-gold focus:outline-none"
            />
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-green px-4 py-2.5 text-sm font-medium text-surface transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {submitting
            ? 'Please wait…'
            : mode === 'signin'
              ? 'Sign in'
              : 'Create account'}
        </button>
      </form>

      {infoMsg && (
        <p className="rounded-lg border border-green/30 bg-bg p-3 text-sm text-green">{infoMsg}</p>
      )}

      {errorMsg && (
        <p className="rounded-lg border border-red-400/40 bg-bg p-3 text-sm text-red-600 dark:text-red-400">
          {errorMsg}
        </p>
      )}
    </div>
  );
}
