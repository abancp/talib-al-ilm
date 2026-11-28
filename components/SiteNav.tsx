'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/lib/i18n/routing';
import { iconButton, quietLink } from '@/lib/ui';
import { CloseIcon, MenuIcon } from '@/components/Icons';

interface SiteNavProps {
  signedIn: boolean;
}

export function SiteNav({ signedIn }: SiteNavProps) {
  const t = useTranslations('nav');
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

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
        className={`${mobile ? 'block rounded-xl px-3 py-2.5 text-sm' : quietLink} ${
          active
            ? 'bg-surface font-medium text-green shadow-[0_6px_18px_rgba(27,42,34,0.06)]'
            : 'hover:text-ink'
        }`}
      >
        {item.label}
      </Link>
    );
  }

  return (
    <>
      <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
        {items.map((item) => renderLink(item))}
      </nav>

      <div className="relative lg:hidden">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls="site-mobile-nav"
          aria-label={open ? 'Close navigation' : 'Open navigation'}
          className={iconButton}
        >
          {open ? <CloseIcon className="h-4 w-4" /> : <MenuIcon className="h-4 w-4" />}
        </button>
        {open && (
          <nav
            id="site-mobile-nav"
            aria-label="Primary mobile"
            className="absolute end-0 top-[calc(100%+0.75rem)] z-50 w-56 space-y-1 rounded-2xl border border-line bg-surface/95 p-2 shadow-[0_18px_46px_rgba(27,42,34,0.16)] backdrop-blur-md"
          >
            {items.map((item) => renderLink(item, true))}
          </nav>
        )}
      </div>
    </>
  );
}
