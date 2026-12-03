import { DOMParser } from '@xmldom/xmldom';
import { describe, expect, it } from 'vitest';
import { escapaCloze, exportaMoodleXml } from '@/features/export-aules/moodle-xml';
import { EXERCICIS } from './fixtures';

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
    expect(enunciat).toBe('<p>Ells {1:SHORTANSWER:=ixen} i nosaltres {1:SHORTANSWER:=eixim \\/ sortim} ]]&gt; fi.</p>');
  });
});

describe('escapaCloze', () => {
  it('escapa } # ~ / " i la barra invertida', () => {
    expect(escapaCloze('a}b#c~d/e\\f')).toBe('a\\}b\\#c\\~d\\/e\\\\f');
  });
});
