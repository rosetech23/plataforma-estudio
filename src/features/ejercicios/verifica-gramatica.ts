// Comprovació determinista dels exercicis de gramàtica (pronoms febles i accentuació) amb el
// diccionari valencià. És la que descriu eval/gramatica/ORACLE.md, i la mateixa per a l'aplicació i
// per a la prova. «És millor que no isca a que isca malament» (Rosa, 3-12-2026):
//  - si la resposta correcta d'un buit no passa, l'exercici sencer no ix;
//  - si només fallen els distractors, el buit es tanca (la paraula correcta torna al text);
//  - un exercici amb menys de MIN_BUITS buits no ix.
// El que el diccionari no pot dir (quina de dos paraules reals va en eixa frase, o si un pronom
// correspon al referent) ho decidix després la segona comprovació (segona-comprovacio.ts).
// Sense dependències de Next: la fan servir l'aplicació, els tests i eval/gramatica.
import type { Diccionari } from './diccionari.ts';
import { apostrofs, comptaBuits, MARCA_BUIT, type Desplegable, type Exercici } from './esquema.ts';

export const MIN_BUITS = 3;
const MAX_DISTRACTORS_ACCENT = 3;
const MAX_DISTRACTORS_PRONOM = 3;

export type MotiuExercici =
  | 'tipus'
  | 'buits_no_quadren'
  | 'correcta_no_es_una_paraula'
  | 'correcta_fora_diccionari'
  | 'correcta_no_es_pronom'
  | 'enllac'
  | 'reforcada_darrere'
  | 'elisio'
  | 'diacritic_suprimit'
  | 'pocs_buits';
export type MotiuBuit = 'cap_distractor' | 'la_davant_i_u';
export type Tancat = { buit: number; correcta: string; motiu: MotiuBuit };
export type Verificacio =
  | { ok: true; exercici: Exercici; tancats: Tancat[]; distractorsLlevats: { buit: number; forma: string; motiu: string }[] }
  | { ok: false; motiu: MotiuExercici; buit?: number; forma?: string };

const esLletra = (c: string | undefined) => !!c && /[\p{L}·]/u.test(c);
const finalDe = (s: string) => s.match(/[\p{L}·'-]*$/u)?.[0] ?? '';
const iniciDe = (s: string) => s.match(/^[\p{L}·'-]*/u)?.[0] ?? '';
const VOCAL_O_H = /^h?[aeiouàèéíòóúïü]/iu;
const I_U_ATONES = /^h?[iuíú]/iu; // «la» davant d'i/u: depén de l'accent, no es pot comprovar
const ajustaMajuscula = (model: string, s: string) =>
  /^\p{Lu}/u.test(model) && /^\p{Ll}/u.test(s) ? s[0]!.toUpperCase() + s.slice(1) : s;

// ── Accentuació ─────────────────────────────────────────────────────────────────────────────────

const MARQUES: Record<string, string[]> = { a: ['à'], e: ['è', 'é'], i: ['í'], o: ['ò', 'ó'], u: ['ú'] };
const SENSE_MARCA: Record<string, string> = { à: 'a', á: 'a', è: 'e', é: 'e', í: 'i', ì: 'i', ò: 'o', ó: 'o', ú: 'u', ù: 'u' };

// Variants d'una paraula canviant només l'accent: sense accent, i amb cada accent possible en la
// vocal que el porta i en les tres últimes vocals (la tercera, per a les esdrúixoles: sense ella,
// «historia» no trobaria mai «història»). La pròpia paraula no hi és. Ordre: primer sense accent,
// després la mateixa vocal i després les altres, de la final cap arrere.
export function variantsAccent(paraula: string): string[] {
  const p = paraula.toLowerCase();
  const lletres = [...p];
  const nua = lletres.map((c) => SENSE_MARCA[c] ?? c);
  const marcada = lletres.findIndex((c) => c in SENSE_MARCA);
  const vocals = nua.flatMap((c, i) => (c in MARQUES ? [i] : []));
  const posicions = [...new Set([...(marcada >= 0 ? [marcada] : []), ...vocals.slice(-3).reverse()])];
  const eixida: string[] = [];
  const afig = (xs: string[]) => {
    const s = xs.join('');
    if (s !== p && !eixida.includes(s)) eixida.push(s);
  };
  afig(nua);
  for (const i of posicions) {
    for (const m of MARQUES[nua[i]!] ?? []) {
      const c = [...nua];
      c[i] = m;
      afig(c);
    }
  }
  return eixida.map((v) => ajustaMajuscula(paraula, v));
}

// Dos formes amb l'accent en la mateixa vocal i només de timbre distint (café/cafè, anglés/anglès,
// conéixer/conèixer): l'AVL admet les dos, així que la variant no és ni distractor ni homògraf.
const nuaDe = (s: string) => [...s.toLowerCase()].map((c) => SENSE_MARCA[c] ?? c).join('');
const posicioAccent = (s: string) => [...s.toLowerCase()].findIndex((c) => c in SENSE_MARCA);
const sonDobleAccentuacio = (a: string, b: string) =>
  nuaDe(a) === nuaDe(b) && posicioAccent(a) >= 0 && posicioAccent(a) === posicioAccent(b);

// Parells coneguts que només canvien en l'accent i que són tots dos paraules: els diacrítics que es
// mantenen i les esdrúixoles que coincidixen amb una forma verbal. Es marquen sempre, encara que el
// diccionari no en tinga alguna; la resta de parells els troba el diccionari.
export const HOMOGRAFS_CONEGUTS: [string, string][] = [
  ['bé', 'be'], ['déu', 'deu'], ['és', 'es'], ['mà', 'ma'], ['més', 'mes'], ['món', 'mon'], ['pèl', 'pel'],
  ['què', 'que'], ['sé', 'se'], ['sí', 'si'], ['sòl', 'sol'], ['són', 'son'], ['té', 'te'], ['ús', 'us'],
  ['vós', 'vos'],
  ['història', 'historia'], ['pàgina', 'pagina'], ['pràctica', 'practica'], ['crítica', 'critica'],
  ['pública', 'publica'], ['fàbrica', 'fabrica'], ['àncora', 'ancora'], ['límit', 'limit'],
  ['canvià', 'canvia'], ['parlà', 'parla'], ['cantà', 'canta'], ['està', 'esta'],
];
// Diacrítics que la reforma de 2016 va llevar («dona» com a verb ja va sense accent en el DNV de
// l'AVL). El diccionari encara els admet, però no s'ensenyen: si la correcta n'és un, l'exercici no
// ix (el text quedaria amb un accent que ja no es posa), i com a opció no s'oferixen mai.
export const DIACRITICS_SUPRIMITS = new Set([
  'bóta', 'cóc', 'cóm', 'cós', 'dés', 'dóna', 'dónes', 'féu', 'fóra', 'mòlt', 'móra', 'nét', 'ós', 'rés', 'sèu',
  'sóc', 'vénen', 'véns', 'vés',
]);
const parellsConeguts = (w: string) => {
  const x = w.toLowerCase();
  return HOMOGRAFS_CONEGUTS.flatMap(([a, b]) => (a === x ? [b] : b === x ? [a] : []));
};

type ResultatBuit =
  | { estat: 'ok'; desplegable: Desplegable; llevats: { forma: string; motiu: string }[] }
  | { estat: 'tanca'; motiu: MotiuBuit }
  | { estat: 'falla'; motiu: MotiuExercici; forma?: string };

function buitAccent(d: Diccionari, b: Desplegable, abans: string, despres: string): ResultatBuit {
  const w = b.correcta;
  if (!/^[\p{L}·-]+$/u.test(w)) return { estat: 'falla', motiu: 'correcta_no_es_una_paraula', forma: w };
  const anterior = abans.at(-1);
  if (esLletra(anterior) || esLletra(despres[0])) return { estat: 'falla', motiu: 'enllac', forma: w };
  // Una elisió davant («d'___», «l'___»): es comprova amb ella.
  const prefix = anterior === "'" ? finalDe(abans) : '';
  if (!d.correcta(prefix + w)) return { estat: 'falla', motiu: 'correcta_fora_diccionari', forma: prefix + w };
  if (DIACRITICS_SUPRIMITS.has(w.toLowerCase())) return { estat: 'falla', motiu: 'diacritic_suprimit', forma: w };
  const llevats: { forma: string; motiu: string }[] = [];
  // Primer els parells coneguts (història/historia), després els que troba el diccionari
  // (historià, pretèrit literari d'historiar).
  const homografs: string[] = parellsConeguts(w).map((v) => ajustaMajuscula(w, v));
  const rebutjades: string[] = [];
  const existix = (v: string) => d.correcta(v) || (!!prefix && d.correcta(prefix + v));
  for (const v of variantsAccent(w)) {
    if (homografs.some((h) => h.toLowerCase() === v.toLowerCase())) continue;
    if (DIACRITICS_SUPRIMITS.has(v.toLowerCase())) llevats.push({ forma: v, motiu: 'diacritic_suprimit' });
    else if (!existix(v)) rebutjades.push(v);
    else if (sonDobleAccentuacio(w, v)) llevats.push({ forma: v, motiu: 'doble_accentuacio' });
    else homografs.push(v);
  }
  // Els homògrafs van primer (com a molt dos): són justament l'error que interessa ensenyar
  // (història/historia). Després, una variant que el diccionari rebutja (història/história). Quina va
  // en la frase ho decidix la segona comprovació, en generar (segona-comprovacio.ts).
  const distractors = [...homografs.slice(0, 2), ...rebutjades].slice(0, MAX_DISTRACTORS_ACCENT);
  if (!distractors.length) return { estat: 'tanca', motiu: 'cap_distractor' };
  // Els homògrafs es tornen a calcular sempre: els que portara el buit no valen.
  const desplegable: Desplegable = { ...b, distractors };
  delete desplegable.homografs;
  if (homografs.length) desplegable.homografs = homografs;
  return { estat: 'ok', desplegable, llevats };
}

// ── Pronoms febles ──────────────────────────────────────────────────────────────────────────────

const PECES = new Set(['em', 'me', 'm', 'et', 'te', 't', 'es', 'se', 's', 'el', 'lo', 'l', 'la', 'ho', 'els', 'ls', 'los', 'les', 'li', 'ens', 'ns', 'nos', 'us', 'vos', 'en', 'ne', 'n', 'hi']);
// Formes que s'apostrofen davant de vocal o h.
const ELIDIBLES = new Set(['el', 'lo', 'em', 'me', 'et', 'te', 'es', 'se', 'en', 'ne']);
// A quin pronom correspon cada peça (per a saber si un distractor és una altra forma del mateix).
const IDENTITAT: Record<string, string[]> = {
  em: ['1s'], me: ['1s'], m: ['1s'], et: ['2s'], te: ['2s'], t: ['2s'], es: ['r'], se: ['r'], s: ['r'],
  el: ['m'], lo: ['m'], l: ['m', 'f'], la: ['f'], ho: ['ho'], els: ['els'], ls: ['els'], los: ['els'],
  les: ['les'], li: ['li'], ens: ['1p'], ns: ['1p'], nos: ['1p'], us: ['2p'], vos: ['2p'], en: ['en'],
  ne: ['en'], n: ['en'], hi: ['hi'],
};
// Combinacions que l'AVL admet de dos maneres (la valenciana amb «li» i la general amb «hi»): mai
// una de correcta i l'altra de distractor. Es comparen per les peces en forma plena, siga quina siga
// la grafia (li'l, -li'l, l'hi, -l'hi; li'ls, els hi, 'ls-hi, -los-hi…).
const PLENA: Record<string, string> = {
  me: 'em', m: 'em', te: 'et', t: 'et', se: 'es', s: 'es', lo: 'el', ls: 'els', los: 'els', ns: 'ens', nos: 'ens',
  vos: 'us', ne: 'en', n: 'en',
};
const EQUIVALENTS: [string, string][] = [
  ['li l', 'l hi'], ['li el', 'l hi'], ['li la', 'la hi'], ['li els', 'els hi'], ['li les', 'les hi'], ['li ho', 'l hi'], ['li en', 'en hi'],
];
// Formes reforçades: només van davant del verb. Darrere, amb guionet, no són mai bones: «compra-el»,
// «ajudar-em». El diccionari no les para (parteix pel guionet i «el», «em» són paraules).
const REFORCADES = new Set(['em', 'et', 'es', 'el', 'els', 'ens', 'en']);
const FORMA_PRONOM = /^[-']?[a-z]+(?:(?:' |[-' ])[a-z]+)*'?$/;

const peces = (f: string) => f.toLowerCase().split(/[-'\s]+/).filter(Boolean);
type Classe = 'encl' | 'elid' | 'lliure';
const classe = (f: string): Classe => (/^[-']/.test(f) ? 'encl' : f.endsWith("'") ? 'elid' : 'lliure');
export function esFormaPronom(f: string): boolean {
  const x = f.toLowerCase();
  if (!FORMA_PRONOM.test(x)) return false;
  // El guionet només va darrere del verb: «li-ho dic» no s'escriu així.
  // «us» darrere del verb va amb guionet («perdre-us», DNV), mai apostrofat: «'us» no és forma vàlida.
  if (/'us(?![a-z])/.test(x)) return false;
  if (classe(x) !== 'encl' && x.includes('-')) return false;
  const ps = peces(x);
  return ps.length >= 1 && ps.length <= 3 && ps.every((p) => PECES.has(p));
}
// Els pronoms de cada peça. «l'» davant pot ser el o la; «'l» darrere (forma reduïda) només és el.
const identitats = (f: string) => {
  const x = f.toLowerCase();
  return [...x.matchAll(/[a-z]+/g)].map((m) => (m[0] === 'l' && x[m.index - 1] === "'" ? ['m'] : (IDENTITAT[m[0]] ?? [])));
};
// Les mateixes peces i el mateix pronom en cada una (em/me/'m; el/lo/'l).
function mateixPronom(a: string, b: string): boolean {
  const ia = identitats(a);
  const ib = identitats(b);
  return ia.length === ib.length && ia.every((xs, i) => xs.some((x) => ib[i]!.includes(x)));
}
const clauPlena = (f: string) => peces(f).map((p) => PLENA[p] ?? p).join(' ');
const equivalents = (a: string, b: string) => {
  const x = clauPlena(a);
  const y = clauPlena(b);
  return x !== y && EQUIVALENTS.some(([p, q]) => (p === x && q === y) || (p === y && q === x));
};
// Alguna peça reforçada darrere d'un guionet (només té sentit en formes enclítiques).
const reforcadaDarrere = (f: string) =>
  [...f.toLowerCase().matchAll(/(^|[-'\s])([a-z]+)/g)].some((m) => m[1] === '-' && REFORCADES.has(m[2]!));

// La forma escrita amb el que té enganxat (el verb darrere o davant), separada per espais:
// cada tros ha de ser al diccionari.
function escritaAmbElVerb(forma: string, abans: string, despres: string): string[] {
  const c = classe(forma);
  const s = (c === 'encl' ? finalDe(abans) : '') + forma + (forma.endsWith("'") ? iniciDe(despres) : '');
  return s.toLowerCase().split(/\s+/).filter(Boolean);
}

function buitPronom(d: Diccionari, b: Desplegable, abans: string, despres: string): ResultatBuit {
  const f = b.correcta;
  if (!esFormaPronom(f)) return { estat: 'falla', motiu: 'correcta_no_es_pronom', forma: f };
  const c = classe(f);
  const anterior = abans.at(-1);
  // Enllaç: l'enclític va enganxat al verb d'abans; la forma elidida, al verb de després; la forma
  // lliure, separada pels dos costats.
  if ((c === 'encl') !== esLletra(anterior)) return { estat: 'falla', motiu: 'enllac', forma: f };
  if (f.endsWith("'") !== esLletra(despres[0])) return { estat: 'falla', motiu: 'enllac', forma: f };
  if (c === 'encl' && reforcadaDarrere(f)) return { estat: 'falla', motiu: 'reforcada_darrere', forma: f };

  // Elisió davant de vocal o h (només si va davant del verb i no és enclític).
  const seguent = iniciDe(despres.trimStart());
  const darrera = peces(f).at(-1)!;
  if (c !== 'encl') {
    if (f.endsWith("'")) {
      if (!VOCAL_O_H.test(seguent)) return { estat: 'falla', motiu: 'elisio', forma: f };
      if (darrera === 'l' && I_U_ATONES.test(seguent)) return { estat: 'tanca', motiu: 'la_davant_i_u' };
    } else if (VOCAL_O_H.test(seguent)) {
      if (darrera === 'la') {
        if (I_U_ATONES.test(seguent)) return { estat: 'tanca', motiu: 'la_davant_i_u' };
        return { estat: 'falla', motiu: 'elisio', forma: f };
      }
      if (ELIDIBLES.has(darrera)) return { estat: 'falla', motiu: 'elisio', forma: f };
    }
  }
  // La forma escrita amb el verb (enclítica o elidida) ha de ser al diccionari: «compra'l» sí, «compra-lo» no.
  if (escritaAmbElVerb(f, abans, despres).some((t) => !d.correcta(t))) return { estat: 'falla', motiu: 'enllac', forma: f };

  const llevats: { forma: string; motiu: string }[] = [];
  const distractors: string[] = [];
  const vistes = new Set([f.toLowerCase()]);
  for (const brut of b.distractors) {
    const x = ajustaMajuscula(f, brut);
    const k = x.toLowerCase();
    if (vistes.has(k)) llevats.push({ forma: x, motiu: 'repetit' });
    else if (!esFormaPronom(x)) llevats.push({ forma: x, motiu: 'no_es_pronom' });
    else if (equivalents(f, x)) llevats.push({ forma: x, motiu: 'equivalent' });
    else if (
      mateixPronom(f, x) &&
      classe(x) === c &&
      (c !== 'encl' || (!reforcadaDarrere(x) && escritaAmbElVerb(x, abans, despres).every((t) => d.correcta(t))))
    ) {
      // Una altra forma del mateix pronom en la mateixa posició: davant del verb, l'AVL en pot admetre
      // dos (em/me, el/lo, us/vos); darrere, només es queda si el diccionari la rebutja.
      llevats.push({ forma: x, motiu: 'podria_ser_valida' });
    } else if (distractors.length < MAX_DISTRACTORS_PRONOM) distractors.push(x);
    vistes.add(k);
  }
  if (!distractors.length) return { estat: 'tanca', motiu: 'cap_distractor' };
  return { estat: 'ok', desplegable: { ...b, distractors }, llevats };
}

// ── Enllaç escrit de dos maneres ────────────────────────────────────────────────────────────────
// La IA (i la professora) poden posar el guionet en el text («portar-___» amb «los») o en la resposta
// («portar___» amb «-los»), i deixar un espai on no toca («___ he» amb «l'»). Es passa tot a una sola
// forma abans de comprovar: el text no porta res enganxat al buit, i cada opció porta el seu guionet o
// apòstrof. No canvia cap paraula: només on va el guionet o l'espai.
function ajustaEnllac(trossos: string[], buits: Desplegable[]): { trossos: string[]; buits: Desplegable[] } {
  const t = [...trossos];
  const b = buits.map((x) => ({ ...x, distractors: [...x.distractors] }));
  for (let i = 0; i < b.length; i++) {
    const abans = t[i] ?? '';
    const despres = t[i + 1] ?? '';
    const enganxat = abans.match(/[\p{L}·]([-'’])$/u);
    if (enganxat) {
      const signe = enganxat[1] === '-' ? '-' : "'";
      const posa = (f: string) => (/^[-'’]/.test(f) ? f : signe + f);
      t[i] = abans.slice(0, -1);
      b[i] = { ...b[i]!, correcta: posa(b[i]!.correcta), distractors: b[i]!.distractors.map(posa) };
    } else if (classe(b[i]!.correcta) === 'encl' && /[\p{L}·]\s+$/u.test(abans)) {
      t[i] = abans.trimEnd();
    }
    const c = classe(b[i]!.correcta);
    if (c === 'elid' && /^\s+\p{L}/u.test(despres)) t[i + 1] = despres.trimStart();
    else if (c === 'lliure' && /^\p{L}/u.test(despres)) t[i + 1] = ' ' + despres;
  }
  return { trossos: t, buits: b };
}

// ── Exercici sencer ─────────────────────────────────────────────────────────────────────────────

export function verificaGramatica(d: Diccionari, e: Exercici): Verificacio {
  if ((e.tipus !== 'pronoms_febles' && e.tipus !== 'accentuacio') || !('desplegables' in e.solucio)) return { ok: false, motiu: 'tipus' };
  if (comptaBuits(e.enunciat) !== e.solucio.desplegables.length || e.solucio.desplegables.length === 0) return { ok: false, motiu: 'buits_no_quadren' };
  const net = { trossos: e.enunciat.split(MARCA_BUIT), buits: e.solucio.desplegables.map((b) => ({ ...b, correcta: apostrofs(b.correcta).trim(), distractors: b.distractors.map((x) => apostrofs(x).trim()) })) };
  const { trossos, buits } = e.tipus === 'pronoms_febles' ? ajustaEnllac(net.trossos, net.buits) : net;

  const tancats: Tancat[] = [];
  const distractorsLlevats: { buit: number; forma: string; motiu: string }[] = [];
  const queden: Desplegable[] = [];
  let text = trossos[0] ?? '';
  for (let i = 0; i < buits.length; i++) {
    const b = buits[i]!;
    // El context és el text tal com quedarà: els buits anteriors ja tancats porten la seua paraula.
    const abans = text;
    const despres = trossos[i + 1] ?? '';
    const r = e.tipus === 'accentuacio' ? buitAccent(d, b, abans, despres) : buitPronom(d, b, abans, despres);
    if (r.estat === 'falla') return { ok: false, motiu: r.motiu, buit: i, forma: r.forma };
    if (r.estat === 'tanca') {
      tancats.push({ buit: i, correcta: b.correcta, motiu: r.motiu });
      text += b.correcta + despres;
      continue;
    }
    for (const l of r.llevats) distractorsLlevats.push({ buit: i, ...l });
    queden.push(r.desplegable);
    text += MARCA_BUIT + despres;
  }
  if (queden.length < MIN_BUITS) return { ok: false, motiu: 'pocs_buits' };
  return { ok: true, exercici: { ...e, enunciat: text, solucio: { desplegables: queden } }, tancats, distractorsLlevats };
}
