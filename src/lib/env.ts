import { z } from 'zod';

const Esquema = z.object({
  SUPABASE_URL: z.url(),
  SUPABASE_ANON_KEY: z.string().min(20),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20),
  GEMINI_API_KEY: z.string().min(20),
  // Models de generació, en ordre: el primer és el guanyador de la prova a cegues (eval/valencia).
  // («gemini-3.5-flash» no és a la pàgina de preus: és un àlies que Google servix amb gemini-3.6-flash.)
  GEMINI_MODELS: z.string().default('gemini-3.6-flash,gemini-3.8-flash,gemini-3.5-flash-lite'),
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

export const models = () =>
  env()
    .GEMINI_MODELS.split(',')
    .map((m) => m.trim())
    .filter(Boolean);
