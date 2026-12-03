// Forma d'un exercici: la que demana a la IA (plana, perquè Gemini la seguisca bé) i la canònica
// que es guarda i s'exporta. Este mòdul no depén de Next: el fa servir també eval/valencia.
import { z } from 'zod';

export const TIPUS = ['test', 'vertader_fals', 'resposta_curta', 'emparellar', 'omplir_buits'] as const;
export type Tipus = (typeof TIPUS)[number];
export const SENSE_CRITERI = 'SENSE_CRITERI';
export const MARCA_BUIT = '___';

export const Parella = z.object({ esquerra: z.string().trim().min(1), dreta: z.string().trim().min(1) });
export type Parella = z.infer<typeof Parella>;

export const Solucio = z.union([
  z.object({ correcta: z.number().int().min(0) }),
  z.object({ valor: z.boolean() }),
  z.object({ respostes: z.array(z.string().trim().min(1)).min(1) }),
  z.object({ parelles: z.array(Parella).min(3) }),
  z.object({ buits: z.array(z.string().trim().min(1)).min(1) }),
]);
export type Solucio = z.infer<typeof Solucio>;

// Exercici canònic (el que es guarda en la taula «ejercicios»).
export type Exercici = {
  tipus: Tipus;
  criteri: string | null; // codi del decret, o null si «sense criteri»
  enunciat: string;
  opcions: string[] | null; // només el tipus test
  solucio: Solucio;
  retroalimentacio: string;
};

// Esquema de l'eixida de la IA: un sol objecte pla. El criteri és un enum amb els codis del curs,
// perquè la IA no en puga inventar cap. Tots els camps són obligatoris i els que no toquen al tipus
// van a null: en la ronda 1 de la prova, amb els camps de la solució opcionals, la IA es deixava
// «opcio_correcta» en alguns tests i l'exercici es perdia (5 de 30 en gemini-3.8-flash).
export function esquemaIA(codis: string[]) {
  const valors = [...new Set([...codis, SENSE_CRITERI])] as [string, ...string[]];
  return z.object({
    exercicis: z.array(
      z.object({
        tipus: z.enum(TIPUS),
        criteri: z.enum(valors).describe('Codi del criteri que avalua el que ha de fer l\'alumnat per a respondre.'),
        enunciat: z.string(),
        opcions: z.array(z.string()).nullable().describe('Només en test: les quatre opcions. En els altres tipus, null.'),
        opcio_correcta: z
          .number()
          .int()
          .nullable()
          .describe('Obligatori en test: posició de l\'opció correcta, començant per 0. En els altres tipus, null.'),
        vertader: z.boolean().nullable().describe('Només en vertader_fals: true o false. En els altres tipus, null.'),
        respostes: z
          .array(z.string())
          .nullable()
          .describe('En resposta_curta, les respostes acceptables; en omplir_buits, la de cada buit en ordre. En els altres tipus, null.'),
        parelles: z
          .array(z.object({ esquerra: z.string(), dreta: z.string() }))
          .nullable()
          .describe('Només en emparellar: de 3 a 6 parelles. En els altres tipus, null.'),
        retroalimentacio: z.string(),
      }),
    ),
  });
}
export type ExerciciIA = z.infer<ReturnType<typeof esquemaIA>>['exercicis'][number];

const net = (s: string) => s.replace(/\s+/g, ' ').trim();
export const comptaBuits = (s: string) => s.split(MARCA_BUIT).length - 1;

// Valida un exercici canònic. Torna el codi del motiu si no és vàlid (es traduïx en la interfície), o null.
export function motiuInvalid(e: Exercici): string | null {
  if (!e.enunciat.trim()) return 'enunciat_buit';
  switch (e.tipus) {
    case 'test': {
      if (!e.opcions || e.opcions.length < 3 || e.opcions.length > 6) return 'test_opcions';
      if (e.opcions.some((o) => !o.trim())) return 'opcio_buida';
      if (new Set(e.opcions.map((o) => net(o).toLowerCase())).size !== e.opcions.length) return 'opcions_repetides';
      if (!('correcta' in e.solucio) || e.solucio.correcta >= e.opcions.length) return 'falta_correcta';
      return null;
    }
    case 'vertader_fals':
      return 'valor' in e.solucio ? null : 'falta_vf';
    case 'resposta_curta':
      return 'respostes' in e.solucio && e.solucio.respostes.length > 0 ? null : 'falten_respostes';
    case 'emparellar':
      return 'parelles' in e.solucio && e.solucio.parelles.length >= 3 ? null : 'calen_parelles';
    case 'omplir_buits': {
      if (!('buits' in e.solucio)) return 'falten_buits';
      const n = comptaBuits(e.enunciat);
      if (n === 0) return 'sense_buits';
      return n === e.solucio.buits.length ? null : 'buits_no_quadren';
    }
  }
}

// Passa l'eixida plana de la IA a la forma canònica. Torna null si l'exercici no és vàlid.
export function normalitza(x: ExerciciIA): Exercici | null {
  const base = {
    tipus: x.tipus,
    criteri: x.criteri === SENSE_CRITERI ? null : x.criteri,
    enunciat: x.enunciat.trim(),
    retroalimentacio: x.retroalimentacio.trim(),
  };
  let e: Exercici;
  switch (x.tipus) {
    case 'test':
      e = { ...base, opcions: (x.opcions ?? []).map(net), solucio: { correcta: x.opcio_correcta ?? -1 } };
      break;
    case 'vertader_fals':
      if (typeof x.vertader !== 'boolean') return null;
      e = { ...base, opcions: null, solucio: { valor: x.vertader } };
      break;
    case 'resposta_curta':
      e = { ...base, opcions: null, solucio: { respostes: (x.respostes ?? []).map(net).filter(Boolean) } };
      break;
    case 'emparellar':
      e = {
        ...base,
        opcions: null,
        solucio: { parelles: (x.parelles ?? []).map((p) => ({ esquerra: net(p.esquerra), dreta: net(p.dreta) })) },
      };
      break;
    case 'omplir_buits':
      e = { ...base, opcions: null, solucio: { buits: (x.respostes ?? []).map(net).filter(Boolean) } };
      break;
  }
  if ('correcta' in e.solucio && e.solucio.correcta < 0) return null;
  return motiuInvalid(e) ? null : e;
}
