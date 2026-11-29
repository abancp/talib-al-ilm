import { createServerClient } from '@supabase/ssr';
import createIntlMiddleware from 'next-intl/middleware';
import { NextResponse, type NextRequest } from 'next/server';
import { routing } from './lib/i18n/routing';

const intlMiddleware = createIntlMiddleware(routing);

export default async function middleware(request: NextRequest) {
  const response = intlMiddleware(request);

  const hasAuthCookie = request.cookies
    .getAll()
    .some((cookie) => cookie.name.startsWith('sb-'));

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!hasAuthCookie || !url || !anonKey) {
    return response;
  }

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          request.cookies.set(name, value);
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const segments = request.nextUrl.pathname.split('/').filter(Boolean);
  const currentLocale = (routing.locales as readonly string[]).includes(segments[0] ?? '')
    ? segments[0]
    : routing.defaultLocale;
  const pathWithoutLocale = segments[0] === currentLocale ? segments.slice(1) : segments;

  if (!user && pathWithoutLocale[0] === 'me') {
    const signInPath =
      currentLocale === routing.defaultLocale ? '/sign-in' : `/${currentLocale}/sign-in`;
    const signInResponse = NextResponse.redirect(new URL(signInPath, request.url));
    response.cookies.getAll().forEach((cookie) => signInResponse.cookies.set(cookie));
    return signInResponse;
  }

  return response;
}

export const config = {
  matcher: ['/((?!api|auth|_next|_vercel|.*\\..*).*)'],
};
