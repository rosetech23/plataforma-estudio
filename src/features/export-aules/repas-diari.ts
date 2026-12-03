import { CURSOS } from '../curriculo/cursos.ts';
import { xmlPerCategories } from './moodle-xml.ts';
import type { ExerciciExport } from './tipus.ts';

// «Repàs diari»: el banc de gramàtica partit en sessions de ~5 minuts, una categoria per dia lectiu
// («Valencià · 2ESO/Repàs diari/Dia 01»). En Aules, un qüestionari per dia amb la seua categoria.
// Cada dia alterna pronoms febles i accentuació i es tanca en arribar a uns 12 buits (≈25 s per buit),
// amb un màxim de 3 exercicis. Els dies van numerats, sense data: el calendari el posa la professora.
export const BUITS_PER_DIA = 12;
const MAX_EXERCICIS_DIA = 3;

const buits = (e: ExerciciExport) => ('desplegables' in e.solucio ? e.solucio.desplegables.length : 0);

export function diesDeRepas(es: ExerciciExport[]): [string, ExerciciExport[]][] {
  const grups: [string, ExerciciExport[]][] = [];
  for (const curs of CURSOS) {
    const delCurs = es.filter((e) => e.curs === curs && buits(e) > 0);
    if (!delCurs.length) continue;
    const cues = {
      pronoms_febles: delCurs.filter((e) => e.tipus === 'pronoms_febles'),
      accentuacio: delCurs.filter((e) => e.tipus === 'accentuacio'),
    };
    let ultim: keyof typeof cues = cues.pronoms_febles.length >= cues.accentuacio.length ? 'accentuacio' : 'pronoms_febles';
    let dia = 0;
    while (cues.pronoms_febles.length || cues.accentuacio.length) {
      const sessio: ExerciciExport[] = [];
      let n = 0;
      while (n < BUITS_PER_DIA - 2 && sessio.length < MAX_EXERCICIS_DIA) {
        const altre = ultim === 'pronoms_febles' ? 'accentuacio' : 'pronoms_febles';
        const tipus = cues[altre].length ? altre : ultim;
        const e = cues[tipus].shift();
        if (!e) break;
        sessio.push(e);
        n += buits(e);
        ultim = tipus;
      }
      dia++;
      grups.push([`$course$/top/${sessio[0]!.departament} · ${curs}/Repàs diari/Dia ${String(dia).padStart(2, '0')}`, sessio]);
    }
  }
  return grups;
}

export function exportaRepasDiari(es: ExerciciExport[]): { text: string; omesos: string[]; dies: number } {
  const grups = diesDeRepas(es);
  return { ...xmlPerCategories(grups), dies: grups.length };
}
