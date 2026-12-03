import type { TipusGramatica } from './esquema.ts';

// Quins tipus de gramàtica naixen aprovats sense que ningú els revise (decisió de 83, 3-12 23:42): només
// els que han passat la prova a cegues d'eval/gramatica amb el llindar de l'oracle (precisió ≥ 90 % i
// almenys 12 lliurats de 18). Els altres naixen «propuesto» i els revisa la professora, i no entren en el
// Repàs diari fins que passen.
// - accentuacio: passada 2, 102/102 buits correctes i 29/29 homògrafs (eval/gramatica/passada-2).
// - pronoms_febles: passada 2 no apta (61,5 %, per l'«'us» del text fix); passada 3 tampoc: 11 lliurats de
//   18 i 5 de 11 passen (45,5 %), per distractors que també són vàlids (eval/gramatica/passada-3/REVISIO.md).
export const NAIX_APROVAT: Record<TipusGramatica, boolean> = {
  accentuacio: true,
  pronoms_febles: false,
};

export const estatInicialGramatica = (t: TipusGramatica): 'aprobado' | 'propuesto' => (NAIX_APROVAT[t] ? 'aprobado' : 'propuesto');
