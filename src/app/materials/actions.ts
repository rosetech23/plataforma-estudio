'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { after } from 'next/server';
import { z } from 'zod';
import { CURSOS, esCurs } from '@/features/curriculo/cursos';
import { motiuInvalid, TIPUS, type Exercici, type Parella } from '@/features/ejercicios/esquema';
import { GeneracioError, generaExercicis } from '@/features/ejercicios/generar';
import { mostraPerCurs } from '@/features/material/mostres';
import { env, models } from '@/lib/env';
import { estatPla } from '@/lib/ia/pla-pagament';
import { sessio } from '@/lib/sessio';
import { supabaseAdmin } from '@/lib/supabase/admin';

const NOMBRE_EXERCICIS = 10;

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

export type EstatAccio = { ok: boolean; error?: string } | null;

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

  await sb.from('materiales').update({ estado: 'generando', error: null }).eq('id', material.id);
  const idPerCodi = new Map(criteris.map((c) => [c.codigo, c.id]));

  after(async () => {
    const admin = supabaseAdmin();
    const t0 = Date.now();
    try {
      const r = await generaExercicis({
        apiKey: env().GEMINI_API_KEY,
        models: models(),
        curs: material.curso,
        criteris: criteris.map((c) => ({ codi: c.codigo, text: c.texto_va })),
        unitat,
        material: material.texto,
        nombre: NOMBRE_EXERCICIS,
      });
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
        .update({ estado: files.length ? 'generado' : 'error', error: files.length ? null : 'cap_exercici' })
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
      await admin.from('materiales').update({ estado: 'error', error: codi }).eq('id', material.id);
    }
  });

  revalidatePath(`/materials/${material.id}`);
  return { ok: true };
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

  const { data: fila } = await sb.from('ejercicios').select('id, curso, material_id, departamento_id').eq('id', id).maybeSingle();
  const actual = fila as { id: string; curso: string; material_id: string | null; departamento_id: string } | null;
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
  }
  if (accio !== 'descartar') {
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

  const canvis: Record<string, unknown> = {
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
