// La segona comprovació (Rosa, 3-12-2026 a les 21:31): els buits que depenen del context els decidix
// una crida nova que no veu la resposta del generador. Si coincidix, el buit ix sense marca; si no, o si
// dubta, l'exercici no ix i se'n genera un altre. Ací, el comprovador és de mentida (sabem què ha de
// dir); la crida real es prova a banda (tests/segona-comprovacio.viu.test.ts, amb VIU=1).
import { beforeAll, describe, expect, it } from 'vitest';
import { diccionari, type Diccionari } from '@/features/ejercicios/diccionari';
import type { Desplegable, Exercici } from '@/features/ejercicios/esquema';
import { generaGramatica, processaGramatica, type CridaGramatica } from '@/features/ejercicios/generar';
import { REGLA_GRAMATICA } from '@/features/ejercicios/regles-gramatica';
import {
  consultesDe,
  fraseDelBuit,
  interpretaRespostes,
  segonaComprovacio,
  type Comprovador,
  type Consulta,
  type Veredicte,
} from '@/features/ejercicios/segona-comprovacio';
import { verificaGramatica } from '@/features/ejercicios/verifica-gramatica';

let d: Diccionari;
beforeAll(async () => {
  d = await diccionari();
});

// Frases d'història/historia, i quina forma hi va (l'oracle d'estes proves).
const NOM = 'La ___ de València és llarga i plena de canvis.';
// Apòstrof recte: és el que deixa la normalització.
const VERB = "Cada dia, l'autor ___ la vida del poble en el seu diari.";
const NOM_MAL = 'La ___ del nostre poble és molt antiga i interessant.';
const ORACLE: Record<string, string> = { [NOM]: 'història', [VERB]: 'historia', [NOM_MAL]: 'història' };

// Un comprovador que respon com un corrector que no s'equivoca, i que apunta què li han preguntat.
function comprovadorPerfecte(vistes: Consulta[][] = []): Comprovador {
  return async (cs) => {
    vistes.push(cs);
    return new Map(cs.map((c): [string, Veredicte] => [c.id, { forma: ORACLE[c.frase] ?? null, fraseCorrecta: c.frase in ORACLE }]));
  };
}

const cru = (frase: string, correcta: string) => ({
  criteri: 'SENSE_CRITERI',
  enunciat: `Tria la forma correcta.\n${frase} El ___ és calent. Ho fa ___.`,
  buits: [correcta, 'café', 'també'].map((c) => ({ correcta: c, distractors: null, explicacio: 'per a la professora' })),
  retroalimentacio: 'Regla escrita per la IA.',
});

const accent = (frase: string, correcta: string): Exercici => {
  const p = processaGramatica(d, { exercicis: [cru(frase, correcta)] }, 'accentuacio');
  expect(p.exercicis).toHaveLength(1);
  return p.exercicis[0]!;
};

describe('què veu el comprovador', () => {
  it('la frase del buit, amb els altres buits omplits; no la resposta del generador', () => {
    const e = accent(NOM, 'història');
    const ds = (e.solucio as { desplegables: Desplegable[] }).desplegables;
    expect(fraseDelBuit(e.enunciat, ds, 0)).toBe(NOM);
    // Una frase curta porta l'anterior, per a tindre context.
    expect(fraseDelBuit(e.enunciat, ds, 1)).toBe(`La història de València és llarga i plena de canvis. El ___ és calent.`);
    const { consultes } = consultesDe([e]);
    // Només el buit d'història: café/cafè (l'AVL admet les dos) i també no tenen homògrafs.
    expect(consultes).toHaveLength(1);
    expect(consultes[0]).toEqual({ id: '0.0', frase: NOM, opcions: [...consultes[0]!.opcions].sort((a, b) => a.localeCompare(b, 'ca')) });
    expect(consultes[0]!.opcions).toEqual(expect.arrayContaining(['història', 'historia']));
    expect(Object.keys(consultes[0]!)).toEqual(['id', 'frase', 'opcions']);
  });

  it('en pronoms febles es comproven tots els buits', () => {
    const v = verificaGramatica(d, {
      tipus: 'pronoms_febles',
      criteri: null,
      enunciat: 'He comprat el pa i ___he deixat en la taula. Les pomes, ___ compre demà. Vull menjar___ ara.',
      opcions: null,
      solucio: {
        desplegables: [
          { correcta: "l'", distractors: ['el', 'la'] },
          { correcta: 'les', distractors: ['la', 'els'] },
          { correcta: '-les', distractors: ['-la', '-los'] },
        ],
      },
      retroalimentacio: '',
    });
    expect(v.ok).toBe(true);
    if (!v.ok) return;
    expect(consultesDe([v.exercici]).consultes.map((c) => c.id)).toEqual(['0.0', '0.1', '0.2']);
  });
});

describe('història / historia: ho resol la frase', () => {
  it('nom: «història» ix sense cap marca', async () => {
    const r = await segonaComprovacio([accent(NOM, 'història')], comprovadorPerfecte());
    expect(r.queden).toEqual([true]);
    expect(r.desacords).toEqual([]);
    const ds = (r.exercicis[0]!.solucio as { desplegables: Desplegable[] }).desplegables;
    expect(ds[0]!.correcta).toBe('història');
    expect(ds[0]!.distractors).toContain('historia');
    expect(ds.every((x) => x.homografs === undefined)).toBe(true);
  });

  it('verb (historiar): «historia» ix sense cap marca', async () => {
    const r = await segonaComprovacio([accent(VERB, 'historia')], comprovadorPerfecte());
    expect(r.queden).toEqual([true]);
    expect((r.exercicis[0]!.solucio as { desplegables: Desplegable[] }).desplegables[0]!.correcta).toBe('historia');
  });

  it('un desacord descarta l’exercici («historia» on va el nom)', async () => {
    const r = await segonaComprovacio([accent(NOM_MAL, 'historia')], comprovadorPerfecte());
    expect(r.queden).toEqual([false]);
    expect(r.desacords).toEqual([{ exercici: 0, buit: 0, correcta: 'historia', triada: 'història', fraseCorrecta: true }]);
  });

  it('un desacord simulat descarta l’exercici encara que la forma siga bona', async () => {
    const lleva: Comprovador = async (cs) => new Map(cs.map((c): [string, Veredicte] => [c.id, { forma: 'historia', fraseCorrecta: true }]));
    const r = await segonaComprovacio([accent(NOM, 'història')], lleva);
    expect(r.queden).toEqual([false]);
  });

  it('si dubta, si diu que la frase té una falta o si no contesta, l’exercici tampoc no ix', async () => {
    for (const v of [{ forma: null, fraseCorrecta: false }, { forma: 'història', fraseCorrecta: false }]) {
      const r = await segonaComprovacio([accent(NOM, 'història')], async (cs) => new Map(cs.map((c): [string, Veredicte] => [c.id, v])));
      expect(r.queden).toEqual([false]);
    }
    const mut = await segonaComprovacio([accent(NOM, 'història')], async () => new Map());
    expect(mut.queden).toEqual([false]);
  });

  it('café/cafè no es marca ni es consulta', async () => {
    const vistes: Consulta[][] = [];
    const sense = processaGramatica(d, { exercicis: [{ ...cru('El ___ és calent.', 'café'), enunciat: 'Tria.\nEl ___ és calent. Ho fa ___. La ___ és fàcil.', buits: ['café', 'també', 'lliçó'].map((c) => ({ correcta: c, distractors: null, explicacio: '' })) }] }, 'accentuacio');
    const r = await segonaComprovacio(sense.exercicis, comprovadorPerfecte(vistes));
    expect(vistes).toEqual([]);
    expect(r.queden).toEqual([true]);
  });
});

describe('la resposta del comprovador', () => {
  it('una forma que no és cap opció, «dubte» o un id repetit compten com a dubte o s’ignoren', () => {
    const cs: Consulta[] = [
      { id: 'a', frase: 'x ___', opcions: ['més', 'mes'] },
      { id: 'b', frase: 'y ___', opcions: ['és', 'es'] },
      { id: 'c', frase: 'z ___', opcions: ['té', 'te'] },
    ];
    const m = interpretaRespostes(cs, [
      { id: 'a', forma: 'més', frase_correcta: true },
      { id: 'a', forma: 'mes', frase_correcta: true },
      { id: 'b', forma: 'dubte', frase_correcta: false },
      { id: 'c', forma: 'Té', frase_correcta: true },
      { id: 'zz', forma: 'x', frase_correcta: true },
    ]);
    expect(m.get('a')).toEqual({ forma: 'més', fraseCorrecta: true });
    expect(m.get('b')).toEqual({ forma: null, fraseCorrecta: false });
    expect(m.get('c')).toEqual({ forma: null, fraseCorrecta: false });
    expect(m.has('zz')).toBe(false);
  });
});

describe('generaGramatica: el que no passa es torna a generar', () => {
  const base = { apiKey: 'x', models: ['fals'], curs: '1ESO' as const, tipus: 'accentuacio' as const, criteris: [{ codi: '9.1', text: 'criteri' }] };

  it('un exercici descartat per la segona comprovació se substituïx en la ronda següent', async () => {
    const rondes = [
      [cru(NOM, 'història'), cru(VERB, 'historia'), cru(NOM_MAL, 'historia')],
      [cru(NOM, 'història'), cru(VERB, 'historia')],
    ];
    const demanats: number[] = [];
    const crida: CridaGramatica = async ({ nombre }) => {
      demanats.push(nombre);
      return { model: 'fals', object: { exercicis: rondes[demanats.length - 1]! } };
    };
    const fases: string[] = [];
    const r = await generaGramatica({ ...base, nombre: 3, crida, comprovador: comprovadorPerfecte(), onFase: (f) => fases.push(f) });
    expect(demanats).toEqual([3, 2]);
    expect(fases).toEqual(['generant', 'comprovant', 'generant', 'comprovant']);
    expect(r.exercicis).toHaveLength(3);
    expect(r.rondes).toBe(2);
    expect(r.rebutjats).toEqual([{ exercici: 2, motiu: 'segona_comprovacio', buit: 0, forma: 'historia', triada: 'història', ronda: 0 }]);
    expect(r.segona).toEqual({ consultes: 5, desacords: 1 });
    // La regla és la fixa, no la de la IA, i no queda cap marca.
    expect(r.exercicis.every((e) => e.retroalimentacio === REGLA_GRAMATICA.accentuacio)).toBe(true);
    expect(JSON.stringify(r.exercicis)).not.toContain('homografs');
  });

  it('amb una sola ronda (la prova), no es completa', async () => {
    const crida: CridaGramatica = async () => ({ model: 'fals', object: { exercicis: [cru(NOM, 'història'), cru(NOM_MAL, 'historia')] } });
    const r = await generaGramatica({ ...base, nombre: 2, rondes: 1, crida, comprovador: comprovadorPerfecte() });
    expect(r.exercicis).toHaveLength(1);
    expect(r.rondes).toBe(1);
  });

  it('si falla la ronda per a completar, ixen els que ja hi ha', async () => {
    let n = 0;
    const crida: CridaGramatica = async () => {
      if (n++) throw new Error('saturat');
      return { model: 'fals', object: { exercicis: [cru(NOM, 'història'), cru(NOM_MAL, 'historia')] } };
    };
    const r = await generaGramatica({ ...base, nombre: 2, crida, comprovador: comprovadorPerfecte() });
    expect(r.exercicis).toHaveLength(1);
  });
});
