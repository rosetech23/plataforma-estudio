import { DOMParser } from '@xmldom/xmldom';
import { describe, expect, it } from 'vitest';
import { alternatives, escapaCloze, exportaMoodleXml } from '@/features/export-aules/moodle-xml';
import { NAIX_APROVAT } from '@/features/ejercicios/aprovacio';
import { diesDeRepas, exportaRepasDiari } from '@/features/export-aules/repas-diari';
import type { ExerciciExport } from '@/features/export-aules/tipus';
import { EXERCICIS, GRAMATICA } from './fixtures';

function parseja(xml: string) {
  const errors: string[] = [];
  const doc = new DOMParser({
    errorHandler: { warning: () => {}, error: (m: string) => errors.push(m), fatalError: (m: string) => errors.push(m) },
  }).parseFromString(xml, 'text/xml');
  return { doc, errors };
}

describe('exportaMoodleXml', () => {
  const { text, omesos } = exportaMoodleXml(EXERCICIS);
  const { doc, errors } = parseja(text);
  const preguntes = Array.from(doc.getElementsByTagName('question'));
  const deTipus = (t: string) => preguntes.filter((q) => q.getAttribute('type') === t);

  it('és XML ben format i no ometa cap exercici', () => {
    expect(errors).toEqual([]);
    expect(omesos).toEqual([]);
    expect(doc.documentElement?.nodeName).toBe('quiz');
  });

  it('una categoria per curs i criteri, i una pregunta per exercici', () => {
    const categories = deTipus('category').map((q) => q.getElementsByTagName('text')[0]?.textContent);
    expect(categories).toEqual([
      '$course$/top/Valencià · 2ESO/Criteri 1.1',
      '$course$/top/Valencià · 2ESO/Criteri 3.2',
      '$course$/top/Valencià · 2ESO/Sense criteri',
    ]);
    expect(preguntes.length - categories.length).toBe(EXERCICIS.length);
  });

  it('cada tipus va al tipus de pregunta de Moodle que li toca', () => {
    expect(deTipus('multichoice')).toHaveLength(1);
    expect(deTipus('truefalse')).toHaveLength(1);
    expect(deTipus('shortanswer')).toHaveLength(1);
    expect(deTipus('matching')).toHaveLength(1);
    expect(deTipus('cloze')).toHaveLength(2);
  });

  it('test: només la correcta puntua el 100 %', () => {
    const q = deTipus('multichoice')[0]!;
    const fraccions = Array.from(q.getElementsByTagName('answer')).map((a) => a.getAttribute('fraction'));
    expect(fraccions).toEqual(['100', '0', '0']);
  });

  it('vertader: «true» val el 100 %', () => {
    const q = deTipus('truefalse')[0]!;
    const respostes = Array.from(q.getElementsByTagName('answer')).map((a) => [a.textContent?.trim(), a.getAttribute('fraction')]);
    expect(respostes).toEqual([
      ['true', '100'],
      ['false', '0'],
    ]);
  });

  it('emparellar: els caràcters especials arriben intactes', () => {
    const q = deTipus('matching')[0]!;
    const subs = Array.from(q.getElementsByTagName('subquestion'));
    expect(subs).toHaveLength(3);
    expect(subs[2]!.getElementsByTagName('text')[0]?.textContent).toBe('<p>tenir &lt;de&gt;</p>');
    expect(subs[2]!.getElementsByTagName('answer')[0]?.textContent).toBe('tindre & co');
  });

  it('omplir buits: un camp SHORTANSWER per buit, amb la resposta escapada, i «]]>» no trenca el CDATA', () => {
    const q = deTipus('cloze')[1]!;
    const enunciat = q.getElementsByTagName('questiontext')[0]!.textContent ?? '';
    // «eixim / sortim» són dos respostes: van separades (=eixim~=sortim), no com una sola.
    expect(enunciat).toBe('<p>Ells {1:SHORTANSWER:=ixen} i nosaltres {1:SHORTANSWER:=eixim~=sortim} ]]&gt; fi.</p>');
  });
});

// Taula d'a7 (Moodle 4.5.16, 3-12-2026): com queda guardada cada resposta després d'importar-la.
// Només «\}» i «\#» es desfan; la resta d'escapaments es queden literals i la resposta no puntua.
describe('escapaCloze (taula d\'a7, Moodle 4.5.16)', () => {
  it.each([
    ['}', '\\}'],
    ['#', '\\#'],
    ['/', '/'],
    ['"', '"'],
    ['\\', '\\'],
    ["n'", "n'"],
    ['eixim / sortim', 'eixim / sortim'],
  ])('%s → %s', (de, a) => {
    expect(escapaCloze(de)).toBe(a);
  });
  it('en SHORTANSWER, l\'asterisc és comodí: va com \\*', () => {
    expect(escapaCloze('a*b', 'SHORTANSWER')).toBe('a\\*b');
    expect(escapaCloze('a*b')).toBe('a*b');
  });
  it('HTML: & < > com a entitats (el text va dins d\'un enunciat HTML)', () => {
    expect(escapaCloze('a<b>&c')).toBe('a&lt;b&gt;&amp;c');
  });
  it('les alternatives es partixen per « / » o «|»', () => {
    expect(alternatives('el / lo')).toEqual(['el', 'lo']);
    expect(alternatives('el|lo')).toEqual(['el', 'lo']);
    expect(alternatives('1/2')).toEqual(['1/2']);
  });
  it('una resposta amb «~» no es pot representar: l\'exercici s\'ometa i es diu', () => {
    const amb: ExerciciExport = { ...EXERCICIS[4]!, id: 'x', solucio: { buits: ['a~b'] } };
    expect(exportaMoodleXml([amb]).omesos).toEqual(['x']);
  });
});

describe('exportaMoodleXml: gramàtica (desplegables)', () => {
  const { text, omesos } = exportaMoodleXml(GRAMATICA);
  const { doc, errors } = parseja(text);
  const cloze = Array.from(doc.getElementsByTagName('question')).filter((q) => q.getAttribute('type') === 'cloze');

  it('cada exercici és un Cloze amb un desplegable barrejat per buit', () => {
    expect(errors).toEqual([]);
    expect(omesos).toEqual([]);
    expect(cloze).toHaveLength(2);
    const enunciat = cloze[0]!.getElementsByTagName('questiontext')[0]!.textContent ?? '';
    expect(enunciat).toBe(
      "<p>Tria el pronom. El llibre? {1:MULTICHOICE_S:=L'~El~La}he llegit. Vull regalar{1:MULTICHOICE_S:=-lo~'l~-el} a Pau. Les claus? {1:MULTICHOICE_S:=Les~Els~L'} porte jo.</p>",
    );
    expect(cloze[1]!.getElementsByTagName('questiontext')[0]!.textContent).toBe('<p>Cada matí prenc un {1:MULTICHOICE_S:=café~cafe~càfe} amb llet.</p>');
  });

  it('la retroalimentació porta la regla i la resposta de cada buit, sense l’explicació de la IA (és per a la professora)', () => {
    const retro = cloze[0]!.getElementsByTagName('generalfeedback')[0]!.textContent ?? '';
    expect(retro).toContain('<p>Davant de vocal o h, el pronom s’apostrofa.</p>');
    expect(retro).toContain("<li>1. <strong>L'</strong></li>");
    expect(retro).not.toContain('CD masculí davant de vocal');
    expect(retro).toContain('<li>2. <strong>-lo</strong></li>');
  });

  it('una opció amb «~» fa que s\'ometa', () => {
    const g = GRAMATICA[1]!;
    const amb: ExerciciExport = { ...g, id: 'y', solucio: { desplegables: [{ correcta: 'café', distractors: ['ca~fe'] }] } };
    expect(exportaMoodleXml([amb]).omesos).toEqual(['y']);
  });
});

describe('accentuació amb homògrafs (història/historia)', () => {
  it('s’exporta com qualsevol altre: no hi ha res per confirmar, i les explicacions de la IA no ixen', () => {
    const e: ExerciciExport = {
      ...GRAMATICA[1]!,
      id: '00000000-0000-4000-8000-000000000009',
      enunciat: 'La ___ de València és llarga.',
      solucio: { desplegables: [{ correcta: 'història', distractors: ['historia', 'història'.replace('ò', 'ó')], explicacio: 'NO-HA-D-EIXIR' }] },
    };
    const r = exportaMoodleXml([e]);
    expect(r.omesos).toEqual([]);
    expect(r.text).toContain('{1:MULTICHOICE_S:=història~historia~história}');
    expect(r.text).not.toContain('NO-HA-D-EIXIR');
  });
});

describe('Repàs diari: una categoria per dia, ~5 minuts de pronoms febles i accentuació', () => {
  // Exercicis de 6 buits, com els que genera l'aplicació.
  const sis = (g: ExerciciExport, id: string, curs: ExerciciExport['curs'] = '2ESO'): ExerciciExport => ({
    ...g,
    id,
    curs,
    solucio: { desplegables: Array.from({ length: 6 }, () => ({ correcta: g.tipus === 'accentuacio' ? 'café' : "L'", distractors: g.tipus === 'accentuacio' ? ['cafe'] : ['El', 'La'] })) },
  });
  const [P, A] = GRAMATICA as [ExerciciExport, ExerciciExport];
  const AMBDOS = ['pronoms_febles', 'accentuacio'] as const;

  it('cada dia porta un de pronoms i un d\'accentuació (12 buits), numerat i per curs', () => {
    const es = [sis(P, 'p1'), sis(P, 'p2'), sis(A, 'a1'), sis(A, 'a2'), sis(P, 'p3', '1ESO'), sis(A, 'a3', '1ESO')];
    const dies = diesDeRepas(es, AMBDOS);
    expect(dies.map(([c]) => c)).toEqual([
      '$course$/top/Valencià · 1ESO/Repàs diari/Dia 01',
      '$course$/top/Valencià · 2ESO/Repàs diari/Dia 01',
      '$course$/top/Valencià · 2ESO/Repàs diari/Dia 02',
    ]);
    for (const [, llista] of dies) expect(llista.map((e) => e.tipus).sort()).toEqual(['accentuacio', 'pronoms_febles']);
  });

  it('si s\'acaba un tipus, l\'altre continua; exercicis curts s\'ajunten fins a 3 per dia', () => {
    const dies = diesDeRepas([sis(P, 'p1'), sis(P, 'p2'), sis(P, 'p3'), sis(A, 'a1')], AMBDOS);
    expect(dies.map(([, l]) => l.map((e) => e.id))).toEqual([['p1', 'a1'], ['p2', 'p3']]);
    const curts = diesDeRepas([P, P, P, P].map((g, i) => ({ ...g, id: `c${i}` })), AMBDOS); // 3 buits cadascun
    expect(curts.map(([, l]) => l.length)).toEqual([3, 1]);
  });

  it('només entra la gramàtica, i el fitxer és Moodle XML vàlid amb Cloze', () => {
    const { text, omesos, dies } = exportaRepasDiari([...EXERCICIS, sis(P, 'p1'), sis(A, 'a1')], AMBDOS);
    expect(omesos).toEqual([]);
    expect(dies).toBe(1);
    const { doc, errors } = parseja(text);
    expect(errors).toEqual([]);
    const preguntes = Array.from(doc.getElementsByTagName('question')).filter((q) => q.getAttribute('type') !== 'category');
    expect(preguntes.map((q) => q.getAttribute('type'))).toEqual(['cloze', 'cloze']);
  });

  it('per defecte només entren els tipus que naixen aprovats (aprovacio.ts)', () => {
    const dies = diesDeRepas([sis(P, 'p1'), sis(A, 'a1'), sis(A, 'a2')]);
    const tipus = new Set(dies.flatMap(([, l]) => l.map((e) => e.tipus)));
    for (const t of tipus) expect(NAIX_APROVAT[t as keyof typeof NAIX_APROVAT]).toBe(true);
    expect(dies.flatMap(([, l]) => l).length).toBe([sis(P, 'p1'), sis(A, 'a1'), sis(A, 'a2')].filter((e) => NAIX_APROVAT[e.tipus as keyof typeof NAIX_APROVAT]).length);
  });
});
