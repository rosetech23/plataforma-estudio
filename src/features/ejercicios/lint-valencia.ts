// Detector determinista de formes que no són les valencianes preferents a les aules. No corregix
// res: només avisa la professora perquè ho mire. No substituïx la revisió humana.
// Dos grups:
//  - les formes que el corrector (corrector-valencia.ts) canviaria soles: en un exercici generat ja
//    estan corregides, però poden tornar si la professora edita el text;
//  - les que no tenen una sola correcció possible i les ha de decidir ella: «per» + infinitiu,
//    infinitius amb pronom, primera persona en -o, castellanismes.
// El que va entre cometes no s'avisa: és una cita del tema.
import { ARRELS_INCOATIVES, formesCentrals } from './corrector-valencia.ts';

// Límits de paraula que entenen les lletres accentuades (el \b de JavaScript no les entén).
const paraules = (formes: string) => new RegExp(`(?<![\\p{L}\\p{N}·])(${formes})(?![\\p{L}\\p{N}·])`, 'giu');

// Infinitius de -enir i sortir amb un pronom darrere: «tenir-ne» és «tindre'n», «sortir-hi» és «eixir-hi».
const INFINITIUS_AMB_PRONOM = /(?<![\p{L}\p{N}·])((?:tenir|venir|mantenir|obtenir|contenir|retenir|sostenir|detenir|entretenir|prevenir|convenir|intervenir|provenir|esdevenir|sortir)[-'’]\p{L}+)/giu;

// «per» davant d'un infinitiu: si expressa finalitat, va «per a». Es descarten les paraules en -r o
// -re més freqüents que no són infinitius.
const NO_INFINITIUS = new Set([
  'sobre', 'sempre', 'nombre', 'ordre', 'centre', 'entre', 'dintre', 'altre', 'altres', 'pare', 'mare', 'primer',
  'darrer', 'carrer', 'lloguer', 'mar', 'lloc', 'llibre', 'cobre', 'febre', 'segle', 'setembre', 'octubre',
  'novembre', 'desembre', 'poder', 'deure', 'favor', 'exterior', 'interior', 'anterior', 'posterior', 'superior',
  'inferior', 'major', 'menor', 'millor', 'pitjor', 'amor', 'autor', 'lector', 'dolor', 'valor', 'color', 'error',
  'honor', 'terror', 'temor', 'treballador', 'escriptor', 'pintor', 'actor', 'sector', 'factor', 'cor', 'por',
  'ser', 'tenor', 'humor', 'senyor', 'rigor', 'vigor', 'motor', 'clar', 'escolar', 'popular', 'particular',
  'singular', 'regular', 'familiar',
]);
const PER_INFINITIU = /(?<![\p{L}\p{N}·])per\s+(\p{L}+(?:ar|er|ir|re|ur))(?![\p{L}\p{N}·'’-])/giu;

// Primera persona dels incoatius en -eixo (forma central): en valencià, -isc (serveixo → servisc;
// produeixo → produïsc). Només les arrels de la llista del corrector, perquè «deixo» no és incoatiu.
const INCOATIU_1A = new RegExp(`(?<![\\p{L}\\p{N}·])(${ARRELS_INCOATIVES.join('|')})eixo(?![\\p{L}\\p{N}·])`, 'giu');
const primeraIncoativa = (arrel: string) => `${arrel}${/[aeiou]$/i.test(arrel) && !/[gq]u$/i.test(arrel) ? 'ïsc' : 'isc'}`;

const ALTRES: [RegExp, string][] = [
  [paraules('nen|nena|nens|nenes'), 'xiquet, xiqueta, xiquets, xiquetes'],
  [paraules('parlo|penso|canto|llegeixo'), 'primera persona en -e (parle, pense, cante, llig)'],
  [paraules('bueno|pues|vale|entonces|desde|hasta|hacia'), 'castellanisme'],
];

export type AvisLlengua = { forma: string; suggeriment: string };

const senseCites = (t: string) => t.replace(/«[^»]*»|"[^"]*"|“[^”]*”/g, ' ');

export function avisosValencia(...textos: (string | null | undefined)[]): AvisLlengua[] {
  const vistos = new Map<string, AvisLlengua>();
  const afig = (forma: string, suggeriment: string) => {
    const f = forma.toLowerCase();
    if (!vistos.has(f)) vistos.set(f, { forma: f, suggeriment });
  };
  for (const t of textos) {
    if (!t) continue;
    for (const c of formesCentrals(t)) afig(c.de, c.a.toLowerCase());
    const net = senseCites(t);
    for (const m of net.matchAll(INFINITIUS_AMB_PRONOM)) afig(m[1]!, "infinitiu valencià amb el pronom: tindre'n, vindre-hi, eixir-ne…");
    for (const m of net.matchAll(PER_INFINITIU)) {
      if (!NO_INFINITIUS.has(m[1]!.toLowerCase())) afig(m[0], `si indica finalitat, «per a ${m[1]}»`);
    }
    for (const m of net.matchAll(INCOATIU_1A)) afig(m[0], primeraIncoativa(m[1]!.toLowerCase()));
    for (const [re, suggeriment] of ALTRES) for (const m of net.matchAll(re)) afig(m[0], suggeriment);
  }
  return [...vistos.values()];
}
