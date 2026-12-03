// Cursos de la Fase 1 i el tram del decret on viu cada un.
export const CURSOS = ['1ESO', '2ESO', '3ESO', '4ESO', '1BAT', '2BAT'] as const;
export type Curs = (typeof CURSOS)[number];

export function esCurs(x: unknown): x is Curs {
  return typeof x === 'string' && (CURSOS as readonly string[]).includes(x);
}

// Nom del curs per al professorat (i per al prompt).
export const NOM_CURS: Record<Curs, { va: string; es: string }> = {
  '1ESO': { va: "1r d'ESO", es: '1.º de ESO' },
  '2ESO': { va: "2n d'ESO", es: '2.º de ESO' },
  '3ESO': { va: "3r d'ESO", es: '3.º de ESO' },
  '4ESO': { va: "4t d'ESO", es: '4.º de ESO' },
  '1BAT': { va: '1r de Batxillerat', es: '1.º de Bachillerato' },
  '2BAT': { va: '2n de Batxillerat', es: '2.º de Bachillerato' },
};
