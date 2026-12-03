// Exportació en format Moodle XML (Aules). https://docs.moodle.org/en/Moodle_XML_format
import { MARCA_BUIT } from '../ejercicios/esquema.ts';
import { perCategoria, titol, type ExerciciExport } from './tipus.ts';

export function escapaXml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Text HTML dins de CDATA. «]]>» no pot aparéixer dins d'un CDATA: es partix.
function html(s: string): string {
  const cos = `<p>${escapaXml(s).replace(/\r?\n/g, '<br>')}</p>`;
  return `<![CDATA[${cos.replace(/]]>/g, ']]]]><![CDATA[>')}]]>`;
}

const text = (s: string) => `<text>${escapaXml(s)}</text>`;

// Dins d'una resposta incrustada (cloze) cal escapar } # ~ / " i la barra invertida.
export function escapaCloze(s: string): string {
  return escapaXml(s).replace(/([\\}#~/"])/g, '\\$1');
}

function capcalera(e: ExerciciExport, n: number, tipus: string, enunciat?: string): string {
  return [
    `  <question type="${tipus}">`,
    `    <name>${text(titol(e, n))}</name>`,
    `    <questiontext format="html"><text>${enunciat ?? html(e.enunciat)}</text></questiontext>`,
    `    <generalfeedback format="html"><text>${e.retroalimentacio.trim() ? html(e.retroalimentacio.trim()) : ''}</text></generalfeedback>`,
    '    <defaultgrade>1</defaultgrade>',
    '    <hidden>0</hidden>',
  ].join('\n');
}

const resposta = (fraccio: number, contingut: string, format = 'html') =>
  `    <answer fraction="${fraccio}" format="${format}"><text>${contingut}</text><feedback format="html"><text></text></feedback></answer>`;

function pregunta(e: ExerciciExport, n: number): string | null {
  const s = e.solucio;
  switch (e.tipus) {
    case 'test': {
      if (!e.opcions || !('correcta' in s)) return null;
      return [
        capcalera(e, n, 'multichoice'),
        '    <penalty>0.3333333</penalty>',
        '    <single>true</single>',
        '    <shuffleanswers>true</shuffleanswers>',
        '    <answernumbering>abc</answernumbering>',
        ...e.opcions.map((o, i) => resposta(i === s.correcta ? 100 : 0, html(o))),
        '  </question>',
      ].join('\n');
    }
    case 'vertader_fals':
      if (!('valor' in s)) return null;
      return [
        capcalera(e, n, 'truefalse'),
        '    <penalty>1</penalty>',
        resposta(s.valor ? 100 : 0, 'true', 'moodle_auto_format'),
        resposta(s.valor ? 0 : 100, 'false', 'moodle_auto_format'),
        '  </question>',
      ].join('\n');
    case 'resposta_curta':
      if (!('respostes' in s)) return null;
      return [
        capcalera(e, n, 'shortanswer'),
        '    <penalty>0.3333333</penalty>',
        '    <usecase>0</usecase>',
        ...s.respostes.map((r) => resposta(100, escapaXml(r), 'moodle_auto_format')),
        '  </question>',
      ].join('\n');
    case 'emparellar':
      if (!('parelles' in s)) return null;
      return [
        capcalera(e, n, 'matching'),
        '    <penalty>0.3333333</penalty>',
        '    <shuffleanswers>true</shuffleanswers>',
        ...s.parelles.map(
          (p) => `    <subquestion format="html"><text>${html(p.esquerra)}</text><answer>${text(p.dreta)}</answer></subquestion>`,
        ),
        '  </question>',
      ].join('\n');
    case 'omplir_buits': {
      if (!('buits' in s)) return null;
      const trossos = e.enunciat.split(MARCA_BUIT);
      let cos = escapaXml(trossos[0] ?? '');
      s.buits.forEach((b, i) => {
        cos += `{1:SHORTANSWER:=${escapaCloze(b)}}${escapaXml(trossos[i + 1] ?? '')}`;
      });
      const enunciat = `<![CDATA[<p>${cos.replace(/\r?\n/g, '<br>').replace(/]]>/g, ']]]]><![CDATA[>')}</p>]]>`;
      return [capcalera(e, n, 'cloze', enunciat), '    <penalty>0.3333333</penalty>', '  </question>'].join('\n');
    }
  }
}

export function exportaMoodleXml(es: ExerciciExport[]): { text: string; omesos: string[] } {
  const parts = ['<?xml version="1.0" encoding="UTF-8"?>', '<quiz>'];
  const omesos: string[] = [];
  for (const [cat, llista] of perCategoria(es)) {
    parts.push(
      '  <question type="category">',
      `    <category>${text(cat)}</category>`,
      '    <info format="html"><text></text></info>',
      '  </question>',
    );
    llista.forEach((e, i) => {
      const q = pregunta(e, i + 1);
      if (q) parts.push(q);
      else omesos.push(e.id);
    });
  }
  parts.push('</quiz>');
  return { text: `${parts.join('\n')}\n`, omesos };
}
