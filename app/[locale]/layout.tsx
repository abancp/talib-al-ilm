import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations } from 'next-intl/server';
import { fontVariables } from '@/lib/fonts';
import { routing, Link, type Locale } from '@/lib/i18n/routing';
import { getCurrentUser } from '@/lib/auth';
import { QueryProvider } from '@/components/QueryProvider';
import { ThemeToggle } from '@/components/ThemeToggle';
import { AuthControls } from '@/components/AuthControls';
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

  const [messages, tSite, tNav, tFooter, currentUser] = await Promise.all([
    getMessages(),
    getTranslations({ locale, namespace: 'site' }),
    getTranslations({ locale, namespace: 'nav' }),
    getTranslations({ locale, namespace: 'footer' }),
    getCurrentUser(),
  ]);

  const dir = locale === 'ar' ? 'rtl' : 'ltr';
  const authUser = currentUser
    ? {
        displayName:
          currentUser.profile?.display_name || currentUser.email?.split('@')[0] || 'Student',
        role: currentUser.profile?.role ?? 'student',
      }
    : null;

  return (
    <html lang={locale} dir={dir} className={fontVariables} suppressHydrationWarning>
      <body className="bg-bg text-ink antialiased">
        <QueryProvider>
          <NextIntlClientProvider messages={messages}>
            <div className="mx-auto flex min-h-dvh max-w-7xl flex-col px-4 sm:px-6">
              <header className="flex flex-wrap items-center justify-between gap-4 border-b border-line py-5">
                <div className="flex items-center gap-6">
                  <Link href="/" className="text-xl font-semibold tracking-normal text-green">
                    {tSite('name')}
                  </Link>
                  <nav className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-ink-muted">
                    <Link href="/" className="hover:text-ink">
                      {tNav('home')}
                    </Link>
                    <Link href="/courses" className="hover:text-ink">
                      {tNav('catalog')}
                    </Link>
                    <Link href="/tracks" className="hover:text-ink">
                      {tNav('tracks')}
                    </Link>
                    <Link href="/scholars" className="hover:text-ink">
                      {tNav('scholars')}
                    </Link>
                    <Link href="/books" className="hover:text-ink">
                      {tNav('books')}
                    </Link>
                    <Link href="/tags" className="hover:text-ink">
                      {tNav('tags')}
                    </Link>
                    {authUser && (
                      <Link href="/me" className="hover:text-ink">
                        {tNav('myLearning')}
                      </Link>
                    )}
                  </nav>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <ThemeToggle />
                  <AuthControls user={authUser} />
                </div>
              </header>

              <main className="flex-1 py-10 sm:py-14">{children}</main>

              <footer className="border-t border-line py-6 text-sm text-ink-muted">
                <p>{tFooter('note')}</p>
              </footer>
            </div>
          </NextIntlClientProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
