// Detector determinista de formes que no són les valencianes preferents a les aules. No corregix
// res: només avisa la professora perquè ho mire. No substituïx la revisió humana.

// Límits de paraula que entenen les lletres accentuades (el \b de JavaScript no les entén).
const paraules = (formes: string) => new RegExp(`(?<![\\p{L}\\p{N}·'’])(${formes})(?![\\p{L}\\p{N}·])`, 'giu');

const FORMES: [RegExp, string][] = [
  [paraules('aquest|aquesta|aquests|aquestes'), 'este, esta, estos, estes'],
  [paraules('aqueix|aqueixa|aqueixos|aqueixes'), 'eixe, eixa, eixos, eixes'],
  [paraules('meva|meves|teva|teves|seva|seves'), 'meua, teua, seua (meues, teues, seues)'],
  [paraules('sortir|surto|surts|surt|sortim|sortiu|surten|sortia|sortint'), 'eixir (isc, ix, eixim...)'],
  [paraules('tenir|venir|mantenir|obtenir|contenir|retenir|sostenir'), 'tindre, vindre, mantindre, obtindre...'],
  [
    paraules('serveix|serveixen|llegeix|llegeixen|prefereix|prefereixen|construeix|construeixen|produeix|produeixen|introdueix|introdueixen|reflecteix|reflecteixen|pateix|pateixen|ofereix|ofereixen|exigeix|exigeixen|defineix|defineixen|distingeix|distingeixen'),
    'incoatius en -ix, -ixen (servix, llig o llegix, preferix, oferix...)',
  ],
  [paraules('avui'), 'hui'],
  [paraules('nen|nena|nens|nenes'), 'xiquet, xiqueta, xiquets, xiquetes'],
  [paraules('parlo|penso|canto|llegeixo'), 'primera persona en -e (parle, pense, cante, llig)'],
  [paraules('conèixer|desconèixer|aparèixer|anglès|francès|cafè'), 'conéixer, desconéixer, aparéixer, anglés, francés, café'],
  [paraules('bueno|pues|vale|entonces|desde|hasta|hacia'), 'castellanisme'],
];

export type AvisLlengua = { forma: string; suggeriment: string };

export function avisosValencia(...textos: (string | null | undefined)[]): AvisLlengua[] {
  const vistos = new Map<string, AvisLlengua>();
  for (const t of textos) {
    if (!t) continue;
    for (const [re, suggeriment] of FORMES) {
      for (const m of t.matchAll(re)) {
        const forma = m[0].toLowerCase();
        if (!vistos.has(forma)) vistos.set(forma, { forma, suggeriment });
      }
    }
  }
  return [...vistos.values()];
}
