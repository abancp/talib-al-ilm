'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/lib/i18n/routing';
import { iconButton, quietLink } from '@/lib/ui';
import { CloseIcon, MenuIcon, SparkIcon } from '@/components/Icons';

interface SiteNavProps {
  signedIn: boolean;
  siteName?: string;
}

export function SiteNav({ signedIn, siteName = 'Talab al-Ilm' }: SiteNavProps) {
  const t = useTranslations('nav');
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const items = [
    { href: '/', label: t('home') },
    { href: '/courses', label: t('catalog') },
    { href: '/tracks', label: t('tracks') },
    { href: '/scholars', label: t('scholars') },
    { href: '/books', label: t('books') },
    { href: '/tags', label: t('tags') },
    ...(signedIn ? [{ href: '/me', label: t('myLearning') }] : []),
  ];

  function isActive(href: string) {
    if (!pathname) return false;
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  function renderLink(item: { href: string; label: string }, mobile = false) {
    const active = isActive(item.href);
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={() => mobile && setOpen(false)}
        aria-current={active ? 'page' : undefined}
        className={`${
          mobile
            ? 'flex min-h-11 items-center justify-between rounded-xl px-3.5 py-2.5 text-sm transition-colors'
            : `${quietLink} whitespace-nowrap`
        } ${
          active
            ? mobile
              ? 'bg-green/10 font-semibold text-green'
              : 'bg-surface font-medium text-green shadow-[0_1px_4px_rgba(27,42,34,0.06)]'
            : 'text-ink-muted hover:bg-bg/70 hover:text-ink'
        }`}
      >
        <span>{item.label}</span>
        {mobile && active && <span className="h-1.5 w-1.5 rounded-full bg-green" aria-hidden="true" />}
      </Link>
    );
  }

  return (
    <>
      <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
        {items.map((item) => renderLink(item))}
      </nav>

      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={open}
          aria-controls="site-mobile-drawer"
          aria-label="Open navigation"
          className={iconButton}
        >
          <MenuIcon className="h-4 w-4" />
        </button>

        {open && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              aria-hidden="true"
              onClick={() => setOpen(false)}
              className="fixed inset-0 bg-ink/40 backdrop-blur-xs transition-opacity"
            />
            <nav
              id="site-mobile-drawer"
              aria-label="Primary mobile"
              className="relative z-10 flex h-dvh w-72 max-w-[85vw] flex-col border-e border-line bg-surface p-5 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-line pb-4">
                <Link
                  href="/"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 text-green"
                >
                  <span className="grid h-8 w-8 place-items-center rounded-xl bg-green text-surface">
                    <SparkIcon className="h-4 w-4" />
                  </span>
                  <span className="font-en-display text-base font-semibold tracking-tight">
                    {siteName}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close navigation"
                  className={iconButton}
                >
                  <CloseIcon className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 flex-1 space-y-1 overflow-y-auto">
                {items.map((item) => renderLink(item, true))}
              </div>
            </nav>
          </div>
        )}
      </div>
    </>
  );
}
