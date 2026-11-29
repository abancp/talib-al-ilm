import type { Metadata, Viewport } from 'next';
import { Suspense } from 'react';
import Script from 'next/script';
import { notFound } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations } from 'next-intl/server';
import { fontVariables } from '@/lib/fonts';
import { routing, Link, type Locale } from '@/lib/i18n/routing';
import { getCurrentUser } from '@/lib/auth';
import { QueryProvider } from '@/components/QueryProvider';
import { NavigationProgress } from '@/components/NavigationProgress';
import { PwaRegistrar } from '@/components/PwaRegistrar';
import { SiteNav } from '@/components/SiteNav';
import { ThemeToggle } from '@/components/ThemeToggle';
import { AuthControls } from '@/components/AuthControls';
import '@/app/globals.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f6f3ec' },
    { media: '(prefers-color-scheme: dark)', color: '#090a0a' },
  ],
};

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
    manifest: '/manifest.webmanifest',
    appleWebApp: {
      capable: true,
      statusBarStyle: 'black-translucent',
      title: t('name'),
    },
    icons: {
      icon: '/icons/icon-192.png',
      apple: '/icons/apple-touch-icon.png',
    },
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

  const [messages, tSite, tFooter, currentUser] = await Promise.all([
    getMessages(),
    getTranslations({ locale, namespace: 'site' }),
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
        <Script
          id="ilm-theme-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html:
              "try{var t=localStorage.getItem('ilm-theme');if(!t){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.setAttribute('data-theme',t);var c=t==='dark'?'#090a0a':'#f6f3ec';document.querySelectorAll('meta[name=\"theme-color\"]').forEach(function(m){m.setAttribute('content',c)})}catch(e){}",
          }}
        />
        <QueryProvider>
          <NextIntlClientProvider messages={messages}>
            <PwaRegistrar />
            <Suspense fallback={null}>
              <NavigationProgress />
            </Suspense>
            <div className="mx-auto flex min-h-dvh max-w-7xl flex-col overflow-x-clip px-4 sm:px-6 lg:px-8">
              <a
                href="#main-content"
                className="sr-only rounded-full bg-green px-4 py-2 text-sm font-medium text-surface focus:not-sr-only focus:absolute focus:top-3 focus:start-3 focus:z-50"
              >
                Skip to content
              </a>

              <header className="sticky top-0 z-40 -mx-4 border-b border-line/80 bg-bg/85 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                    <Link
                      href="/"
                      className="flex shrink-0 items-center rounded-full text-green"
                      title={tSite('name')}
                    >
                      <span className="font-en-display text-base font-semibold tracking-tight">
                        {tSite('name')}
                      </span>
                    </Link>
                    <SiteNav signedIn={Boolean(authUser)} siteName={tSite('name')} />
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <AuthControls user={authUser} />
                    <ThemeToggle />
                  </div>
                </div>
              </header>

              <main id="main-content" className="flex-1 py-6 sm:py-10 lg:py-12">
                {children}
              </main>

              <footer className="flex flex-col gap-3 border-t border-line py-6 text-sm text-ink-muted sm:flex-row sm:items-center sm:justify-between">
                <p>{tFooter('note')}</p>
                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <Link href="/courses" className="hover:text-ink">Courses</Link>
                  <Link href="/books" className="hover:text-ink">Books</Link>
                  <Link href="/tracks" className="hover:text-ink">Tracks</Link>
                  <Link href="/suggest" className="hover:text-ink">Suggest a course</Link>
                </div>
              </footer>
            </div>
          </NextIntlClientProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
