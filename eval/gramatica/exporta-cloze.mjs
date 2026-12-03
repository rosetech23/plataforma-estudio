#!/usr/bin/env node
// Fitxers Moodle XML (Cloze) reals per a provar la importació en Moodle 4.5: un de pronoms febles i un
// d'accentuació, amb els exercicis de la passada 2 que el jutge a cegues ha donat per bons, i el «Repàs
// diari» amb els mateixos. Usa els mateixos exportadors que l'aplicació (src/features/export-aules/).
// Un tipus sense cap exercici bo no fa fitxer (es diu).
//   node eval/gramatica/exporta-cloze.mjs   → eval/gramatica/passada-2/moodle/{<tipus>,repas-diari}.xml
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { exportaMoodleXml } from '../../src/features/export-aules/moodle-xml.ts';
import { exportaRepasDiari } from '../../src/features/export-aules/repas-diari.ts';

const P2 = path.join(path.dirname(fileURLToPath(import.meta.url)), 'passada-2');
const llig = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const clau = llig(path.join(P2, 'clau.json'));
const veredictes = llig(path.join(P2, 'veredictes', 'veredictes.json'));
const DIR_CONJUNT = { A: 'reverificades', B: 'noves' };

const perTipus = { pronoms_febles: [], accentuacio: [] };
for (const v of veredictes) {
  if (!v.passa) continue;
  const k = clau[v.id];
  const cas = llig(path.join(P2, DIR_CONJUNT[k.conjunt], `${k.cas}.json`));
  const { origen, consultats, ...e } = cas.exercicis.find((x) => x.origen === k.origen);
  perTipus[e.tipus].push({ ...e, id: v.id, curs: cas.curs, departament: 'Valencià' });
}

fs.mkdirSync(path.join(P2, 'moodle'), { recursive: true });
for (const [tipus, es] of Object.entries(perTipus)) {
  if (!es.length) {
    console.log(`${tipus}: cap exercici bo segons el jutge; no es fa fitxer`);
    continue;
  }
  const { text, omesos } = exportaMoodleXml(es);
  if (omesos.length) throw new Error(`${tipus}: l'exportador n'ha omés ${omesos.join(', ')}`);
  const f = path.join(P2, 'moodle', `${tipus}.xml`);
  fs.writeFileSync(f, text);
  console.log(`${path.relative(process.cwd(), f)}: ${es.length} preguntes Cloze`);
}

const totes = Object.values(perTipus).flat();
const diari = exportaRepasDiari(totes);
if (diari.omesos.length) throw new Error(`repàs diari: l'exportador n'ha omés ${diari.omesos.join(', ')}`);
const fd = path.join(P2, 'moodle', 'repas-diari.xml');
fs.writeFileSync(fd, diari.text);
console.log(`${path.relative(process.cwd(), fd)}: ${totes.length} preguntes Cloze en ${diari.dies} dies`);
