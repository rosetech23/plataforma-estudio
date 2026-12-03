import Link from 'next/link';
import { getLocale, getTranslations } from 'next-intl/server';
import { supabaseServidor } from '@/lib/supabase/server';
import { canviaIdioma } from './accions-idioma';

export async function Capcalera() {
  const t = await getTranslations('app');
  const locale = await getLocale();
  const sb = await supabaseServidor();
  const {
    data: { user },
  } = await sb.auth.getUser();
  let departament: string | null = null;
  if (user) {
    const { data } = await sb.from('departamentos').select('nombre').order('nombre').limit(1).maybeSingle();
    departament = (data as { nombre?: string } | null)?.nombre ?? null;
  }
  return (
    <header className="border-b border-stone-200 bg-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link href="/materials" className="text-lg font-semibold text-teal-800">
          {t('nom')}
        </Link>
        {user && (
          <nav className="flex gap-4 text-sm font-medium">
            <Link href="/materials" className="hover:text-teal-700">
              {t('nav_materials')}
            </Link>
            <Link href="/banc" className="hover:text-teal-700">
              {t('nav_banc')}
            </Link>
          </nav>
        )}
        <div className="ml-auto flex items-center gap-4 text-sm">
          {departament && <span className="text-stone-500">{departament}</span>}
          <form action={canviaIdioma} className="flex gap-1">
            <button
              name="idioma"
              value="ca-ES-valencia"
              aria-pressed={locale === 'ca-ES-valencia'}
              className="rounded px-2 py-1 aria-pressed:bg-teal-700 aria-pressed:text-white"
            >
              Valencià
            </button>
            <button
              name="idioma"
              value="es-ES"
              aria-pressed={locale === 'es-ES'}
              className="rounded px-2 py-1 aria-pressed:bg-teal-700 aria-pressed:text-white"
            >
              Castellano
            </button>
          </form>
          {user && (
            <form action="/eixir" method="post">
              <button className="text-stone-500 hover:text-stone-900">{t('eixir')}</button>
            </form>
          )}
        </div>
      </div>
    </header>
  );
}
