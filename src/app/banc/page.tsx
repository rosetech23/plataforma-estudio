import { getLocale, getTranslations } from 'next-intl/server';
import { z } from 'zod';
import { CURSOS, NOM_CURS, esCurs, type Curs } from '@/features/curriculo/cursos';
import { NAIX_APROVAT } from '@/features/ejercicios/aprovacio';
import { esGramatica } from '@/features/ejercicios/esquema';
import { FilaExercici, SELECT_EXERCICI } from '@/features/ejercicios/files';
import { comparaCriteri, noCapEnGift } from '@/features/export-aules/tipus';
import { llenguaDe } from '@/i18n/config';
import { sessio } from '@/lib/sessio';

const Criteri = z.object({ codigo: z.string(), texto_va: z.string(), texto_es: z.string(), cursos: z.array(z.string()) });

function resum(e: FilaExercici): string {
  const s = e.solucion;
  if ('correcta' in s) return e.opciones?.[s.correcta] ?? '';
  if ('valor' in s) return s.valor ? 'V' : 'F';
  if ('respostes' in s) return s.respostes.join(' / ');
  if ('buits' in s) return s.buits.join(' · ');
  if ('desplegables' in s) return s.desplegables.map((d) => d.correcta).join(' · ');
  return s.parelles.map((p) => `${p.esquerra} → ${p.dreta}`).join(' · ');
}

// Banc del departament: exercicis aprovats, per curs i criteri. Es poden exportar tots els del
// filtre o una selecció, en GIFT o en Moodle XML.
export default async function Banc({ searchParams }: { searchParams: Promise<{ curs?: string }> }) {
  const { curs: cursParam } = await searchParams;
  const curs = esCurs(cursParam) ? cursParam : null;
  const { sb, departament } = await sessio();
  const t = await getTranslations('banc');
  const tx = await getTranslations('exercici');
  const llengua = llenguaDe(await getLocale());
  if (!departament) return <p className="targeta">{t('sense_departament')}</p>;

  let consulta = sb
    .from('ejercicios')
    .select(SELECT_EXERCICI)
    .eq('departamento_id', departament.id)
    .eq('estado', 'aprobado')
    .order('curso')
    .order('creado')
    .order('orden')
    .order('id')
    .limit(1000);
  if (curs) consulta = consulta.eq('curso', curs);
  const [{ data }, { data: crits }] = await Promise.all([
    consulta,
    sb.from('criterios').select('codigo, texto_va, texto_es, cursos').eq('materia', departament.materia),
  ]);
  const exercicis = z.array(FilaExercici).parse(data ?? []);
  // Abans de descarregar es diu què no eixirà en GIFT: res no es queda fora en silenci.
  const noCabenGift = exercicis.filter((e) => noCapEnGift({ solucio: e.solucion }));
  // El Repàs diari només porta els tipus de gramàtica que han passat la prova (aprovacio.ts).
  const hiHaGramatica = exercicis.some((e) => esGramatica(e.tipo) && NAIX_APROVAT[e.tipo]);
  const criteris = z.array(Criteri).parse(crits ?? []);
  const textCriteri = (codi: string, c: string) => {
    const k = criteris.find((x) => x.codigo === codi && x.cursos.includes(c));
    return k ? (llengua === 'es' ? k.texto_es : k.texto_va) : '';
  };

  // Grups: curs → criteri.
  const grups = new Map<string, FilaExercici[]>();
  for (const e of exercicis) {
    const clau = `${e.curso}|${e.criterio?.codigo ?? ''}`;
    grups.set(clau, [...(grups.get(clau) ?? []), e]);
  }
  const ordre = (clau: string) => clau.split('|') as [string, string];
  const claus = [...grups.keys()].sort((a, b) => {
    const [ca, ka] = ordre(a);
    const [cb, kb] = ordre(b);
    return CURSOS.indexOf(ca as Curs) - CURSOS.indexOf(cb as Curs) || comparaCriteri(ka || null, kb || null);
  });

  return (
    <div className="space-y-6">
      <section className="targeta">
        <h1 className="text-xl font-semibold">{t('titol')}</h1>
        <p className="mt-1 text-sm text-stone-600">{t('subtitol', { departament: departament.nombre })}</p>
        <form className="mt-4 flex flex-wrap items-end gap-3" method="get">
          <div>
            <label htmlFor="curs" className="etiqueta">
              {t('filtre_curs')}
            </label>
            <select id="curs" name="curs" defaultValue={curs ?? ''} className="camp">
              <option value="">{t('tots')}</option>
              {CURSOS.map((c) => (
                <option key={c} value={c}>
                  {NOM_CURS[c][llengua]}
                </option>
              ))}
            </select>
          </div>
          <button className="boto-secundari">{t('filtrar')}</button>
        </form>
      </section>

      {exercicis.length === 0 ? (
        <p className="text-stone-600" data-testid="banc-buit">
          {t('buit')}
        </p>
      ) : (
        <form action="/api/export" method="get" className="space-y-6" data-testid="form-export">
          {curs && <input type="hidden" name="curs" value={curs} />}
          {noCabenGift.length > 0 && (
            <p role="status" className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950" data-testid="avis-export">
              {t('avis_no_cap_gift', { n: noCabenGift.length })}
            </p>
          )}
          <div className="sticky top-0 z-10 flex flex-wrap items-center gap-3 rounded-lg border border-stone-200 bg-white/95 px-4 py-3 backdrop-blur">
            <span className="text-sm text-stone-600" data-testid="banc-recompte">
              {t('recompte', { n: exercicis.length })}
            </span>
            <button name="format" value="gift" className="boto ml-auto" data-testid="export-gift">
              {t('exportar_gift')}
            </button>
            <button name="format" value="xml" className="boto" data-testid="export-xml">
              {t('exportar_xml')}
            </button>
            {hiHaGramatica && (
              <button name="format" value="diari" className="boto-secundari" data-testid="export-diari">
                {t('exportar_diari')}
              </button>
            )}
            <p className="w-full text-xs text-stone-500">{t('exportar_ajuda')}</p>
          </div>
          {claus.map((clau) => {
            const [c, codi] = clau.split('|') as [string, string];
            const llista = grups.get(clau) ?? [];
            return (
              <section key={clau} className="targeta">
                <h2 className="font-semibold">
                  {esCurs(c) ? NOM_CURS[c][llengua] : c} · {codi ? `${t('criteri')} ${codi}` : tx('sense_criteri')}
                </h2>
                {codi && <p className="mt-1 text-sm text-stone-600">{textCriteri(codi, c)}</p>}
                <ul className="mt-3 divide-y divide-stone-100">
                  {llista.map((e) => (
                    <li key={e.id} className="flex gap-3 py-2 text-sm">
                      <input type="checkbox" name="ids" value={e.id} aria-label={t('selecciona')} className="mt-1" />
                      <div>
                        <p>
                          <span className="mr-2 rounded bg-stone-100 px-1.5 py-0.5 text-xs">{tx(`tipus_${e.tipo}`)}</span>
                          {e.enunciado}
                        </p>
                        <p className="mt-1 text-xs text-stone-500">
                          {t('solucio')}: {resum(e)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </form>
      )}
    </div>
  );
}
