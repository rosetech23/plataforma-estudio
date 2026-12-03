import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { supabaseServidor } from '@/lib/supabase/server';

export default async function Entrar() {
  const sb = await supabaseServidor();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (user) redirect('/materials');
  const t = await getTranslations('entrar');
  return (
    <section className="targeta mx-auto max-w-lg">
      <h1 className="mb-3 text-xl font-semibold">{t('titol')}</h1>
      <p className="mb-2 text-stone-700">{t('explicacio')}</p>
      <p className="text-sm text-stone-500">{t('sense_enllac')}</p>
    </section>
  );
}
