'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { useTranslations } from 'next-intl';
import { iconButton } from '@/lib/ui';
import { MoonIcon, SunIcon } from '@/components/Icons';

type Theme = 'light' | 'dark';

const STORAGE_KEY = 'ilm-theme';
const THEME_EVENT = 'ilm-theme-change';

function getPreferredTheme(): Theme {
  if (typeof window === 'undefined') return 'light';
  const saved = window.localStorage.getItem(STORAGE_KEY) as Theme | null;
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function subscribeTheme(callback: () => void) {
  window.addEventListener(THEME_EVENT, callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener(THEME_EVENT, callback);
    window.removeEventListener('storage', callback);
  };
}

function applyThemeMeta(theme: Theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const color = theme === 'dark' ? '#090a0a' : '#f6f3ec';
  document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
    meta.setAttribute('content', color);
  });
}

export function ThemeToggle() {
  const t = useTranslations('controls');
  const theme = useSyncExternalStore<Theme>(subscribeTheme, getPreferredTheme, () => 'light');

  useEffect(() => {
    applyThemeMeta(theme);
  }, [theme]);

  function toggleTheme() {
    const next: Theme = theme === 'light' ? 'dark' : 'light';
    window.localStorage.setItem(STORAGE_KEY, next);
    applyThemeMeta(next);
    window.dispatchEvent(new Event(THEME_EVENT));
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={t('theme')}
      title={theme === 'light' ? t('dark') : t('light')}
      className={iconButton}
    >
      {theme === 'light' ? <MoonIcon className="h-4 w-4" /> : <SunIcon className="h-4 w-4" />}
    </button>
  );
}
