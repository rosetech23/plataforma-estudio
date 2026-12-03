import { z } from 'zod';

const Esquema = z.object({
  SUPABASE_URL: z.url(),
  SUPABASE_ANON_KEY: z.string().min(20),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20),
  GEMINI_API_KEY: z.string().min(20),
  // Models de generació, en ordre: el primer és el de la demo, guanyador de la ronda 2 de la prova a
  // cegues (eval/valencia/ronda-2: gemini-3.8-flash, 27/30). Si està saturat, es prova el següent.
  GEMINI_MODELS: z.string().default('gemini-3.8-flash,gemini-3.6-flash,gemini-3.5-flash-lite'),
  // Models de la segona comprovació de la gramàtica: un altre model que el generador, perquè els seus
  // errors no vagen correlacionats (eval/gramatica/segona: Pro i Flash, 32/32 cada un).
  GEMINI_MODELS_COMPROVACIO: z.string().default('gemini-3.1-pro-preview,gemini-3.8-flash'),
  // Model que delata si la clau té el pla de pagament: en el gratuït torna 429 «free_tier».
  GEMINI_MODEL_PRO: z.string().default('gemini-3.1-pro-preview'),
  SOURCE_COMMIT: z.string().default('dev'),
});

export type Env = z.infer<typeof Esquema>;
let cache: Env | null = null;

// Es llig en la primera crida, no en importar: el build de Docker no té les claus.
export function env(): Env {
  cache ??= Esquema.parse(process.env);
  return cache;
}

const llista = (s: string) =>
  s
    .split(',')
    .map((m) => m.trim())
    .filter(Boolean);
export const models = () => llista(env().GEMINI_MODELS);
export const modelsComprovacio = () => llista(env().GEMINI_MODELS_COMPROVACIO);
