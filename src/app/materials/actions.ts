'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { after } from 'next/server';
import { z } from 'zod';
import { CURSOS, esCurs, NOM_CURS, type Curs } from '@/features/curriculo/cursos';
import { diccionari } from '@/features/ejercicios/diccionari';
import { apostrofs, esGramatica, motiuInvalid, Solucio, TIPUS, TIPUS_GRAMATICA, type Desplegable, type Exercici, type Parella } from '@/features/ejercicios/esquema';
import { verificaGramatica } from '@/features/ejercicios/verifica-gramatica';
import { estatInicialGramatica } from '@/features/ejercicios/aprovacio';
import { GeneracioError, generaExercicis, generaGramatica, type ResultatGeneracio } from '@/features/ejercicios/generar';
import { mostraPerCurs } from '@/features/material/mostres';
import { env, models, modelsComprovacio } from '@/lib/env';
import { estatPla } from '@/lib/ia/pla-pagament';
import { sessio } from '@/lib/sessio';
import { supabaseAdmin } from '@/lib/supabase/admin';

const NOMBRE_EXERCICIS = 10;
const NOMBRE_GRAMATICA = 4; // exercicis de 6 buits per crida: dos o tres dies de repàs

// Tema públic de mostra (Viquipèdia, CC BY-SA): es pot processar encara que la clau estiga en el
// pla gratuït. L'insereix el servidor amb service_role perquè és l'únic que pot marcar-lo públic.
export async function creaMostraPublica(dades: FormData) {
  const curs = dades.get('curs');
  if (!esCurs(curs)) return;
  const { user, departament } = await sessio();
  if (!departament) return;
  const mostra = mostraPerCurs(curs);
  const { data, error } = await supabaseAdmin()
    .from('materiales')
    .insert({
      departamento_id: departament.id,
      subido_por: user.id,
      titulo: `${mostra.titol} (mostra pública)`,
      curso: curs,
      nombre_fichero: mostra.font,
      tipo_fichero: 'text',
      tamano: mostra.text.length,
      texto: mostra.text,
      muestra_publica: true,
    })
    .select('id')
    .single();
  if (error || !data) throw new Error('No s’ha pogut crear la mostra');
  redirect(`/materials/${(data as { id: string }).id}`);
}

const Material = z.object({
  id: z.string(),
  departamento_id: z.string(),
  curso: z.enum(CURSOS),
  unidad_id: z.string().nullable(),
  muestra_publica: z.boolean(),
  texto: z.string(),
});

// La generació es fa després de respondre (after): es guarden els exercicis, el consum i l'estat del
// material. La comparteixen els exercicis del tema i els de gramàtica.
// Estat amb què naixen: els del tema, «propuesto» (la professora els aprova abans d'exportar); els de
// gramàtica, segons aprovacio.ts: «aprobado» només els tipus que han passat la prova a cegues (només
// es guarden els que passen el diccionari i la segona comprovació); la resta, «propuesto». Sense
// revisado_por: els ha aprovat el sistema, no una persona.
type MaterialGen = { id: string; departamento_id: string; curso: Curs; unidad_id: string | null };
function enSegonPla(
  material: MaterialGen,
  userId: string,
  idPerCodi: Map<string, string>,
  errorBuit: 'cap_exercici' | 'cap_gramatica',
  estat: 'propuesto' | 'aprobado',
  genera: (onFase: (fase: 'generant' | 'comprovant') => Promise<void>) => Promise<ResultatGeneracio>,
) {
  const user = { id: userId };
  after(async () => {
    const admin = supabaseAdmin();
    const t0 = Date.now();
    // El pas en què va, per a la pantalla de progrés. Si falla l'escriptura, la generació continua.
    const onFase = async (fase: 'generant' | 'comprovant') => {
      await admin.from('materiales').update({ progreso: fase }).eq('id', material.id);
    };
    try {
      const r = await genera(onFase);
      const files = r.exercicis.map((e, i) => ({
        departamento_id: material.departamento_id,
        material_id: material.id,
        criterio_id: e.criteri ? (idPerCodi.get(e.criteri) ?? null) : null,
        unidad_id: material.unidad_id,
        curso: material.curso,
        tipo: e.tipus,
        enunciado: e.enunciat,
        opciones: e.opcions,
        solucion: e.solucio,
        retroalimentacion: e.retroalimentacio,
        idioma: 'va',
        estado: estat,
        modelo: r.model,
        creado_por: user.id,
        orden: i,
      }));
      if (files.length) {
        const { error } = await admin.from('ejercicios').insert(files);
        if (error) throw new Error(error.message);
      }
      await admin.from('generaciones').insert({
        departamento_id: material.departamento_id,
        material_id: material.id,
        modelo: r.model,
        tokens_entrada: r.tokensEntrada,
        tokens_salida: r.tokensEixida,
        tokens_razonamiento: r.tokensRaonament,
        coste_usd: r.costUsd,
        llamadas: r.crides,
        duracion_ms: r.ms,
        ejercicios: files.length,
        estado: 'ok',
      });
      await admin
        .from('materiales')
        .update({ estado: files.length ? 'generado' : 'error', error: files.length ? null : errorBuit, progreso: null })
        .eq('id', material.id);
    } catch (e) {
      const missatge = e instanceof Error ? e.message : String(e);
      // Les crides fallides també poden haver costat (un objecte mal format es factura).
      const crides = e instanceof GeneracioError ? e.crides : [];
      const suma = (k: 'entrada' | 'eixida' | 'raonament') => crides.reduce((t, c) => t + c[k], 0);
      await admin.from('generaciones').insert({
        departamento_id: material.departamento_id,
        material_id: material.id,
        modelo: crides.at(-1)?.model ?? models()[0] ?? 'desconegut',
        tokens_entrada: suma('entrada'),
        tokens_salida: suma('eixida'),
        tokens_razonamiento: suma('raonament'),
        coste_usd: crides.reduce((t, c) => t + c.costUsd, 0),
        llamadas: crides,
        duracion_ms: Date.now() - t0,
        ejercicios: 0,
        estado: 'error',
        error: missatge.slice(0, 1000),
      });
      // Codi traduïble per a la interfície: sense saldo, o error genèric de generació.
      const codi = /prepayment credits are depleted|402/i.test(missatge) ? 'sense_saldo' : missatge.slice(0, 500);
      await admin.from('materiales').update({ estado: 'error', error: codi, progreso: null }).eq('id', material.id);
    }
  });
}

// En encarregar una generació: primer es llig el tema (o el curs, en un repàs sense tema).
const INICI_GENERACIO = () => ({ estado: 'generando', error: null, progreso: 'llegint', generacion_inicio: new Date().toISOString() });

// Marca el material com a «generando» amb la sessió del professor. Si no s'ha pogut (permís, RLS),
// no es genera: abans fallava en silenci i la pàgina no mostrava mai el progrés.
async function iniciaGeneracio(sb: Awaited<ReturnType<typeof sessio>>['sb'], id: string): Promise<boolean> {
  const { data, error } = await sb.from('materiales').update(INICI_GENERACIO()).eq('id', id).select('id');
  if (error || data?.length !== 1) {
    console.error(`iniciaGeneracio ${id}: ${error ? `${error.code} ${error.message}` : 'cap fila actualitzada'}`);
    return false;
  }
  return true;
}

export type EstatAccio = { ok: boolean; error?: string; buit?: number; forma?: string } | null;

// Encarrega la generació i torna de seguida: la feina es fa després de respondre (after) i la
// pàgina es refresca sola mentre el material està «generando».
export async function generar(_previ: EstatAccio, dades: FormData): Promise<EstatAccio> {
  const id = String(dades.get('material') ?? '');
  const { sb, user } = await sessio();
  const { data } = await sb
    .from('materiales')
    .select('id, departamento_id, curso, unidad_id, muestra_publica, texto')
    .eq('id', id)
    .maybeSingle();
  const m = Material.safeParse(data);
  if (!m.success) return { ok: false, error: 'no_trobat' };
  const material = m.data;

  // El material privat només es processa amb el pla de pagament; i sense saldo no es genera res.
  const pla = await estatPla();
  if (pla === 'sense_saldo') return { ok: false, error: 'sense_saldo' };
  if (!material.muestra_publica && pla !== 'pagament') {
    return { ok: false, error: pla === 'gratuit' ? 'pla_gratuit' : 'pla_desconegut' };
  }

  const { data: dep } = await sb.from('departamentos').select('materia').eq('id', material.departamento_id).single();
  const materia = (dep as { materia: string } | null)?.materia;
  const { data: crits } = await sb
    .from('criterios')
    .select('id, codigo, texto_va')
    .eq('materia', materia ?? '')
    .contains('cursos', [material.curso]);
  const criteris = z.array(z.object({ id: z.string(), codigo: z.string(), texto_va: z.string() })).parse(crits ?? []);
  if (criteris.length === 0) return { ok: false, error: 'sense_criteris' };

  // La unitat ve de la programació del departament (dada privada): només s'envia a la IA quan el
  // material és privat, és a dir, quan ja s'ha comprovat que el pla és de pagament.
  let unitat: { numero: number; titol: string; criteris: string[] } | null = null;
  if (material.unidad_id && !material.muestra_publica) {
    const { data: u } = await sb.from('unidades').select('numero, titulo, criterios').eq('id', material.unidad_id).maybeSingle();
    const fila = u as { numero: number; titulo: string; criterios: string[] } | null;
    if (fila) unitat = { numero: fila.numero, titol: fila.titulo, criteris: fila.criterios };
  }

  if (!(await iniciaGeneracio(sb, material.id))) return { ok: false, error: 'servidor' };
  const idPerCodi = new Map(criteris.map((c) => [c.codigo, c.id]));

  enSegonPla(material, user.id, idPerCodi, 'cap_exercici', 'propuesto', (onFase) =>
    generaExercicis({
      onFase,
      apiKey: env().GEMINI_API_KEY,
      models: models(),
      curs: material.curso,
      criteris: criteris.map((c) => ({ codi: c.codigo, text: c.texto_va })),
      unitat,
      material: material.texto,
      nombre: NOMBRE_EXERCICIS,
    }),
  );

  revalidatePath(`/materials/${material.id}`);
  return { ok: true };
}

// Exercicis de gramàtica (pronoms febles o accentuació) sobre un material, o sense tema si el material
// és un repàs de gramàtica (tipo_fichero «gramatica», sense text).
export async function generarGramatica(_previ: EstatAccio, dades: FormData): Promise<EstatAccio> {
  const id = String(dades.get('material') ?? '');
  const tipus = z.enum(TIPUS_GRAMATICA).safeParse(dades.get('tipus'));
  if (!tipus.success) return { ok: false, error: 'tipus_gramatica' };
  const { sb, user } = await sessio();
  const { data } = await sb
    .from('materiales')
    .select('id, departamento_id, curso, unidad_id, muestra_publica, texto, tipo_fichero')
    .eq('id', id)
    .maybeSingle();
  const m = Material.extend({ tipo_fichero: z.string().nullable() }).safeParse(data);
  if (!m.success) return { ok: false, error: 'no_trobat' };
  const material = m.data;
  const senseTema = material.tipo_fichero === 'gramatica';

  const pla = await estatPla();
  if (pla === 'sense_saldo') return { ok: false, error: 'sense_saldo' };
  // Sense tema no s'envia res del departament (només el curs i els criteris oficials).
  if (!senseTema && !material.muestra_publica && pla !== 'pagament') {
    return { ok: false, error: pla === 'gratuit' ? 'pla_gratuit' : 'pla_desconegut' };
  }
  const { data: dep } = await sb.from('departamentos').select('materia').eq('id', material.departamento_id).single();
  const materia = (dep as { materia: string } | null)?.materia;
  const { data: crits } = await sb
    .from('criterios')
    .select('id, codigo, texto_va')
    .eq('materia', materia ?? '')
    .contains('cursos', [material.curso]);
  const criteris = z.array(z.object({ id: z.string(), codigo: z.string(), texto_va: z.string() })).parse(crits ?? []);
  if (criteris.length === 0) return { ok: false, error: 'sense_criteris' };

  if (!(await iniciaGeneracio(sb, material.id))) return { ok: false, error: 'servidor' };
  enSegonPla(material, user.id, new Map(criteris.map((c) => [c.codigo, c.id])), 'cap_gramatica', estatInicialGramatica(tipus.data), (onFase) =>
    generaGramatica({
      onFase,
      apiKey: env().GEMINI_API_KEY,
      models: models(),
      modelsComprovacio: modelsComprovacio(),
      curs: material.curso,
      tipus: tipus.data,
      criteris: criteris.map((c) => ({ codi: c.codigo, text: c.texto_va })),
      nombre: NOMBRE_GRAMATICA,
      material: senseTema ? null : material.texto,
    }),
  );
  revalidatePath(`/materials/${material.id}`);
  return { ok: true };
}

// Crea un repàs de gramàtica sense tema per a un curs i obri la seua pàgina.
export async function creaRepasGramatica(dades: FormData) {
  const curs = dades.get('curs');
  if (!esCurs(curs)) return;
  const { user, departament } = await sessio();
  if (!departament) return;
  const { data, error } = await supabaseAdmin()
    .from('materiales')
    .insert({
      departamento_id: departament.id,
      subido_por: user.id,
      titulo: `Repàs de gramàtica · ${NOM_CURS[curs].va}`,
      curso: curs,
      tipo_fichero: 'gramatica',
      tamano: 0,
      texto: '',
    })
    .select('id')
    .single();
  if (error || !data) throw new Error('No s’ha pogut crear el repàs de gramàtica');
  redirect(`/materials/${(data as { id: string }).id}`);
}

const linies = (v: FormDataEntryValue | null) =>
  String(v ?? '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

// Desa els canvis d'un exercici i, si cal, l'aprova, el descarta o el torna a proposar.
export async function desaExercici(_previ: EstatAccio, dades: FormData): Promise<EstatAccio> {
  const id = String(dades.get('id') ?? '');
  const accio = String(dades.get('accio') ?? 'desar');
  if (!['desar', 'aprovar', 'descartar', 'proposar'].includes(accio)) return { ok: false, error: 'accio' };
  const tipus = z.enum(TIPUS).safeParse(dades.get('tipus'));
  if (!tipus.success) return { ok: false, error: 'tipus' };
  const { sb, user } = await sessio();

  const { data: fila } = await sb.from('ejercicios').select('id, curso, material_id, departamento_id, solucion').eq('id', id).maybeSingle();
  const actual = fila as { id: string; curso: string; material_id: string | null; departamento_id: string; solucion: unknown } | null;
  if (!actual) return { ok: false, error: 'no_trobat' };

  const enunciat = String(dades.get('enunciat') ?? '').trim();
  const retroalimentacio = String(dades.get('retroalimentacio') ?? '').trim();
  const codi = String(dades.get('criteri') ?? '').trim();
  let e: Exercici;
  const base = { criteri: codi || null, enunciat, retroalimentacio };
  switch (tipus.data) {
    case 'test': {
      const opcions = dades.getAll('opcio').map((o) => String(o).trim());
      const correcta = Number(dades.get('correcta'));
      e = { ...base, tipus: 'test', opcions: opcions.filter(Boolean), solucio: { correcta: Number.isInteger(correcta) ? correcta : -1 } };
      // Si s'han buidat opcions, la correcta es recalcula sobre les que queden.
      const textCorrecta = opcions[correcta];
      e.solucio = { correcta: textCorrecta ? (e.opcions ?? []).indexOf(textCorrecta) : -1 };
      break;
    }
    case 'vertader_fals':
      e = { ...base, tipus: 'vertader_fals', opcions: null, solucio: { valor: dades.get('valor') === 'true' } };
      break;
    case 'resposta_curta':
      e = { ...base, tipus: 'resposta_curta', opcions: null, solucio: { respostes: linies(dades.get('respostes')) } };
      break;
    case 'emparellar': {
      const esq = dades.getAll('esquerra').map((x) => String(x).trim());
      const dre = dades.getAll('dreta').map((x) => String(x).trim());
      const parelles: Parella[] = esq
        .map((esquerra, i) => ({ esquerra, dreta: dre[i] ?? '' }))
        .filter((p) => p.esquerra && p.dreta);
      e = { ...base, tipus: 'emparellar', opcions: null, solucio: { parelles } };
      break;
    }
    case 'omplir_buits':
      e = { ...base, tipus: 'omplir_buits', opcions: null, solucio: { buits: linies(dades.get('buits')) } };
      break;
    case 'pronoms_febles':
    case 'accentuacio': {
      // Una línia per buit: «correcta | distractor | distractor». En l'accentuació els distractors els
      // torna a fer la comprovació. Les explicacions es mantenen si la correcta no ha canviat.
      const abans = Solucio.safeParse(actual.solucion);
      const previs = abans.success && 'desplegables' in abans.data ? abans.data.desplegables : [];
      const desplegables: Desplegable[] = linies(dades.get('buits')).map((l, i) => {
        const [correcta = '', ...resta] = l.split('|').map((x) => apostrofs(x.trim()));
        const previ = previs[i];
        return {
          correcta,
          distractors: tipus.data === 'accentuacio' ? [] : resta.filter(Boolean),
          ...(previ?.explicacio && previ.correcta === correcta ? { explicacio: previ.explicacio } : {}),
        };
      });
      e = { ...base, enunciat: apostrofs(enunciat), tipus: tipus.data, opcions: null, solucio: { desplegables } };
      break;
    }
  }
  if (accio !== 'descartar' && (e.tipus === 'pronoms_febles' || e.tipus === 'accentuacio')) {
    // Res de gramàtica es guarda sense comprovar, tampoc el que edita la professora.
    const v = verificaGramatica(await diccionari(), e);
    if (!v.ok) return { ok: false, error: `gramatica_${v.motiu}`, buit: v.buit, forma: v.forma };
    // La professora és qui decidix la correcta: les seues edicions passen pel diccionari, però no per la
    // segona comprovació. Els homògrafs només servixen en generar: no es guarden.
    e = v.exercici;
    if ('desplegables' in e.solucio) {
      const desplegables = e.solucio.desplegables.map((d) => {
        const net = { ...d };
        delete net.homografs;
        return net;
      });
      e = { ...e, solucio: { desplegables } };
    }
  } else if (accio !== 'descartar') {
    const motiu = motiuInvalid(e);
    if (motiu) return { ok: false, error: motiu };
  }

  let criterioId: string | null = null;
  if (e.criteri) {
    const { data: c } = await sb
      .from('criterios')
      .select('id')
      .eq('codigo', e.criteri)
      .contains('cursos', [actual.curso])
      .limit(1)
      .maybeSingle();
    criterioId = (c as { id: string } | null)?.id ?? null;
    if (!criterioId) return { ok: false, error: 'criteri_inexistent' };
  }

  const canvis: Record<string, unknown> =
    accio === 'descartar' && esGramatica(e.tipus)
      ? {}
      : {
          criterio_id: criterioId,
          enunciado: e.enunciat,
          opciones: e.opcions,
          solucion: e.solucio,
          retroalimentacion: e.retroalimentacio,
        };
  if (accio === 'aprovar' || accio === 'descartar' || accio === 'proposar') {
    canvis.estado = accio === 'aprovar' ? 'aprobado' : accio === 'descartar' ? 'descartado' : 'propuesto';
    canvis.revisado_por = accio === 'proposar' ? null : user.id;
    canvis.revisado_en = accio === 'proposar' ? null : new Date().toISOString();
  }
  const { error } = await sb.from('ejercicios').update(canvis).eq('id', id);
  if (error) return { ok: false, error: 'servidor' };
  if (actual.material_id) revalidatePath(`/materials/${actual.material_id}`);
  revalidatePath('/banc');
  return { ok: true };
}
