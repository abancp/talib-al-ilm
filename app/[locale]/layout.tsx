import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations } from 'next-intl/server';
import { fontVariables } from '@/lib/fonts';
import { routing, type Locale } from '@/lib/i18n/routing';
import { LocaleSwitcher } from '@/components/LocaleSwitcher';
import { ThemeToggle } from '@/components/ThemeToggle';
import '@/app/globals.css';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'site' });

  return {
    title: t('name'),
    description: t('tagline'),
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!routing.locales.includes(locale as Locale)) {
    notFound();
  }

  const messages = await getMessages();
  const tSite = await getTranslations({ locale, namespace: 'site' });
  const tNav = await getTranslations({ locale, namespace: 'nav' });
  const tFooter = await getTranslations({ locale, namespace: 'footer' });

  const dir = locale === 'ar' ? 'rtl' : 'ltr';

  return (
    <html lang={locale} dir={dir} className={fontVariables} suppressHydrationWarning>
      <body className="bg-bg text-ink antialiased">
        <NextIntlClientProvider messages={messages}>
          <div className="mx-auto flex min-h-dvh max-w-5xl flex-col px-4 sm:px-6">
            <header className="flex flex-wrap items-center justify-between gap-4 border-b border-line py-5">
              <div className="flex items-center gap-6">
                <span className="text-xl font-semibold tracking-normal text-green">
                  {tSite('name')}
                </span>
                <nav className="hidden items-center gap-5 text-sm text-ink-muted sm:flex">
                  <span className="text-ink">{tNav('home')}</span>
                  <span>{tNav('catalog')}</span>
                  <span>{tNav('tracks')}</span>
                  <span>{tNav('myLearning')}</span>
                </nav>
              </div>
              <div className="flex items-center gap-3">
                <LocaleSwitcher />
                <ThemeToggle />
              </div>
            </header>

            <main className="flex-1 py-10 sm:py-14">{children}</main>

            <footer className="border-t border-line py-6 text-sm text-ink-muted">
              <p>{tFooter('note')}</p>
            </footer>
          </div>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
