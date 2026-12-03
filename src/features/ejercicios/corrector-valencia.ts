// Corrector determinista de les formes del català central que el valencià de les aules escriu d'una
// altra manera, només quan la correspondència és unívoca: «aquest» → «este», «serveix» → «servix»,
// «francès» → «francés», «tenir» → «tindre». El que va entre cometes no es toca: una cita del tema es
// queda com és. El que no té una sola correcció possible (per / per a, subjuntius, lèxic) no es
// corregix: ho avisa lint-valencia.ts perquè ho mire la professora.
// Sense dependències de Next: el fa servir també eval/valencia.
import type { Exercici } from './esquema.ts';

export type Canvi = { de: string; a: string };

const LLETRA = '\\p{L}\\p{N}·';

// Formes soltes amb una sola correcció.
const PARAULES: Record<string, string> = {
  aquest: 'este',
  aquesta: 'esta',
  aquests: 'estos',
  aquestes: 'estes',
  aqueix: 'eixe',
  aqueixa: 'eixa',
  aqueixos: 'eixos',
  aqueixes: 'eixes',
  meva: 'meua',
  meves: 'meues',
  teva: 'teua',
  teves: 'teues',
  seva: 'seua',
  seves: 'seues',
  avui: 'hui',
  surt: 'ix',
  surten: 'ixen',
  // llegir fa «llig, lliges, lligen» en valencià, no «llegix».
  llegeix: 'llig',
  llegeixes: 'lliges',
  llegeixen: 'lligen',
  // Ordinals i paraules en -è que el valencià escriu amb accent tancat (mai «què» ni «perquè»).
  cafè: 'café',
  vostè: 'vosté',
  comitè: 'comité',
  mercè: 'mercé',
  cinquè: 'cinqué',
  sisè: 'sisé',
  setè: 'seté',
  vuitè: 'huité',
  novè: 'nové',
  desè: 'desé',
  onzè: 'onzé',
  dotzè: 'dotzé',
  tretzè: 'tretzé',
  catorzè: 'catorzé',
  quinzè: 'quinzé',
  setzè: 'setzé',
  vintè: 'vinté',
};

// Infinitius amb forma valenciana pròpia. No es toquen si porten un pronom darrere («tenir-ne»
// seria «tindre'n»): eixos casos els avisa el detector.
const INFINITIUS: Record<string, string> = {
  tenir: 'tindre',
  venir: 'vindre',
  mantenir: 'mantindre',
  obtenir: 'obtindre',
  contenir: 'contindre',
  retenir: 'retindre',
  sostenir: 'sostindre',
  detenir: 'detindre',
  entretenir: 'entretindre',
  prevenir: 'previndre',
  convenir: 'convindre',
  intervenir: 'intervindre',
  provenir: 'provindre',
  esdevenir: 'esdevindre',
  sortir: 'eixir',
};

// Arrels de verbs que fan el present en -eix en el català central i en -ix en valencià: els
// incoatius i seguir amb els seus compostos. Les acabades en vocal prenen dièresi (produïx, obeïx).
// És una llista tancada a propòsit: «creix», «coneix», «apareix» o «mereix» no són incoatius.
export const ARRELS_INCOATIVES = [
  'serv', 'prefer', 'refer', 'ofer', 'pat', 'exig', 'defin', 'disting', 'sorg', 'compl',
  'reflect', 'un', 'reun', 'establ', 'garant', 'afeg', 'aplaud', 'consist', 'exist', 'insist',
  'persist', 'resist', 'assist', 'compart', 'repart', 'dirig', 'eleg', 'exerc', 'imprim',
  'suprim', 'oprim', 'decid', 'advert', 'divert', 'convert', 'invert', 'prohib', 'exhib', 'fing',
  'correg', 'agred', 'flor', 'nodr', 'repet', 'compet', 'requer', 'adquir', 'sugger', 'transfer',
  'interfer', 'confer', 'infer', 'difer', 'acud', 'presid', 'resid', 'coincid', 'dimit', 'afavor',
  'segu', 'aconsegu', 'persegu', 'prossegu', 'obe', 'enva', 'tra',
  'produ', 'reprodu', 'introdu', 'constru', 'reconstru', 'destru', 'instru', 'tradu', 'redu', 'dedu',
  'condu', 'sedu', 'indu', 'contribu', 'distribu', 'atribu', 'constitu', 'substitu', 'restitu',
  'influ', 'dilu', 'disminu', 'fru',
];

const VOCAL_FINAL = /[aeiou]$/;
const DESINENCIES: Record<string, string> = { eix: 'ix', eixen: 'ixen', eixes: 'ixes' };

function incoativa(arrel: string, desinencia: string): string {
  const val = DESINENCIES[desinencia]!;
  // segu+eix → seguix (la u de «gu» no fa diftong); produ+eix → produïx; obe+eix → obeïx
  if (VOCAL_FINAL.test(arrel) && !/[gq]u$/.test(arrel)) return arrel + 'ï' + val.slice(1);
  return arrel + val;
}

const INCOATIUS: Record<string, string> = Object.fromEntries(
  ARRELS_INCOATIVES.flatMap((arrel) => Object.keys(DESINENCIES).map((d) => [arrel + d, incoativa(arrel, d)])),
);

const alternatives = (formes: string[]) =>
  formes
    .sort((a, b) => b.length - a.length)
    .map((f) => f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('|');

const RE_PARAULES = new RegExp(`(?<![${LLETRA}])(${alternatives([...Object.keys(PARAULES), ...Object.keys(INCOATIUS)])})(?![${LLETRA}])`, 'giu');
const RE_INFINITIUS = new RegExp(`(?<![${LLETRA}])(${alternatives(Object.keys(INFINITIUS))})(?![${LLETRA}\\-'’])`, 'giu');
// Paraules acabades en -ès (anglès, francès, interès, progrès, permès…): en valencià, -és.
const RE_ES_OBERT = new RegExp(`(?<![${LLETRA}])([\\p{L}·]+)ès(?![${LLETRA}])`, 'giu');
// conèixer, aparèixer, merèixer, parèixer i compostos → -éixer
const RE_EIXER = new RegExp(`(?<![${LLETRA}])([\\p{L}·]+)èixer(?![${LLETRA}])`, 'giu');

function majuscules(original: string, nova: string): string {
  if (original.length > 1 && original === original.toUpperCase()) return nova.toUpperCase();
  if (original[0] !== original[0]!.toLowerCase()) return nova[0]!.toUpperCase() + nova.slice(1);
  return nova;
}

function corregixTros(text: string, canvis: Canvi[]): string {
  const aplica = (re: RegExp, nova: (m: string, ...g: string[]) => string) => {
    text = text.replace(re, (m: string, ...g: string[]) => {
      const a = majuscules(m, nova(m, ...g));
      if (a !== m) canvis.push({ de: m, a });
      return a;
    });
  };
  aplica(RE_PARAULES, (m) => PARAULES[m.toLowerCase()] ?? INCOATIUS[m.toLowerCase()] ?? m);
  aplica(RE_INFINITIUS, (m) => INFINITIUS[m.toLowerCase()] ?? m);
  aplica(RE_ES_OBERT, (_m, arrel) => `${arrel!.toLowerCase()}és`);
  aplica(RE_EIXER, (_m, arrel) => `${arrel!.toLowerCase()}éixer`);
  return text;
}

// Separa el text en trossos fora i dins de cometes («…», "…", “…”). Els de dins no es toquen.
const RE_CITA = /(«[^»]*»|"[^"]*"|“[^”]*”)/;

export function corregixValencia(text: string): { text: string; canvis: Canvi[] } {
  const canvis: Canvi[] = [];
  const trossos = text.split(RE_CITA);
  const nou = trossos.map((t, i) => (i % 2 === 1 ? t : corregixTros(t, canvis))).join('');
  return { text: nou, canvis };
}

// Les formes que corregiria, sense canviar res (per al detector de la interfície).
export function formesCentrals(text: string): Canvi[] {
  return corregixValencia(text).canvis;
}

// Corregix tots els camps d'un exercici. En les respostes curtes es conserva també la forma
// original com a resposta acceptada: l'alumnat pot copiar-la del tema.
export function corregixExercici(e: Exercici): { exercici: Exercici; canvis: Canvi[] } {
  const canvis: Canvi[] = [];
  const c = (s: string) => {
    const r = corregixValencia(s);
    canvis.push(...r.canvis);
    return r.text;
  };
  const s = e.solucio;
  let solucio = s;
  if ('respostes' in s) {
    const corregides = s.respostes.map(c);
    solucio = { respostes: [...new Set([...corregides, ...s.respostes])] };
  } else if ('buits' in s) solucio = { buits: s.buits.map(c) };
  else if ('parelles' in s) solucio = { parelles: s.parelles.map((p) => ({ esquerra: c(p.esquerra), dreta: c(p.dreta) })) };
  // En els desplegables es corregix la correcta i l'explicació, mai els distractors: un distractor
  // és una forma incorrecta a posta.
  else if ('desplegables' in s)
    solucio = {
      desplegables: s.desplegables.map((d) => ({
        ...d,
        correcta: c(d.correcta),
        ...(d.explicacio !== undefined ? { explicacio: c(d.explicacio) } : {}),
      })),
    };
  const exercici: Exercici = {
    ...e,
    enunciat: c(e.enunciat),
    retroalimentacio: c(e.retroalimentacio),
    opcions: e.opcions ? e.opcions.map(c) : e.opcions,
    solucio,
  };
  return { exercici, canvis };
}
