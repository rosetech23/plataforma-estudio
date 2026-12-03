// Generació d'exercicis amb Gemini (Vercel AI SDK v5). Sense dependències de Next: la mateixa funció
// la fan servir l'aplicació i la prova a cegues (eval/valencia/run.mjs).
import { generateObject, NoObjectGeneratedError, RetryError } from 'ai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import type { Curs } from '../curriculo/cursos.ts';
import { corregixExercici, type Canvi } from './corrector-valencia.ts';
import { diccionari, type Diccionari } from './diccionari.ts';
import { esquemaGramaticaIA, esquemaIA, normalitza, normalitzaGramatica, type Exercici, type TipusGramatica } from './esquema.ts';
import { consumDe, costUsd, type Consum } from './preus.ts';
import {
  construeixPrompt,
  construeixPromptGramatica,
  SISTEMA,
  SISTEMA_GRAMATICA,
  type CriteriPrompt,
  type UnitatPrompt,
} from './prompt.ts';
import { REGLA_GRAMATICA } from './regles-gramatica.ts';
import { comprovadorGemini, segonaComprovacio, type Comprovador, type Desacord } from './segona-comprovacio.ts';
import { verificaGramatica, type MotiuExercici, type Tancat } from './verifica-gramatica.ts';

export const MAX_CARACTERS_TROS = 60_000;

// Talla un text llarg en trossos per paràgrafs, sense passar de «max» caràcters cada un.
export function trosseja(text: string, max = MAX_CARACTERS_TROS): string[] {
  if (text.length <= max) return [text];
  const trossos: string[] = [];
  let actual = '';
  for (const p of text.split(/\n{2,}/)) {
    if (actual && actual.length + p.length + 2 > max) {
      trossos.push(actual);
      actual = '';
    }
    if (p.length > max) {
      for (let i = 0; i < p.length; i += max) trossos.push(p.slice(i, i + max));
    } else {
      actual = actual ? `${actual}\n\n${p}` : p;
    }
  }
  if (actual) trossos.push(actual);
  return trossos;
}

// Una crida al model (generateObject; els reintents interns per 429/503 no es facturen).
// Una crida que torna un objecte mal format sí que es factura: també es registra.
export type Crida = Consum & {
  model: string;
  ok: boolean;
  inici: string;
  ms: number;
  costUsd: number;
  error?: string;
};

export type ResultatGeneracio = {
  exercicis: Exercici[];
  descartats: number;
  model: string;
  tokensEntrada: number;
  tokensEixida: number;
  tokensRaonament: number;
  costUsd: number;
  crides: Crida[];
  ms: number;
  prompts: { sistema: string; prompt: string }[];
  crus: unknown[];
  // Formes centrals que el corrector ha canviat, per exercici (posició en «exercicis»).
  correccions: { exercici: number; canvis: Canvi[] }[];
};

// Raonament de cada model. Pro, en «low»: costa i tarda menys, i en la prova fa la mateixa feina.
// Els Flash, amb el valor per defecte de Google (raonament dinàmic).
function opcionsModel(model: string) {
  return model.includes('-pro') ? { google: { thinkingConfig: { thinkingLevel: 'low' as const } } } : undefined;
}

// Sense «parameter properties»: Node executa este fitxer directament (eval) i només admet sintaxi esborrable.
export class GeneracioError extends Error {
  readonly crides: Crida[];
  constructor(missatge: string, crides: Crida[]) {
    super(missatge);
    this.name = 'GeneracioError';
    this.crides = crides;
  }
}

function missatgeDe(e: unknown): string {
  const base = RetryError.isInstance(e) ? e.lastError : e;
  return (base instanceof Error ? base.message : String(base)).slice(0, 500);
}

export async function generaExercicis(o: {
  apiKey: string;
  models: string[]; // en ordre de preferència: si un està saturat, es prova el següent
  curs: Curs;
  criteris: CriteriPrompt[];
  unitat?: UnitatPrompt | null;
  material: string;
  nombre: number;
  temperatura?: number;
  timeoutMs?: number;
  onFase?: (fase: 'generant' | 'comprovant') => unknown;
}): Promise<ResultatGeneracio> {
  const google = createGoogleGenerativeAI({ apiKey: o.apiKey });
  const t0 = Date.now();
  const trossos = trosseja(o.material);
  await o.onFase?.('generant');
  const total = trossos.reduce((s, t) => s + t.length, 0);
  const res: ResultatGeneracio = {
    exercicis: [],
    descartats: 0,
    model: '',
    tokensEntrada: 0,
    tokensEixida: 0,
    tokensRaonament: 0,
    costUsd: 0,
    crides: [],
    ms: 0,
    prompts: [],
    crus: [],
    correccions: [],
  };
  const registra = (model: string, inici: number, consum: Consum, ok: boolean, error?: string) => {
    const crida: Crida = { model, ok, inici: new Date(inici).toISOString(), ms: Date.now() - inici, ...consum, costUsd: costUsd(model, consum) };
    if (error) crida.error = error;
    res.crides.push(crida);
    res.tokensEntrada += consum.entrada;
    res.tokensEixida += consum.eixida;
    res.tokensRaonament += consum.raonament;
    res.costUsd = Math.round((res.costUsd + crida.costUsd) * 1_000_000) / 1_000_000;
  };
  const schema = esquemaIA(o.criteris.map((c) => c.codi));
  for (const tros of trossos) {
    const nombre = Math.max(2, Math.round((o.nombre * tros.length) / total));
    const prompt = construeixPrompt({ curs: o.curs, criteris: o.criteris, unitat: o.unitat, material: tros, nombre });
    res.prompts.push({ sistema: SISTEMA, prompt });
    let darrerError: unknown = null;
    let fet = false;
    for (const model of o.models) {
      const inici = Date.now();
      try {
        const r = await generateObject({
          model: google(model),
          schema,
          system: SISTEMA,
          prompt,
          temperature: o.temperatura ?? 0.4,
          providerOptions: opcionsModel(model),
          maxRetries: 2,
          abortSignal: AbortSignal.timeout(o.timeoutMs ?? 240_000),
        });
        res.model = model;
        registra(model, inici, consumDe(r.usage), true);
        res.crus.push(r.object);
        for (const x of r.object.exercicis) {
          const e = normalitza(x);
          if (!e) {
            res.descartats++;
            continue;
          }
          // Les formes centrals unívoques es corregixen ací, en la mateixa funció que usa la prova.
          const { exercici, canvis } = corregixExercici(e);
          if (canvis.length) res.correccions.push({ exercici: res.exercicis.length, canvis });
          res.exercicis.push(exercici);
        }
        fet = true;
        break;
      } catch (e) {
        darrerError = e;
        registra(model, inici, consumDe(NoObjectGeneratedError.isInstance(e) ? e.usage : undefined), false, missatgeDe(e));
      }
    }
    if (!fet) throw new GeneracioError(missatgeDe(darrerError), res.crides);
  }
  await o.onFase?.('comprovant');
  res.ms = Date.now() - t0;
  return res;
}

// ── Gramàtica (pronoms febles i accentuació) ─────────────────────────────────────────────────────
// Cada exercici passa per: forma canònica → corrector de formes → comprovació amb el diccionari
// (verifica-gramatica.ts) → segona comprovació dels buits que depenen del context
// (segona-comprovacio.ts). El que no passa no ix, es diu per què i, si en falten, se'n demanen més.

export type MotiuRebuig = MotiuExercici | 'mal_format' | 'segona_comprovacio';

export type ResultatGramatica = ResultatGeneracio & {
  // Exercicis que no han eixit (posició en l'eixida crua de la IA de la ronda «ronda»).
  rebutjats: { exercici: number; motiu: MotiuRebuig; buit?: number; forma?: string; triada?: string | null; ronda?: number }[];
  // Buits tancats en els exercicis que sí que ixen (posició en «exercicis»).
  tancats: { exercici: number; buits: Tancat[] }[];
  // Buits comprovats per la segona comprovació, i en quants no ha coincidit (o ha dubtat).
  segona: { consultes: number; desacords: number };
  rondes: number;
};

export const BUITS_PER_EXERCICI = 6;
// Rondes com a molt: la primera i, si en falten, una més per a completar.
export const RONDES_GRAMATICA = 2;

type Processat = Pick<ResultatGramatica, 'exercicis' | 'descartats' | 'correccions' | 'rebutjats' | 'tancats'> & {
  // Posició en l'eixida crua de cada exercici que ix.
  origens: number[];
};

// De l'eixida crua de la IA al que passa la comprovació determinista: format, corrector de valencià,
// diccionari i la regla fixa de la retroalimentació. Separat perquè la prova (eval/gramatica) el puga
// tornar a passar sobre les mateixes eixides sense cap crida nova.
export function processaGramatica(
  dic: Diccionari,
  cru: { exercicis: Parameters<typeof normalitzaGramatica>[0][] },
  tipus: TipusGramatica,
): Processat {
  const res: Processat = { exercicis: [], descartats: 0, correccions: [], rebutjats: [], tancats: [], origens: [] };
  cru.exercicis.forEach((x, i) => {
    const e = normalitzaGramatica(x, tipus);
    if (!e) {
      res.descartats++;
      res.rebutjats.push({ exercici: i, motiu: 'mal_format' });
      return;
    }
    const { exercici, canvis } = corregixExercici(e);
    const v = verificaGramatica(dic, exercici);
    if (!v.ok) {
      res.descartats++;
      res.rebutjats.push({ exercici: i, motiu: v.motiu, buit: v.buit, forma: v.forma });
      return;
    }
    if (canvis.length) res.correccions.push({ exercici: res.exercicis.length, canvis });
    if (v.tancats.length) res.tancats.push({ exercici: res.exercicis.length, buits: v.tancats });
    res.exercicis.push({ ...v.exercici, retroalimentacio: REGLA_GRAMATICA[tipus] });
    res.origens.push(i);
  });
  return res;
}

// La segona comprovació sobre el que ha passat el diccionari. Els que no la passen ixen de la llista
// (i les posicions de «correccions» i «tancats» es tornen a comptar).
export async function comprovaGramatica(
  p: Processat,
  comprovador: Comprovador,
): Promise<Processat & { desacords: Desacord[]; consultes: number }> {
  const s = await segonaComprovacio(p.exercicis, comprovador);
  const nou = new Map<number, number>();
  const res: Processat & { desacords: Desacord[]; consultes: number } = {
    exercicis: [],
    descartats: p.descartats,
    correccions: [],
    rebutjats: [...p.rebutjats],
    tancats: [],
    origens: [],
    desacords: s.desacords,
    consultes: s.consultes,
  };
  s.exercicis.forEach((e, k) => {
    if (!s.queden[k]) {
      const d = s.desacords.find((x) => x.exercici === k)!;
      res.descartats++;
      res.rebutjats.push({ exercici: p.origens[k]!, motiu: 'segona_comprovacio', buit: d.buit, forma: d.correcta, triada: d.triada });
      return;
    }
    nou.set(k, res.exercicis.length);
    res.exercicis.push(e);
    res.origens.push(p.origens[k]!);
  });
  for (const c of p.correccions) if (nou.has(c.exercici)) res.correccions.push({ ...c, exercici: nou.get(c.exercici)! });
  for (const t of p.tancats) if (nou.has(t.exercici)) res.tancats.push({ ...t, exercici: nou.get(t.exercici)! });
  res.rebutjats.sort((a, b) => a.exercici - b.exercici);
  return res;
}

// Una crida de generació: la de veritat (Gemini) o una de prova.
export type CridaGramatica = (o: { prompt: string; nombre: number }) => Promise<{
  model: string;
  object: { exercicis: Parameters<typeof normalitzaGramatica>[0][] };
}>;

export async function generaGramatica(o: {
  apiKey: string;
  models: string[];
  curs: Curs;
  tipus: TipusGramatica;
  criteris: CriteriPrompt[];
  nombre: number;
  buits?: number;
  material?: string | null;
  temperatura?: number;
  timeoutMs?: number;
  // Rondes com a molt (la prova en fa una: una crida per curs i tipus, com diu l'oracle).
  rondes?: number;
  // Models de la segona comprovació (per defecte, els mateixos).
  modelsComprovacio?: string[];
  // Per als tests: substituïxen les crides a Gemini.
  comprovador?: Comprovador;
  crida?: CridaGramatica;
  // Per a la pantalla de progrés.
  onFase?: (fase: 'generant' | 'comprovant') => unknown;
}): Promise<ResultatGramatica> {
  const google = createGoogleGenerativeAI({ apiKey: o.apiKey });
  const dic = await diccionari();
  const t0 = Date.now();
  const res: ResultatGramatica = {
    exercicis: [],
    descartats: 0,
    model: '',
    tokensEntrada: 0,
    tokensEixida: 0,
    tokensRaonament: 0,
    costUsd: 0,
    crides: [],
    ms: 0,
    prompts: [],
    crus: [],
    correccions: [],
    rebutjats: [],
    tancats: [],
    segona: { consultes: 0, desacords: 0 },
    rondes: 0,
  };
  const registra = (model: string, inici: number, consum: Consum, ok: boolean, error?: string) => {
    const crida: Crida = { model, ok, inici: new Date(inici).toISOString(), ms: Date.now() - inici, ...consum, costUsd: costUsd(model, consum) };
    if (error) crida.error = error;
    res.crides.push(crida);
    res.tokensEntrada += consum.entrada;
    res.tokensEixida += consum.eixida;
    res.tokensRaonament += consum.raonament;
    res.costUsd = Math.round((res.costUsd + crida.costUsd) * 1_000_000) / 1_000_000;
  };
  const comprovador = o.comprovador ?? comprovadorGemini({ apiKey: o.apiKey, models: o.modelsComprovacio ?? o.models, registra });
  // El material només dona el tema de les frases: se'n passa el principi.
  const material = o.material ? o.material.slice(0, 12_000) : null;
  const schema = esquemaGramaticaIA(o.criteris.map((c) => c.codi));
  const crida: CridaGramatica =
    o.crida ??
    (async ({ prompt }) => {
      let darrerError: unknown = null;
      for (const model of o.models) {
        const inici = Date.now();
        try {
          const r = await generateObject({
            model: google(model),
            schema,
            system: SISTEMA_GRAMATICA,
            prompt,
            temperature: o.temperatura ?? 0.4,
            providerOptions: opcionsModel(model),
            maxRetries: 2,
            abortSignal: AbortSignal.timeout(o.timeoutMs ?? 240_000),
          });
          registra(model, inici, consumDe(r.usage), true);
          return { model, object: r.object };
        } catch (e) {
          darrerError = e;
          registra(model, inici, consumDe(NoObjectGeneratedError.isInstance(e) ? e.usage : undefined), false, missatgeDe(e));
        }
      }
      throw new GeneracioError(missatgeDe(darrerError), res.crides);
    });

  const rondes = o.rondes ?? RONDES_GRAMATICA;
  for (let ronda = 0; ronda < rondes && res.exercicis.length < o.nombre; ronda++) {
    // La primera ronda demana els que calen; les altres, els que falten i un de marge.
    const nombre = ronda === 0 ? o.nombre : o.nombre - res.exercicis.length + 1;
    const prompt = construeixPromptGramatica({ curs: o.curs, tipus: o.tipus, criteris: o.criteris, nombre, buits: o.buits ?? BUITS_PER_EXERCICI, material });
    res.prompts.push({ sistema: SISTEMA_GRAMATICA, prompt });
    await o.onFase?.('generant');
    let r: Awaited<ReturnType<CridaGramatica>>;
    try {
      r = await crida({ prompt, nombre });
    } catch (e) {
      // Si falla una ronda per a completar, ixen els que ja hi ha.
      if (ronda === 0 || !res.exercicis.length) throw e;
      break;
    }
    res.rondes++;
    res.model ||= r.model;
    res.crus.push(r.object);
    await o.onFase?.('comprovant');
    const c = await comprovaGramatica(processaGramatica(dic, r.object, o.tipus), comprovador);
    res.segona.consultes += c.consultes;
    res.segona.desacords += c.desacords.length;
    res.descartats += c.descartats;
    for (const x of c.rebutjats) res.rebutjats.push({ ...x, ronda });
    const cap = o.nombre - res.exercicis.length;
    c.exercicis.slice(0, cap).forEach((e, k) => {
      const corr = c.correccions.find((x) => x.exercici === k);
      if (corr) res.correccions.push({ ...corr, exercici: res.exercicis.length });
      const tanc = c.tancats.find((x) => x.exercici === k);
      if (tanc) res.tancats.push({ ...tanc, exercici: res.exercicis.length });
      res.exercicis.push(e);
    });
  }
  res.ms = Date.now() - t0;
  return res;
}
