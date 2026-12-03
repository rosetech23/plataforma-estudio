import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import { z } from 'zod';
import { CURSOS, NOM_CURS } from '@/features/curriculo/cursos';
import { diccionari, paraulesDesconegudes, textsPerAlDiccionari } from '@/features/ejercicios/diccionari';
import { aExercici, FilaExercici, SELECT_EXERCICI } from '@/features/ejercicios/files';
import { llenguaDe } from '@/i18n/config';
import { sessio } from '@/lib/sessio';
import { BotoGenerar } from './boto-generar';
import { BotoGramatica } from './boto-gramatica';
import { Progres } from './progres';
import { Refresca } from './refresca';
import { TargetaExercici } from './targeta-exercici';

const Material = z.object({
  id: z.string(),
  titulo: z.string(),
  curso: z.enum(CURSOS),
  estado: z.enum(['extraido', 'generando', 'generado', 'error']),
  error: z.string().nullable(),
  texto: z.string(),
  muestra_publica: z.boolean(),
  nombre_fichero: z.string().nullable(),
  tipo_fichero: z.string().nullable(),
  unidad: z.object({ numero: z.number(), titulo: z.string() }).nullable(),
  progreso: z.enum(['llegint', 'generant', 'comprovant']).nullable(),
  generacion_inicio: z.string().nullable(),
});
const Criteri = z.object({ codigo: z.string(), texto_va: z.string(), texto_es: z.string() });
const MOSTRA_TEXT = 4000;

export default async function PaginaMaterial({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { sb } = await sessio();
  const t = await getTranslations('material');
  const llengua = llenguaDe(await getLocale());

  const { data } = await sb
    .from('materiales')
    .select('id, titulo, curso, estado, error, texto, muestra_publica, nombre_fichero, tipo_fichero, progreso, generacion_inicio, unidad:unidades(numero, titulo)')
    .eq('id', id)
    .maybeSingle();
  const m = Material.safeParse(data);
  if (!m.success) notFound();
  const material = m.data;

  const [{ data: exs }, { data: crits }] = await Promise.all([
    sb.from('ejercicios').select(SELECT_EXERCICI).eq('material_id', id).order('creado').order('orden').order('id'),
    sb.from('criterios').select('codigo, texto_va, texto_es').contains('cursos', [material.curso]).order('codigo'),
  ]);
  const exercicis = z.array(FilaExercici).parse(exs ?? []);
  const criteris = z
    .array(Criteri)
    .parse(crits ?? [])
    .sort((a, b) => a.codigo.localeCompare(b.codigo, undefined, { numeric: true }))
    .map((c) => ({ codi: c.codigo, text: llengua === 'es' ? c.texto_es : c.texto_va }));
  const senseTema = material.tipo_fichero === 'gramatica';
  const dic = await diccionari();
  const fitxes = exercicis.map((f) => {
    const exercici = aExercici(f);
    return { f, exercici, desconegudes: paraulesDesconegudes(dic, ...textsPerAlDiccionari(exercici)) };
  });
  const recompte = {
    propuesto: exercicis.filter((e) => e.estado === 'propuesto').length,
    aprobado: exercicis.filter((e) => e.estado === 'aprobado').length,
    descartado: exercicis.filter((e) => e.estado === 'descartado').length,
  };

  return (
    <div className="space-y-6">
      <Link href="/materials" className="text-sm text-teal-800 underline">
        ← {t('tornar')}
      </Link>
      <section className="targeta">
        <h1 className="text-xl font-semibold">{material.titulo}</h1>
        <p className="mt-1 text-sm text-stone-600">
          {NOM_CURS[material.curso][llengua]}
          {material.unidad ? ` · ${t('unitat')} ${material.unidad.numero}: ${material.unidad.titulo}` : ''}
          {material.muestra_publica ? ` · ${t('mostra_publica')}` : ''}
        </p>
        {!senseTema && (
        <details className="mt-4 rounded-md border border-stone-200 bg-stone-50 p-3">
          <summary className="cursor-pointer text-sm font-medium">
            {t('text_extret', { caracters: material.texto.length.toLocaleString(llengua === 'es' ? 'es-ES' : 'ca-ES') })}
          </summary>
          <p className="mt-2 text-xs text-stone-500">{t('text_extret_ajuda')}</p>
          <pre className="mt-2 max-h-96 overflow-auto whitespace-pre-wrap font-sans text-sm text-stone-800" data-testid="text-extret">
            {material.texto.slice(0, MOSTRA_TEXT)}
            {material.texto.length > MOSTRA_TEXT ? '…' : ''}
          </pre>
        </details>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-4">
          {material.estado === 'generando' ? (
            <Progres
              fase={material.progreso}
              inici={material.generacion_inicio}
              textos={{
                titol: t('generant'),
                passos: {
                  llegint: senseTema ? t('progres_llegint_curs') : t('progres_llegint'),
                  generant: t('progres_generant'),
                  comprovant: t('progres_comprovant'),
                },
                aprox: t('progres_aprox'),
                temps: t('progres_temps', { s: '{s}' }),
              }}
            />
          ) : senseTema ? null : (
            <BotoGenerar materialId={material.id} hiHaExercicis={exercicis.length > 0} />
          )}
          {material.estado === 'error' && (
            <p role="alert" className="text-sm text-red-700">
              {material.error === 'cap_exercici'
                ? t('error_cap_exercici')
                : material.error === 'cap_gramatica'
                  ? t('error_cap_gramatica')
                : material.error === 'sense_saldo'
                  ? t('error_sense_saldo')
                  : t('error_generacio')}
            </p>
          )}
        </div>
        {material.estado === 'generando' && <Refresca />}
      </section>

      {material.estado !== 'generando' && (
        <section className="targeta">
          <BotoGramatica materialId={material.id} senseTema={senseTema} />
        </section>
      )}

      {exercicis.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-baseline gap-4">
            <h2 className="text-lg font-semibold">{t('exercicis')}</h2>
            <p className="text-sm text-stone-600" data-testid="recompte">
              {t('recompte', recompte)}
            </p>
            <Link href="/banc" className="ml-auto text-sm text-teal-800 underline">
              {t('anar_al_banc')}
            </Link>
          </div>
          <p className="text-sm text-stone-600">{t('revisio_ajuda')}</p>
          {fitxes.map(({ f, exercici, desconegudes }, i) => (
            <TargetaExercici
              key={`${f.id}-${f.actualizado}`}
              id={f.id}
              numero={i + 1}
              estat={f.estado}
              model={f.modelo}
              exercici={exercici}
              criteris={criteris}
              desconegudes={desconegudes}
            />
          ))}
        </section>
      )}
    </div>
  );
}
