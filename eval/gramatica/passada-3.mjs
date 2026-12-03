#!/usr/bin/env node
// Passada 3 de la prova de gramàtica (annex de l'ORACLE.md, 3-12-2026 23:46): només pronoms febles, amb
// el text «-us» corregit (9a1da00). Només gemini-3.8-flash i només un conjunt nou (B), un cas per curs.
//   node eval/gramatica/passada-3.mjs            B (noves) i el lot anònim
//   node eval/gramatica/passada-3.mjs --puntua   puntua amb passada-3/veredictes/veredictes.json
// Còpia de passada-2.mjs sense el conjunt A ni la mètrica d'accentuació.
// Les dos passen per les mateixes funcions de src/ que l'aplicació: processaGramatica (diccionari i
// regla fixa) i comprovaGramatica (segona comprovació, amb el comprovador real).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { comprovaGramatica, generaGramatica, processaGramatica } from '../../src/features/ejercicios/generar.ts';
import { comprovadorGemini, consultesDe } from '../../src/features/ejercicios/segona-comprovacio.ts';
import { diccionari } from '../../src/features/ejercicios/diccionari.ts';
import { costUsd } from '../../src/features/ejercicios/preus.ts';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const ARREL = path.resolve(DIR, '../..');
const P2 = path.join(DIR, 'passada-3');
const MODEL = 'gemini-3.8-flash';
const COMPROVACIO = ['gemini-3.1-pro-preview', 'gemini-3.8-flash'];
const NOMBRE = 3;
const BUITS = 6;
const LIMIT_TOTAL_USD = 2.6; // +1,00 $ per a la passada 3 (decisió de 83, 3-12 23:42)
const CASOS = ['1ESO:ESO-1-2', '2ESO:ESO-1-2', '3ESO:ESO-3-4', '4ESO:ESO-3-4', '1BAT:BAT-1', '2BAT:BAT-2'].map((x) => {
  const [curs, tram] = x.split(':');
  return { curs, tram, tipus: 'pronoms_febles', nom: `${curs}-pronoms_febles` };
});
const DEMANATS = CASOS.length * NOMBRE;

const llig = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const escriu = (f, x) => {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, `${JSON.stringify(x, null, 2)}\n`);
};
const arrodonix = (x) => Math.round(x * 1_000_000) / 1_000_000;
const { criteris } = llig(path.join(ARREL, 'data/curriculo/valencia-llengua-literatura.json'));
const criterisTram = (tram) => criteris.filter((c) => c.tram === tram).map((c) => ({ codi: c.codi, text: c.text_va }));
const fitxer = (conjunt, cas) => path.join(P2, conjunt === 'A' ? 'reverificades' : 'noves', `${cas.nom}.json`);

function gastFacturat() {
  let t = 0;
  const recorre = (d) => {
    for (const f of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, f.name);
      if (f.isDirectory()) recorre(p);
      else if (f.name.endsWith('.json') && !['cegues.json', 'clau.json', 'veredictes.json', 'casos.json'].includes(f.name)) {
        const x = llig(p);
        for (const c of Array.isArray(x.crides) ? x.crides : []) if (c.facturada !== false) t += c.costUsd ?? 0;
      }
    }
  };
  recorre(path.join(ARREL, 'eval'));
  return arrodonix(t);
}

function clau() {
  const m = fs.readFileSync(path.join(ARREL, '.env.local'), 'utf8').match(/^GEMINI_API_KEY=(.+)$/m);
  const k = process.env.GEMINI_API_KEY ?? m?.[1]?.trim();
  if (!k) throw new Error('Falta GEMINI_API_KEY');
  return k;
}

// La porta nova sobre una eixida crua, guardant què s'ha consultat i què ha dit el comprovador.
async function passaPorta(dic, apiKey, cru, cas, crides) {
  const registra = (model, inici, consum, ok, error) =>
    crides.push({ model, ok, inici: new Date(inici).toISOString(), ms: Date.now() - inici, ...consum, costUsd: costUsd(model, consum), ...(error ? { error } : {}), us: 'segona_comprovacio' });
  const real = comprovadorGemini({ apiKey, models: COMPROVACIO, registra });
  const vist = { consultes: [], veredictes: {} };
  const comprovador = async (cs) => {
    const v = await real(cs);
    vist.consultes.push(...cs);
    for (const [id, x] of v) vist.veredictes[id] = x;
    return v;
  };
  const p = processaGramatica(dic, cru, cas.tipus);
  // Quins buits de cada candidat van a la segona comprovació, i quins tenien homògrafs.
  const { on } = consultesDe(p.exercicis);
  const homografs = p.exercicis.map((e) => ('desplegables' in e.solucio ? e.solucio.desplegables.map((d) => (d.homografs?.length ?? 0) > 0) : []));
  const c = await comprovaGramatica(p, comprovador);
  const consultatsPerOrigen = {};
  on.forEach(({ exercici, buit }) => {
    const o = p.origens[exercici];
    (consultatsPerOrigen[o] ??= []).push({ buit, homografs: homografs[exercici][buit] });
  });
  return {
    exercicis: c.exercicis.map((e, k) => ({ ...e, origen: c.origens[k], consultats: consultatsPerOrigen[c.origens[k]] ?? [] })),
    lliurats: c.exercicis.length,
    rebutjats: c.rebutjats,
    tancats: c.tancats,
    correccions: c.correccions,
    desacords: c.desacords.map((d) => ({ ...d, origen: p.origens[d.exercici], homografs: homografs[d.exercici][d.buit] })),
    segona: vist,
  };
}

async function conjuntB(dic, apiKey) {
  await Promise.all(
    CASOS.map(async (cas) => {
      const f = fitxer('B', cas);
      if (fs.existsSync(f)) return;
      if (gastFacturat() >= LIMIT_TOTAL_USD) throw new Error('límit de gasto');
      // Generació amb la funció de l'aplicació; la segona comprovació es fa a banda (passaPorta), una
      // sola vegada i guardant-ne el detall. Ací el comprovador intern no deixa passar res (no compta).
      const r = await generaGramatica({
        apiKey,
        models: [MODEL],
        curs: cas.curs,
        tipus: cas.tipus,
        criteris: criterisTram(cas.tram),
        nombre: NOMBRE,
        buits: BUITS,
        rondes: 1,
        comprovador: async () => new Map(),
      });
      const crides = r.crides.map((c) => ({ ...c, us: 'generacio' }));
      const p = await passaPorta(dic, apiKey, r.crus[0], cas, crides);
      escriu(f, { conjunt: 'B', model: MODEL, cas: cas.nom, curs: cas.curs, tram: cas.tram, tipus: cas.tipus, data: new Date().toISOString(), prompt: r.prompts[0], cru: r.crus, ...p, crides, costUsd: arrodonix(crides.reduce((s, c) => s + c.costUsd, 0)), ms: r.ms });
      console.log(`B · ${cas.nom}: ${p.lliurats} lliurats, desacords ${p.desacords.length}, rebutjats ${p.rebutjats.map((y) => y.motiu).join(', ') || '—'}`);
    }),
  );
}

function lotAnonim() {
  const items = [];
  const clauCega = {};
  for (const conjunt of ['B']) {
    for (const cas of CASOS) {
      const f = fitxer(conjunt, cas);
      if (!fs.existsSync(f)) continue;
      for (const e of llig(f).exercicis) {
        const id = crypto.randomBytes(4).toString('hex');
        clauCega[id] = { conjunt, cas: cas.nom, origen: e.origen };
        let n = 0;
        const c = e.criteri ? criteris.find((k) => k.tram === cas.tram && k.codi === e.criteri) : null;
        items.push({
          id,
          curs: cas.curs,
          tram: cas.tram,
          tipus: cas.tipus,
          criteri: e.criteri,
          criteri_text: c?.text_va ?? null,
          text: e.enunciat.replace(/___/g, () => `[${++n}]`),
          buits: e.solucio.desplegables.map((d, i) => ({ buit: i + 1, correcta: d.correcta, distractors: d.distractors })),
          retroalimentacio: e.retroalimentacio,
        });
      }
    }
  }
  items.sort((a, b) => a.id.localeCompare(b.id));
  escriu(path.join(P2, 'cegues.json'), items);
  escriu(path.join(P2, 'clau.json'), clauCega);
  console.log(`lot anònim: ${items.length} exercicis · facturat en total en les proves: ${gastFacturat()} USD`);
}

function puntua() {
  const clauCega = llig(path.join(P2, 'clau.json'));
  const cegues = llig(path.join(P2, 'cegues.json'));
  const vs = new Map(llig(path.join(P2, 'veredictes', 'veredictes.json')).map((v) => [v.id, v]));
  const pct = (a, b) => (b ? `${((100 * a) / b).toFixed(1).replace('.', ',')} %` : '—');
  const linies = ['# Resultat de la passada 3 (gemini-3.8-flash, només pronoms febles, text «-us» corregit)', '', "Oracle: `ORACLE.md` i el seu annex del 3-12-2026 (23:46). Veredictes: `passada-3/veredictes/veredictes.json`, revisats en `passada-3/REVISIO.md`.", ''];
  linies.push('| Conjunt | Lliurats | Passen | Precisió | Rendiment | Buits bons | Pronoms (passen/lliurats) | Accentuació (passen/lliurats) | Apte |', '|---|---|---|---|---|---|---|---|---|');
  const resum = {};
  for (const conjunt of ['B']) {
    const ids = Object.keys(clauCega).filter((id) => clauCega[id].conjunt === conjunt);
    const passen = ids.filter((id) => vs.get(id)?.passa === true).length;
    const buits = ids.flatMap((id) => cegues.find((x) => x.id === id).buits).length;
    const mal = ids.reduce((s, id) => s + (vs.get(id)?.buits ?? []).filter((b) => b.correcte === false).length, 0);
    const perTipus = (t) => {
      const d = ids.filter((id) => cegues.find((x) => x.id === id).tipus === t);
      return `${d.filter((id) => vs.get(id)?.passa === true).length}/${d.length}`;
    };
    const apte = ids.length >= 12 && passen / ids.length >= 0.9;
    resum[conjunt] = { ids, passen };
    linies.push(`| B · noves | ${ids.length} | ${passen} | ${pct(passen, ids.length)} | ${pct(ids.length, DEMANATS)} | ${buits - mal}/${buits} | ${perTipus('pronoms_febles')} | ${perTipus('accentuacio')} | ${apte ? 'sí' : 'no'} |`);
  }
  linies.push('', `Facturat en total en les proves: ${gastFacturat()} $.`, '');
  fs.writeFileSync(path.join(P2, 'RESULTAT.md'), linies.join('\n'));
  console.log(linies.join('\n'));
}

if (process.argv.includes('--puntua')) puntua();
else {
  const apiKey = clau();
  const dic = await diccionari();
  console.log(`facturat fins ara: ${gastFacturat()} USD`);
  await conjuntB(dic, apiKey);
  lotAnonim();
}
