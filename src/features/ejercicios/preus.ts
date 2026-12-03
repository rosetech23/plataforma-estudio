// Preus de Gemini (pla de pagament, «Standard»), en USD per milió de tokens.
// Font: https://aistudio.google.com/docs/pricing (ai.google.dev/gemini-api/docs/pricing hi redirigix),
// llegida el 2026-12-03. El preu d'eixida inclou els tokens de raonament («thinking»).
// Els Flash 3.6 i 3.8 dupliquen el preu l'1-1-2027: cal tornar a mirar la pàgina llavors.
import type { LanguageModelUsage } from 'ai';

export const FONT_PREUS = 'https://aistudio.google.com/docs/pricing (llegida el 2026-12-03)';

type Preu = { entrada: number; eixida: number; cache: number };
export const PREUS: Record<string, Preu> = {
  'gemini-3.6-flash': { entrada: 0.75, eixida: 3.75, cache: 0.075 },
  'gemini-3.8-flash': { entrada: 0.75, eixida: 3.75, cache: 0.075 },
  'gemini-3.5-flash-lite': { entrada: 0.3, eixida: 2.5, cache: 0.03 },
  // Preu fins a 200k tokens d'entrada (la plataforma talla el material a 60k caràcters).
  'gemini-3.1-pro-preview': { entrada: 2, eixida: 12, cache: 0.2 },
};

// Multiplicador del preu a partir de l'1-1-2027, segons la mateixa pàgina (només per a projeccions).
export const MULTIPLICADOR_2027: Record<string, number> = { 'gemini-3.6-flash': 2, 'gemini-3.8-flash': 2 };

export type Consum = { entrada: number; eixida: number; raonament: number; cache: number };

export function consumDe(u: LanguageModelUsage | undefined): Consum {
  return {
    entrada: u?.inputTokens ?? 0,
    eixida: u?.outputTokens ?? 0,
    raonament: u?.reasoningTokens ?? 0,
    cache: u?.cachedInputTokens ?? 0,
  };
}

// Cost en USD. Un model sense preu conegut es compta amb el preu del més car dels Flash, perquè
// l'estimació no quede mai curta.
export function costUsd(model: string, c: Consum): number {
  const p = PREUS[model] ?? PREUS['gemini-3.8-flash']!;
  const entradaNormal = Math.max(0, c.entrada - c.cache);
  const usd = (entradaNormal * p.entrada + c.cache * p.cache + (c.eixida + c.raonament) * p.eixida) / 1_000_000;
  return Math.round(usd * 1_000_000) / 1_000_000;
}
