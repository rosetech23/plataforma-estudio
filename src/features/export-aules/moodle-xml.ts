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

const escapaHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Respostes incrustades (Cloze). Provat per a7 important i corregint intents en un Moodle 4.5.16
// (3-12-2026): Moodle només desfà l'escapament de «\}» i «\#»; «\/», «\"», «\\» i «\~» es queden
// literals i la resposta deixa de puntuar. «/» i «"» sense escapar funcionen, i l'apòstrof també.
// Una resposta amb «~» no es pot representar (separa respostes): l'exercici s'ometa.
// En SHORTANSWER, «*» és un comodí: per a un asterisc literal va «\*».
export function escapaCloze(s: string, tipus: 'SHORTANSWER' | 'MULTICHOICE' = 'MULTICHOICE'): string {
  const x = escapaHtml(s).replace(/([}#])/g, '\\$1');
  return tipus === 'SHORTANSWER' ? x.replace(/\*/g, '\\*') : x;
}

// Alternatives d'un buit de resposta curta: «el / lo» o «el | lo» són dos respostes vàlides, i en
// Cloze van separades (=el~=lo). Mai juntes en una sola resposta: no puntuaria cap de les dos.
export const alternatives = (s: string) =>
  s
    .split(/\s+\/\s+|\s*\|\s*/)
    .map((x) => x.trim())
    .filter(Boolean);

// Enunciat d'un Cloze dins de CDATA: cada «___» es canvia pel seu camp. Si algun camp no es pot
// representar (porta «~»), torna null i l'exercici s'ometa.
function enunciatCloze(enunciat: string, camps: (string | null)[]): string | null {
  if (camps.some((c) => c === null)) return null;
  const trossos = enunciat.split(MARCA_BUIT);
  let cos = escapaHtml(trossos[0] ?? '');
  camps.forEach((c, i) => {
    cos += `${c}${escapaHtml(trossos[i + 1] ?? '')}`;
  });
  return `<![CDATA[<p>${cos.replace(/\r?\n/g, '<br>').replace(/]]>/g, ']]]]><![CDATA[>')}</p>]]>`;
}

const ambTilde = (xs: string[]) => xs.some((x) => x.includes('~'));

function capcalera(e: ExerciciExport, n: number, tipus: string, enunciat?: string, retro?: string): string {
  return [
    `  <question type="${tipus}">`,
    `    <name>${text(titol(e, n))}</name>`,
    `    <questiontext format="html"><text>${enunciat ?? html(e.enunciat)}</text></questiontext>`,
    `    <generalfeedback format="html"><text>${retro ?? (e.retroalimentacio.trim() ? html(e.retroalimentacio.trim()) : '')}</text></generalfeedback>`,
    '    <defaultgrade>1</defaultgrade>',
    '    <hidden>0</hidden>',
  ].join('\n');
}

// Retroalimentació d'un exercici de gramàtica: la regla i la resposta de cada buit. L'explicació que
// escriu la IA per a cada buit és per a la professora i no ix cap a l'alumnat: no la revisa ningú.
function retroGramatica(e: ExerciciExport): string {
  if (!('desplegables' in e.solucio)) return '';
  const items = e.solucio.desplegables.map((d, i) => `<li>${i + 1}. <strong>${escapaHtml(d.correcta)}</strong></li>`).join('');
  const regla = e.retroalimentacio.trim() ? `<p>${escapaHtml(e.retroalimentacio.trim())}</p>` : '';
  return `<![CDATA[${`${regla}<ul>${items}</ul>`.replace(/]]>/g, ']]]]><![CDATA[>')}]]>`;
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
      const camps = s.buits.map((b) => {
        const alts = alternatives(b);
        return ambTilde(alts) ? null : `{1:SHORTANSWER:${alts.map((a) => `=${escapaCloze(a, 'SHORTANSWER')}`).join('~')}}`;
      });
      const enunciat = enunciatCloze(e.enunciat, camps);
      if (!enunciat) return null;
      return [capcalera(e, n, 'cloze', enunciat), '    <penalty>0.3333333</penalty>', '  </question>'].join('\n');
    }
    case 'pronoms_febles':
    case 'accentuacio': {
      if (!('desplegables' in s)) return null;
      // Desplegable amb les opcions barrejades (MULTICHOICE_S): una correcta i la resta a 0.
      const camps = s.desplegables.map((d) =>
        ambTilde([d.correcta, ...d.distractors])
          ? null
          : `{1:MULTICHOICE_S:=${escapaCloze(d.correcta)}${d.distractors.map((x) => `~${escapaCloze(x)}`).join('')}}`,
      );
      const enunciat = enunciatCloze(e.enunciat, camps);
      if (!enunciat) return null;
      return [capcalera(e, n, 'cloze', enunciat, retroGramatica(e)), '    <penalty>0.3333333</penalty>', '  </question>'].join('\n');
    }
  }
}

export function exportaMoodleXml(es: ExerciciExport[]): { text: string; omesos: string[] } {
  return xmlPerCategories(perCategoria(es));
}

// El fitxer Moodle XML d'unes categories ja fetes (cada una amb les seues preguntes, en ordre).
export function xmlPerCategories(grups: [string, ExerciciExport[]][]): { text: string; omesos: string[] } {
  const parts = ['<?xml version="1.0" encoding="UTF-8"?>', '<quiz>'];
  const omesos: string[] = [];
  for (const [cat, llista] of grups) {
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
