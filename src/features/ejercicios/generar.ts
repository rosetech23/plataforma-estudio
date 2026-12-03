// Generació d'exercicis amb Gemini (Vercel AI SDK v5). Sense dependències de Next: la mateixa funció
// la fan servir l'aplicació i la prova a cegues (eval/valencia/run.mjs).
import { generateObject, NoObjectGeneratedError, RetryError } from 'ai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import type { Curs } from '../curriculo/cursos.ts';
import { corregixExercici, type Canvi } from './corrector-valencia.ts';
import { esquemaIA, normalitza, type Exercici } from './esquema.ts';
import { consumDe, costUsd, type Consum } from './preus.ts';
import { construeixPrompt, SISTEMA, type CriteriPrompt, type UnitatPrompt } from './prompt.ts';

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
}): Promise<ResultatGeneracio> {
  const google = createGoogleGenerativeAI({ apiKey: o.apiKey });
  const t0 = Date.now();
  const trossos = trosseja(o.material);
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
  res.ms = Date.now() - t0;
  return res;
}
