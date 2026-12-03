import { CURSOS, type Curs } from '../curriculo/cursos.ts';
import type { Exercici } from '../ejercicios/esquema.ts';

// Un exercici aprovat, tal com es porta a Aules (Moodle).
export type ExerciciExport = Exercici & {
  id: string;
  curs: Curs;
  departament: string;
};

// Una categoria per curs i criteri: «Valencià · 2ESO/Criteri 3.2».
export function categoria(e: ExerciciExport): string {
  return `$course$/top/${e.departament} · ${e.curs}/${e.criteri ? `Criteri ${e.criteri}` : 'Sense criteri'}`;
}

// En GIFT només cap un buit per pregunta: els d'omplir buits i de gramàtica amb més d'un, no.
export const noCapEnGift = (e: Pick<Exercici, 'solucio'>) =>
  ('buits' in e.solucio && e.solucio.buits.length > 1) || ('desplegables' in e.solucio && e.solucio.desplegables.length > 1);

export const NOM_TIPUS: Record<Exercici['tipus'], string> = {
  test: 'test',
  vertader_fals: 'V/F',
  resposta_curta: 'resposta curta',
  emparellar: 'emparellar',
  omplir_buits: 'omplir buits',
  pronoms_febles: 'pronoms febles',
  accentuacio: 'accentuació',
};

export function titol(e: ExerciciExport, n: number): string {
  return `${e.criteri ?? 'sense criteri'} · ${NOM_TIPUS[e.tipus]} · ${String(n).padStart(2, '0')}`;
}

// Ordre de criteris: numèric (1.2 abans que 1.10) i «sense criteri» al final. No es fa amb un
// caràcter sentinella: localeCompare posa els signes (~) davant dels números.
export function comparaCriteri(a: string | null, b: string | null): number {
  if (a === b) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return a.localeCompare(b, undefined, { numeric: true });
}

// Agrupa per categoria mantenint l'ordre: curs, criteri.
export function perCategoria(es: ExerciciExport[]): [string, ExerciciExport[]][] {
  const m = new Map<string, ExerciciExport[]>();
  const ordenats = [...es].sort((a, b) => CURSOS.indexOf(a.curs) - CURSOS.indexOf(b.curs) || comparaCriteri(a.criteri, b.criteri));
  for (const e of ordenats) {
    const c = categoria(e);
    m.set(c, [...(m.get(c) ?? []), e]);
  }
  return [...m.entries()];
}
