import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getTranslations } from 'next-intl/server';
import { Capcalera } from './capcalera';
import './globals.css';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('app');
  return { title: t('nom'), description: t('descripcio'), robots: { index: false, follow: false }, icons: { icon: '/icon.svg' } };
}

export default async function Arrel({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const t = await getTranslations('app');
  const versio = (process.env.SOURCE_COMMIT ?? 'dev').slice(0, 7);
  return (
    <html lang={locale}>
      <body className="min-h-screen bg-stone-50 text-stone-900 antialiased">
        <NextIntlClientProvider>
          <Capcalera />
          <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
          <footer className="mx-auto max-w-5xl px-4 pb-8 text-xs text-stone-500">
            {t('peu')} · <span data-testid="versio">{versio}</span>
          </footer>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
