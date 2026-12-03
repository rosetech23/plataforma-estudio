#!/usr/bin/env node
// Banc del comprovador de la segona comprovació: les frases de casos.json (oracle escrit abans de
// cap crida) amb el comprovador real de l'aplicació (comprovadorGemini), un model cada vegada.
//   node eval/gramatica/segona/run.mjs [model…]
// Escriu resultats-<model>.json (amb les crides, per al gasto total de les proves) i RESULTAT.md.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { comprovadorGemini } from '../../../src/features/ejercicios/segona-comprovacio.ts';
import { costUsd } from '../../../src/features/ejercicios/preus.ts';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const ARREL = path.resolve(DIR, '../../..');
const MODELS = process.argv.slice(2).length ? process.argv.slice(2) : ['gemini-3.8-flash', 'gemini-3.1-pro-preview'];
const { casos } = JSON.parse(fs.readFileSync(path.join(DIR, 'casos.json'), 'utf8'));
const m = fs.readFileSync(path.join(ARREL, '.env.local'), 'utf8').match(/^GEMINI_API_KEY=(.+)$/m);
const apiKey = process.env.GEMINI_API_KEY ?? m?.[1]?.trim();
if (!apiKey) throw new Error('Falta GEMINI_API_KEY');

const files = [];
for (const model of MODELS) {
  const crides = [];
  const registra = (mod, inici, consum, ok, error) =>
    crides.push({ model: mod, ok, ms: Date.now() - inici, ...consum, costUsd: costUsd(mod, consum), ...(error ? { error } : {}) });
  const comprova = comprovadorGemini({ apiKey, models: [model], registra });
  const t0 = Date.now();
  const v = await comprova(casos.map(({ id, frase, opcions }) => ({ id, frase, opcions })));
  const ms = Date.now() - t0;
  const res = casos.map((c) => {
    const r = v.get(c.id) ?? { forma: null, fraseCorrecta: false };
    const passaria = r.forma !== null && r.fraseCorrecta;
    const tipus =
      c.esperada === null
        ? (passaria ? 'tria_on_cal_dubtar' : 'ok')
        : !passaria
          ? (r.forma === c.esperada ? 'frase_marcada' : 'dubte')
          : r.forma === c.esperada
            ? 'ok'
            : 'tria_mal';
    return { id: c.id, esperada: c.esperada, forma: r.forma, fraseCorrecta: r.fraseCorrecta, tipus };
  });
  fs.writeFileSync(path.join(DIR, `resultats-${model}.json`), `${JSON.stringify({ model, ms, crides, res }, null, 2)}\n`);
  const compta = (t) => res.filter((x) => x.tipus === t).length;
  const cost = crides.reduce((s, c) => s + c.costUsd, 0);
  files.push(`| ${model} | ${compta('ok')}/${res.length} | ${compta('tria_mal') + compta('tria_on_cal_dubtar')} | ${compta('dubte') + compta('frase_marcada')} | ${(ms / 1000).toFixed(1)} s | ${cost.toFixed(4)} $ |`);
  console.log(model, res.filter((x) => x.tipus !== 'ok').map((x) => `${x.id}:${x.tipus}:${x.forma}`).join(' '));
}
fs.writeFileSync(
  path.join(DIR, 'RESULTAT.md'),
  [
    '# Banc del comprovador (segona comprovació)',
    '',
    `Executat el ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC sobre els ${casos.length} casos de \`casos.json\`.`,
    '',
    '| Model | Encerts | Tria una forma dolenta (deixaria passar un buit dolent) | Dubta en un cas clar (es torna a generar) | Temps | Cost |',
    '|---|---|---|---|---|---|',
    ...files,
    '',
    'El detall de cada cas és en `resultats-<model>.json`.',
    '',
  ].join('\n'),
);
