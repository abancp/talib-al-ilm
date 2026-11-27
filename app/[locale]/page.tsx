import { getLocale, getTranslations } from 'next-intl/server';

export default async function HomePage() {
  const locale = await getLocale();
  const tSite = await getTranslations('site');
  const tHome = await getTranslations('home');

  const displayFontClass =
    locale === 'ar'
      ? 'font-ar-display'
      : locale === 'ml'
        ? 'font-ml-display'
        : 'font-en-display';

  return (
    <div className="space-y-12">
      <section className="space-y-5">
        <p className="meta-label text-gold">{tSite('metaLabel')}</p>
        <p lang="ar" dir="rtl" className="font-ar-display text-3xl text-gold sm:text-4xl">
          {tHome('arabicBanner')}
        </p>
        <h1 className={`${displayFontClass} max-w-3xl text-3xl font-semibold text-ink sm:text-4xl`}>
          {tHome('heading')}
        </h1>
        <p className="max-w-2xl text-base text-ink-muted">{tHome('description')}</p>
      </section>

      <section className="grid gap-6 sm:grid-cols-2">
        <article className="rounded-[var(--radius)] border border-line bg-surface p-6">
          <p className="meta-label text-gold">{tHome('sampleCardLabel')}</p>
          <h2 className={`${displayFontClass} mt-3 text-xl font-semibold text-ink`}>
            {tHome('sampleCardTitle')}
          </h2>
          <p className="mt-2 text-sm text-ink-muted">{tHome('sampleCardMeta')}</p>
        </article>

        <aside className="rounded-[var(--radius)] border border-line bg-surface p-6 flex items-center">
          <p className="text-sm text-ink-muted">{tHome('status')}</p>
        </aside>
      </section>
    </div>
  );
}
