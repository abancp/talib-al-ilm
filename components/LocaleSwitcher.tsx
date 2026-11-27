'use client';

import { useLocale, useTranslations } from 'next-intl';
import { usePathname, useRouter, type Locale } from '@/lib/i18n/routing';

const LOCALE_LABELS: Record<Locale, { label: string; lang: string }> = {
  en: { label: 'EN', lang: 'en' },
  ml: { label: 'മലയാളം', lang: 'ml' },
  ar: { label: 'العربية', lang: 'ar' },
};

export function LocaleSwitcher() {
  const t = useTranslations('controls');
  const currentLocale = useLocale() as Locale;
  const router = useRouter();
  const pathname = usePathname();

  function onSelect(nextLocale: Locale) {
    if (nextLocale !== currentLocale) {
      router.replace(pathname, { locale: nextLocale });
    }
  }

  return (
    <nav aria-label={t('language')} className="flex items-center gap-1">
      {(Object.keys(LOCALE_LABELS) as Locale[]).map((loc) => {
        const active = loc === currentLocale;
        return (
          <button
            key={loc}
            type="button"
            lang={LOCALE_LABELS[loc].lang}
            onClick={() => onSelect(loc)}
            aria-pressed={active}
            className={`rounded-lg px-2.5 py-1 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold ${
              active
                ? 'bg-green text-surface font-medium'
                : 'border border-line bg-surface text-ink-muted hover:text-ink'
            }`}
          >
            {LOCALE_LABELS[loc].label}
          </button>
        );
      })}
    </nav>
  );
}
