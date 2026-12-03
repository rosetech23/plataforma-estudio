// Segona comprovació dels buits de gramàtica que depenen del context (Rosa, 3-12-2026 a les 21:31).
//
// El diccionari diu si una forma existix, però no si és la que va en eixa frase: «història» i
// «historia» (d'historiar) existixen totes dos, i «entendre-ho» és una forma bona que no va si el
// referent és masculí. Una crida nova, que NO veu la resposta del generador, llig cada frase i tria
// entre les opcions (en ordre alfabètic), o diu que dubta; i diu si la frase, amb la forma que ha
// triat, és correcta.
//  - Si tria la mateixa forma que el generador i la frase és correcta, el buit ix com qualsevol altre:
//    sense marca i sense casella.
//  - Si no, l'exercici no ix i se'n genera un altre. El buit no es pot tancar: deixaria en el text una
//    paraula que potser està malament. Davant del dubte, no ix.
// Res no espera la professora: pot editar, però no ha de confirmar res.
//
// Es comproven tots els buits de pronoms febles i els d'accentuació amb homògrafs. Els altres
// d'accentuació només tenen una paraula real entre les opcions, i això ja ho garantix el diccionari.
// Sense dependències de Next: la fan servir l'aplicació, els tests i eval/gramatica.
import { generateObject, NoObjectGeneratedError, RetryError } from 'ai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { z } from 'zod';
import { MARCA_BUIT, type Desplegable, type Exercici } from './esquema.ts';
import { consumDe, type Consum } from './preus.ts';

// El que veu el comprovador: la frase amb el buit i les opcions. Res més (ni quina és la correcta,
// ni l'explicació, ni el prompt del generador).
export type Consulta = { id: string; frase: string; opcions: string[] };
// «forma» null: dubta (en poden anar dos o cap) o ha respost una cosa que no és cap opció.
export type Veredicte = { forma: string | null; fraseCorrecta: boolean };
export type Comprovador = (consultes: Consulta[]) => Promise<Map<string, Veredicte>>;

export type Desacord = {
  exercici: number;
  buit: number;
  correcta: string;
  triada: string | null;
  fraseCorrecta: boolean;
};

const desplegablesDe = (e: Exercici): Desplegable[] => ('desplegables' in e.solucio ? e.solucio.desplegables : []);

export const calComprovar = (e: Exercici, d: Desplegable) =>
  e.tipus === 'pronoms_febles' || (e.tipus === 'accentuacio' && (d.homografs?.length ?? 0) > 0);

// El text de l'exercici amb el buit «i» marcat i els altres omplits amb la seua resposta correcta;
// d'ell, la frase on és el buit (i l'anterior, si la frase és molt curta, per a tindre context).
// La línia d'instrucció de l'enunciat no hi entra si el buit no hi és.
export function fraseDelBuit(enunciat: string, ds: Desplegable[], i: number): string {
  const trossos = enunciat.split(MARCA_BUIT);
  let text = '';
  for (let k = 0; k < trossos.length; k++) {
    text += trossos[k];
    if (k < ds.length) text += k === i ? MARCA_BUIT : ds[k]!.correcta;
  }
  const frases = text.match(/[^.!?…\n]+(?:[.!?…]+["»”)]*|\n|$)/g) ?? [text];
  const on = frases.findIndex((f) => f.includes(MARCA_BUIT));
  if (on < 0) return text.trim();
  const frase = frases[on]!.trim();
  return frase.length < 40 && on > 0 ? `${frases[on - 1]!.trim()} ${frase}` : frase;
}

// Les consultes d'una llista d'exercicis: una per buit que cal comprovar. Les opcions van en ordre
// alfabètic, perquè l'ordre no diga quina és la del generador.
export function consultesDe(es: Exercici[]): { consultes: Consulta[]; on: { exercici: number; buit: number }[] } {
  const consultes: Consulta[] = [];
  const on: { exercici: number; buit: number }[] = [];
  es.forEach((e, x) => {
    const ds = desplegablesDe(e);
    ds.forEach((d, b) => {
      if (!calComprovar(e, d)) return;
      const opcions = [...new Set([d.correcta, ...d.distractors])].sort((a, c) => a.localeCompare(c, 'ca'));
      consultes.push({ id: `${x}.${b}`, frase: fraseDelBuit(e.enunciat, ds, b), opcions });
      on.push({ exercici: x, buit: b });
    });
  });
  return { consultes, on };
}

// Aplica la segona comprovació. Torna quins exercicis queden (en el mateix ordre) i els desacords.
// Els que queden ixen sense «homografs» (només servixen per a decidir què es comprova).
export async function segonaComprovacio(
  es: Exercici[],
  comprovador: Comprovador,
): Promise<{ exercicis: Exercici[]; queden: boolean[]; desacords: Desacord[]; consultes: number }> {
  const { consultes, on } = consultesDe(es);
  const veredictes = consultes.length ? await comprovador(consultes) : new Map<string, Veredicte>();
  const queden = es.map(() => true);
  const desacords: Desacord[] = [];
  consultes.forEach((c, k) => {
    const { exercici, buit } = on[k]!;
    const d = desplegablesDe(es[exercici]!)[buit]!;
    const v = veredictes.get(c.id) ?? { forma: null, fraseCorrecta: false };
    if (v.forma === d.correcta && v.fraseCorrecta) return;
    queden[exercici] = false;
    desacords.push({ exercici, buit, correcta: d.correcta, triada: v.forma, fraseCorrecta: v.fraseCorrecta });
  });
  const exercicis = es.map((e) => {
    if (!('desplegables' in e.solucio)) return e;
    return {
      ...e,
      solucio: {
        desplegables: e.solucio.desplegables.map((d) => {
          const net = { ...d };
          delete net.homografs;
          return net;
        }),
      },
    };
  });
  return { exercicis, queden, desacords, consultes: consultes.length };
}

// ── El comprovador amb Gemini ────────────────────────────────────────────────────────────────────

export const SISTEMA_COMPROVACIO = `Eres professor o professora de Valencià i corrector. Coneixes la normativa de l'Acadèmia Valenciana de la Llengua (AVL): la Gramàtica normativa valenciana i el Diccionari normatiu valencià. Les formes pròpies del valencià són correctes (este, eixir, tindre, meua, servisc, parle, conéixer, café). Contestes amb precisió i, si no n'estàs segur, ho dius.`;

export function construeixPromptComprovacio(consultes: Consulta[]): string {
  return [
    `Cada frase té un buit (${MARCA_BUIT}) i unes opcions. Per a cada frase:`,
    "- «forma»: l'opció que hi va segons el sentit de la frase i la normativa de l'AVL, escrita exactament com en la llista. Si hi poden anar dos opcions o més, o cap, escriu «dubte».",
    "- «frase_correcta»: true si la frase, amb la forma que has triat posada en el buit, no té cap falta; false si en té alguna (en qualsevol lloc de la frase) o si has escrit «dubte».",
    'Respon a totes les frases, amb el mateix «id».',
    '',
    JSON.stringify(consultes),
  ].join('\n');
}

const esquemaComprovacio = z.object({
  respostes: z.array(z.object({ id: z.string(), forma: z.string(), frase_correcta: z.boolean() })),
});

export type RegistraCrida = (model: string, inici: number, consum: Consum, ok: boolean, error?: string) => void;

// Llig la resposta: una forma que no és cap opció (o «dubte») compta com a dubte.
export function interpretaRespostes(consultes: Consulta[], respostes: z.infer<typeof esquemaComprovacio>['respostes']) {
  const perId = new Map(consultes.map((c) => [c.id, c]));
  const eixida = new Map<string, Veredicte>();
  for (const r of respostes) {
    const c = perId.get(r.id);
    if (!c || eixida.has(r.id)) continue;
    const forma = c.opcions.find((o) => o === r.forma.trim()) ?? null;
    eixida.set(r.id, { forma, fraseCorrecta: forma !== null && r.frase_correcta });
  }
  return eixida;
}

function missatgeDe(e: unknown): string {
  const base = RetryError.isInstance(e) ? e.lastError : e;
  return (base instanceof Error ? base.message : String(base)).slice(0, 500);
}

// Una crida per lot (totes les frases d'una generació), a temperatura 0. Si un model falla es prova el
// següent; si fallen tots, cap buit no queda comprovat i, per tant, cap exercici que en depenga no ix.
export function comprovadorGemini(o: {
  apiKey: string;
  models: string[];
  registra?: RegistraCrida;
  timeoutMs?: number;
}): Comprovador {
  const google = createGoogleGenerativeAI({ apiKey: o.apiKey });
  return async (consultes) => {
    for (const model of o.models) {
      const inici = Date.now();
      try {
        const r = await generateObject({
          model: google(model),
          schema: esquemaComprovacio,
          system: SISTEMA_COMPROVACIO,
          prompt: construeixPromptComprovacio(consultes),
          temperature: 0,
          providerOptions: model.includes('-pro') ? { google: { thinkingConfig: { thinkingLevel: 'low' as const } } } : undefined,
          maxRetries: 2,
          abortSignal: AbortSignal.timeout(o.timeoutMs ?? 120_000),
        });
        o.registra?.(model, inici, consumDe(r.usage), true);
        return interpretaRespostes(consultes, r.object.respostes);
      } catch (e) {
        o.registra?.(model, inici, consumDe(NoObjectGeneratedError.isInstance(e) ? e.usage : undefined), false, missatgeDe(e));
      }
    }
    return new Map();
  };
}
