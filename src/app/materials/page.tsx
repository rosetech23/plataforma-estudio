import Link from 'next/link';
import { getLocale, getTranslations } from 'next-intl/server';
import { z } from 'zod';
import { CURSOS, NOM_CURS } from '@/features/curriculo/cursos';
import { llenguaDe } from '@/i18n/config';
import { estatPla } from '@/lib/ia/pla-pagament';
import { sessio } from '@/lib/sessio';
import { PujaMaterial } from './puja-material';
import { creaMostraPublica, creaRepasGramatica } from './actions';

const Material = z.object({
  id: z.string(),
  titulo: z.string(),
  curso: z.enum(CURSOS),
  estado: z.enum(['extraido', 'generando', 'generado', 'error']),
  creado: z.string(),
  muestra_publica: z.boolean(),
  tipo_fichero: z.string().nullable(),
});
const Unitat = z.object({ id: z.string(), curso: z.enum(CURSOS), numero: z.number(), titulo: z.string() });

export default async function Materials() {
  const { sb, departament } = await sessio();
  const t = await getTranslations('materials');
  const llengua = llenguaDe(await getLocale());
  if (!departament) return <p className="targeta">{t('sense_departament')}</p>;

  const [mats, unitats, pla] = await Promise.all([
    sb
      .from('materiales')
      .select('id, titulo, curso, estado, creado, muestra_publica, tipo_fichero')
      .eq('departamento_id', departament.id)
      .order('creado', { ascending: false })
      .limit(100),
    sb.from('unidades').select('id, curso, numero, titulo').eq('departamento_id', departament.id).order('numero'),
    departament.es_prueba ? Promise.resolve('proves' as const) : estatPla(),
  ]);
  const materials = z.array(Material).parse(mats.data ?? []);
  const llistaUnitats = z.array(Unitat).parse(unitats.data ?? []);

  return (
    <div className="space-y-8">
      <section className="targeta">
        <h1 className="mb-1 text-xl font-semibold">{t('titol')}</h1>
        <p className="mb-4 text-sm text-stone-600">{t('subtitol')}</p>
        <p role="note" className="mb-4 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {t('avis_dades_alumnat')}
        </p>
        {pla === 'gratuit' || pla === 'desconegut' ? (
          <p role="status" className="mb-4 rounded-md border border-sky-300 bg-sky-50 px-3 py-2 text-sm text-sky-900">
            {t('avis_pla_gratuit')}
          </p>
        ) : null}
        <PujaMaterial departamentId={departament.id} unitats={llistaUnitats} />
        <form action={creaMostraPublica} className="mt-6 flex flex-wrap items-end gap-3 border-t border-stone-200 pt-4">
          <div>
            <label htmlFor="curs-mostra" className="etiqueta">
              {t('mostra_curs')}
            </label>
            <select id="curs-mostra" name="curs" className="camp" defaultValue="2ESO">
              {CURSOS.map((c) => (
                <option key={c} value={c}>
                  {NOM_CURS[c][llengua]}
                </option>
              ))}
            </select>
          </div>
          <button className="boto-secundari">{t('mostra_boto')}</button>
          <p className="w-full text-xs text-stone-500">{t('mostra_explicacio')}</p>
        </form>
      </section>

      <section className="targeta" data-testid="repas-gramatica">
        <h2 className="mb-1 text-lg font-semibold">{t('repas_titol')}</h2>
        <p className="mb-4 text-sm text-stone-600">{t('repas_ajuda')}</p>
        <form action={creaRepasGramatica} className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="curs-repas" className="etiqueta">
              {t('camp_curs')}
            </label>
            <select id="curs-repas" name="curs" className="camp" defaultValue="2ESO">
              {CURSOS.map((c) => (
                <option key={c} value={c}>
                  {NOM_CURS[c][llengua]}
                </option>
              ))}
            </select>
          </div>
          <button className="boto">{t('repas_boto')}</button>
        </form>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">{t('llista_titol')}</h2>
        {materials.length === 0 ? (
          <p className="text-stone-600">{t('llista_buida')}</p>
        ) : (
          <ul className="divide-y divide-stone-200 rounded-lg border border-stone-200 bg-white">
            {materials.map((m) => (
              <li key={m.id}>
                <Link href={`/materials/${m.id}`} className="flex flex-wrap items-center gap-3 px-4 py-3 hover:bg-stone-50">
                  <span className="font-medium">{m.titulo}</span>
                  <span className="text-sm text-stone-500">{NOM_CURS[m.curso][llengua]}</span>
                  {m.tipo_fichero === 'gramatica' && (
                    <span className="rounded bg-teal-50 px-2 py-0.5 text-xs text-teal-800">{t('etiqueta_gramatica')}</span>
                  )}
                  {m.muestra_publica && (
                    <span className="rounded bg-stone-100 px-2 py-0.5 text-xs text-stone-600">{t('etiqueta_public')}</span>
                  )}
                  <span className="ml-auto text-xs text-stone-500">{t(`estat_${m.estado}`)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
