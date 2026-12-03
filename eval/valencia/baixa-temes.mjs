#!/usr/bin/env node
// Baixa de la Viquipèdia en català els temes públics d'una ronda de la prova i els talla per
// paràgrafs a uns 12.000 caràcters, com en la ronda 1. Escriu temes/<fitxer>.txt i temes/FONTS.md.
//   node eval/valencia/baixa-temes.mjs --ronda 2
// Llicència dels textos: CC BY-SA 4.0. Es guarda la revisió de cada article per a poder-lo citar.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const MAX = 12_000;
const TALLS_FINALS = /^(Vegeu també|Referències|Notes|Bibliografia|Enllaços externs|Obres)$/;

const RONDES = {
  2: [
    { titol: 'Faula', fitxer: '1-eso1-faula.txt', curs: '1ESO' },
    { titol: 'Vicent Andrés Estellés', fitxer: '2-eso4-estelles.txt', curs: '4ESO' },
    { titol: 'Normes de Castelló', fitxer: '3-bat1-normes-castello.txt', curs: '1BAT' },
  ],
};

const ronda = process.argv[process.argv.indexOf('--ronda') + 1];
const temes = RONDES[ronda];
if (!temes) {
  console.error('Ús: --ronda 2');
  process.exit(1);
}
const desti = path.join(DIR, `ronda-${ronda}`, 'temes');
fs.mkdirSync(desti, { recursive: true });

const files = [];
for (const t of temes) {
  const url = new URL('https://ca.wikipedia.org/w/api.php');
  for (const [k, v] of Object.entries({ action: 'query', prop: 'extracts|revisions', explaintext: '1', rvprop: 'ids', titles: t.titol, format: 'json', formatversion: '2' })) {
    url.searchParams.set(k, v);
  }
  // La Viquipèdia limita les peticions seguides: s'espera entre una i altra i es torna a provar.
  let pagina = null;
  for (let intent = 1; intent <= 4 && !pagina; intent++) {
    await new Promise((ok) => setTimeout(ok, 5000 * intent));
    const r = await fetch(url, { headers: { 'User-Agent': 'plataforma-estudi-eval/1.0' } });
    const cos = await r.text();
    if (cos.startsWith('{')) pagina = JSON.parse(cos).query.pages[0];
    else console.log(`  ${t.titol}: la Viquipèdia demana esperar (intent ${intent})`);
  }
  if (!pagina) throw new Error(`No s'ha pogut baixar «${t.titol}»`);
  const revisio = pagina.revisions[0].revid;
  const paragrafs = [];
  let mida = 0;
  for (const cru of pagina.extract.split('\n')) {
    const p = cru.replace(/^=+\s*(.*?)\s*=+$/, '$1').trim();
    if (!p) continue;
    if (TALLS_FINALS.test(p)) break;
    if (mida + p.length + 1 > MAX) break;
    paragrafs.push(p);
    mida += p.length + 1;
  }
  const text = `${paragrafs.join('\n')}\n`;
  fs.writeFileSync(path.join(desti, t.fitxer), text);
  files.push(`| ${t.fitxer} | [${pagina.title}](https://ca.wikipedia.org/w/index.php?oldid=${revisio}) | ${revisio} | ${t.curs} | ${text.length - 1} |`);
  console.log(`${t.fitxer}: ${pagina.title}, revisió ${revisio}, ${text.length - 1} caràcters`);
}

fs.writeFileSync(
  path.join(desti, 'FONTS.md'),
  [
    `# Temes públics de la ronda ${ronda}`,
    '',
    'Tres articles de la Viquipèdia en català, amb llicència [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.ca),',
    'distints dels de la ronda 1. Són material públic i estan escrits en l\'estàndard central: els exercicis han',
    'd\'eixir amb les formes valencianes.',
    '',
    '| Fitxer | Article | Revisió | Curs de la prova | Caràcters |',
    '|---|---|---|---|---|',
    ...files,
    '',
    'Cada fitxer és el principi de l\'article, tallat per paràgrafs a uns 12.000 caràcters, sense les seccions',
    'finals (referències, bibliografia, enllaços). Autoria: les persones que han editat cada article (vegeu',
    `l'historial de la revisió enllaçada). Es baixen amb \`node eval/valencia/baixa-temes.mjs --ronda ${ronda}\`.`,
    '',
  ].join('\n'),
);
