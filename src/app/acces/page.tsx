import { getTranslations } from 'next-intl/server';
import { canjaEnllac } from './actions';

// L'enllaç s'obri amb GET però no es gasta fins que la persona prem el botó (POST). Així, la
// previsualització d'un missatger o d'un antivirus no consumix l'enllaç d'un sol ús.
export default async function Acces({ searchParams }: { searchParams: Promise<{ t?: string; error?: string }> }) {
  const { t: testimoni, error } = await searchParams;
  const t = await getTranslations('acces');
  return (
    <section className="targeta mx-auto max-w-lg">
      <h1 className="mb-3 text-xl font-semibold">{t('titol')}</h1>
      {error ? (
        <p role="alert" className="text-red-700">
          {error === 'invalid' ? t('error_invalid') : t('error_servidor')}
        </p>
      ) : testimoni ? (
        <form action={canjaEnllac}>
          <input type="hidden" name="t" value={testimoni} />
          <p className="mb-4 text-stone-700">{t('explicacio')}</p>
          <button className="boto">{t('boto')}</button>
        </form>
      ) : (
        <p className="text-stone-700">{t('sense_testimoni')}</p>
      )}
    </section>
  );
}
