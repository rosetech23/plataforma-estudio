export const IDIOMES = ['ca-ES-valencia', 'es-ES'] as const;
export type Idioma = (typeof IDIOMES)[number];
export const IDIOMA_PER_DEFECTE: Idioma = 'ca-ES-valencia';
export const GALETA_IDIOMA = 'NEXT_LOCALE';

export function esIdioma(x: unknown): x is Idioma {
  return typeof x === 'string' && (IDIOMES as readonly string[]).includes(x);
}

// Opcions de la galeta d'idioma: un any, només per al servidor.
export const OPCIONS_GALETA = {
  path: '/',
  maxAge: 60 * 60 * 24 * 365,
  sameSite: 'lax' as const,
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
};

// Llengua dels textos del decret segons l'idioma de la interfície.
export const llenguaDe = (idioma: string): 'va' | 'es' => (idioma === 'es-ES' ? 'es' : 'va');
