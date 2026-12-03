#!/usr/bin/env node
// Prova a cegues dels exercicis de gramàtica (pronoms febles i accentuació). Oracle: ORACLE.md, escrit
// i commitejat abans de generar.
//   node eval/gramatica/run.mjs            genera les eixides que falten i el lot anònim
//   node eval/gramatica/run.mjs --puntua   puntua amb veredictes/veredictes.json i escriu RESULTAT.md
// Models: els de l'oracle (o EVAL_MODELS, separats per comes). Clau: GEMINI_API_KEY (entorn o .env.local).
//
// Es genera amb generaGramatica, la mateixa funció de src/ que usa l'aplicació (prompt, esquema,
// corrector de formes i comprovació amb el diccionari inclosos). El jutge només veu el que ix de la
// comprovació, sense l'explicació de cada buit.
//
// Gasto: la generació s'atura si una crida passa de LIMIT_CRIDA_USD o si el total facturat de totes
// les proves (valencià i gramàtica) passa de LIMIT_TOTAL_USD.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { GeneracioError, generaGramatica, processaGramatica } from '../../src/features/ejercicios/generar.ts';
import { diccionari } from '../../src/features/ejercicios/diccionari.ts';
import { costUsd } from '../../src/features/ejercicios/preus.ts';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const ARREL = path.resolve(DIR, '../..');
const NOMBRE = 3;
const BUITS = 6;
const LIMIT_CRIDA_USD = 0.2;
const LIMIT_TOTAL_USD = 1.6;
const MODELS = (process.env.EVAL_MODELS ? process.env.EVAL_MODELS.split(',') : ['gemini-3.8-flash', 'gemini-3.1-pro-preview'])
  .map((m) => m.trim())
  .filter(Boolean);
const CURSOS = [
  { curs: '1ESO', tram: 'ESO-1-2' },
  { curs: '4ESO', tram: 'ESO-3-4' },
  { curs: '1BAT', tram: 'BAT-1' },
];
const TIPUS = ['pronoms_febles', 'accentuacio'];
const CASOS = CURSOS.flatMap((c) => TIPUS.map((tipus) => ({ ...c, tipus, nom: `${c.curs}-${tipus}` })));
const DEMANATS = CASOS.length * NOMBRE; // per model

function clau() {
  if (process.env.GEMINI_API_KEY) return process.env.GEMINI_API_KEY;
  const env = path.join(ARREL, '.env.local');
  const m = fs.existsSync(env) && fs.readFileSync(env, 'utf8').match(/^GEMINI_API_KEY=(.+)$/m);
  if (!m) throw new Error('Falta GEMINI_API_KEY');
  return m[1].trim();
}
const llig = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const escriu = (f, x) => {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, `${JSON.stringify(x, null, 2)}\n`);
};
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const arrodonix = (x) => Math.round(x * 1_000_000) / 1_000_000;
const { criteris } = llig(path.join(ARREL, 'data/curriculo/valencia-llengua-literatura.json'));
const criterisTram = (tram) => criteris.filter((c) => c.tram === tram).map((c) => ({ codi: c.codi, text: c.text_va }));
const fitxerEixida = (model, cas) => path.join(DIR, 'eixides', model, `${cas.nom}.json`);
const totalUsd = (crides) => arrodonix(crides.filter((c) => c.facturada !== false).reduce((t, c) => t + (c.costUsd ?? 0), 0));

// Tot el que s'ha facturat en les proves: les dos rondes del valencià i esta.
function gastFacturat() {
  const fitxers = [];
  const recorre = (d) => {
    if (!fs.existsSync(d)) return;
    for (const f of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, f.name);
      if (f.isDirectory()) recorre(p);
      else if (f.name.endsWith('.json') && !['cegues.json', 'clau.json', 'veredictes.json'].includes(f.name)) fitxers.push(p);
    }
  };
  recorre(path.join(ARREL, 'eval'));
  return arrodonix(fitxers.map(llig).reduce((t, x) => t + totalUsd(Array.isArray(x.crides) ? x.crides : []), 0));
}

async function generaModel(model, apiKey) {
  for (const cas of CASOS) {
    const eixida = fitxerEixida(model, cas);
    const previ = fs.existsSync(eixida) ? llig(eixida) : null;
    if (Array.isArray(previ?.exercicis)) {
      console.log(`ja fet: ${model} · ${cas.nom}`);
      continue;
    }
    const crides = [...(previ?.crides ?? [])];
    let r = null;
    let darrer = null;
    for (let intent = 1; intent <= 3 && !r; intent++) {
      const gastat = gastFacturat();
      if (gastat >= LIMIT_TOTAL_USD) throw new Error(`Aturat: ja s'han facturat ${gastat} USD (límit ${LIMIT_TOTAL_USD}).`);
      try {
        r = await generaGramatica({
          apiKey,
          models: [model],
          curs: cas.curs,
          tipus: cas.tipus,
          criteris: criterisTram(cas.tram),
          nombre: NOMBRE,
          buits: BUITS,
        });
        crides.push(...r.crides);
      } catch (e) {
        darrer = e;
        if (e instanceof GeneracioError) crides.push(...e.crides);
        console.log(`  ${model} · ${cas.nom}: intent ${intent} fallat (${String(e?.message ?? e).slice(0, 120)})`);
      }
      const cara = crides.find((c) => c.costUsd > LIMIT_CRIDA_USD);
      if (cara) {
        escriu(eixida, { model, cas: cas.nom, error: 'aturat: crida massa cara', crides });
        throw new Error(`Aturat: una crida de ${model} ha costat ${cara.costUsd} USD (límit ${LIMIT_CRIDA_USD}).`);
      }
      if (!r) {
        escriu(eixida, { model, cas: cas.nom, error: String(darrer?.message ?? darrer), crides });
        await espera(15_000 * intent);
      }
    }
    if (!r) continue;
    escriu(eixida, {
      model,
      cas: cas.nom,
      curs: cas.curs,
      tram: cas.tram,
      tipus: cas.tipus,
      data: new Date().toISOString(),
      prompt: r.prompts[0],
      cru: r.crus,
      exercicis: r.exercicis,
      lliurats: r.exercicis.length,
      rebutjats: r.rebutjats,
      tancats: r.tancats,
      correccions: r.correccions,
      tokens: { entrada: r.tokensEntrada, eixida: r.tokensEixida, raonament: r.tokensRaonament },
      costUsd: totalUsd(crides),
      crides,
      ms: r.ms,
    });
    console.log(
      `${model} · ${cas.nom}: ${r.exercicis.length} lliurats de ${NOMBRE}, ${r.rebutjats.length} rebutjats (${r.rebutjats.map((x) => x.motiu).join(', ') || '—'}), ${r.tancats.reduce((s, t) => s + t.buits.length, 0)} buits tancats, ${r.ms} ms, ${totalUsd(crides)} USD`,
    );
  }
}

// El lot anònim: el jutge veu el text amb els buits numerats i les opcions, sense l'explicació.
function lotAnonim() {
  const items = [];
  const clauCega = {};
  for (const model of MODELS) {
    for (const cas of CASOS) {
      const f = fitxerEixida(model, cas);
      if (!fs.existsSync(f)) continue;
      const x = llig(f);
      for (const e of x.exercicis ?? []) {
        const id = crypto.randomBytes(4).toString('hex');
        clauCega[id] = model;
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
  // Barreja determinista per l'id aleatori: l'ordre no diu de quin model és.
  items.sort((a, b) => a.id.localeCompare(b.id));
  escriu(path.join(DIR, 'eixides', 'cegues.json'), items);
  escriu(path.join(DIR, 'eixides', 'clau.json'), clauCega);
  console.log(`lot anònim: ${items.length} exercicis en eval/gramatica/eixides/cegues.json · facturat en total: ${gastFacturat()} USD`);
}

function consum(model) {
  const eixides = CASOS.map((cas) => fitxerEixida(model, cas))
    .filter((f) => fs.existsSync(f))
    .map(llig);
  const crides = eixides.flatMap((x) => x.crides ?? []);
  const usd = crides.reduce((t, c) => t + costUsd(model, { entrada: c.entrada, eixida: c.eixida, raonament: c.raonament ?? 0, cache: c.cache ?? 0 }), 0);
  const fetes = eixides.filter((x) => Array.isArray(x.exercicis));
  const lliurats = fetes.reduce((s, x) => s + x.exercicis.length, 0);
  const rebutjats = fetes.flatMap((x) => x.rebutjats ?? []);
  return {
    crides: crides.length,
    usd: arrodonix(usd),
    perCrida: crides.length ? arrodonix(usd / crides.length) : 0,
    perLliurat: lliurats ? arrodonix(usd / lliurats) : 0,
    segons: fetes.length ? Math.round(fetes.reduce((s, x) => s + (x.ms ?? 0), 0) / fetes.length / 1000) : 0,
    lliurats,
    rebutjats,
    tancats: fetes.reduce((s, x) => s + (x.tancats ?? []).reduce((k, t) => k + t.buits.length, 0), 0),
  };
}

function puntua() {
  const clauCega = llig(path.join(DIR, 'eixides', 'clau.json'));
  const cegues = llig(path.join(DIR, 'eixides', 'cegues.json'));
  const veredictes = llig(path.join(DIR, 'veredictes', 'veredictes.json'));
  const perId = new Map(veredictes.map((v) => [v.id, v]));
  const files = MODELS.map((model) => {
    const ids = Object.keys(clauCega).filter((id) => clauCega[id] === model);
    const vs = ids.map((id) => perId.get(id));
    const passen = vs.filter((v) => v?.passa === true).length;
    const buits = ids.flatMap((id) => cegues.find((x) => x.id === id)?.buits ?? []).length;
    const buitsMal = vs.reduce((s, v) => s + (v?.buits ?? []).filter((b) => b.correcte === false).length, 0);
    const perTipus = Object.fromEntries(
      TIPUS.map((t) => {
        const del = ids.filter((id) => cegues.find((x) => x.id === id)?.tipus === t);
        return [t, { lliurats: del.length, passen: del.filter((id) => perId.get(id)?.passa === true).length }];
      }),
    );
    const condicions = [1, 2, 3, 4, 5].map((c) => vs.filter((v) => v && !v.passa && v.condicio === c).length);
    const c = consum(model);
    const precisio = ids.length ? passen / ids.length : 0;
    return {
      model,
      lliurats: ids.length,
      passen,
      precisio,
      rendiment: ids.length / DEMANATS,
      buits,
      buitsBons: buits - buitsMal,
      perTipus,
      condicions,
      senseVeredicte: vs.filter((v) => !v).length,
      apte: precisio >= 0.9 && ids.length >= 12,
      ...c,
    };
  });
  const aptes = files.filter((f) => f.apte).sort((a, b) => b.precisio - a.precisio || a.perCrida - b.perCrida);
  const pct = (x) => `${(x * 100).toFixed(1).replace('.', ',')} %`;
  const usd = (x) => `${x.toFixed(4).replace('.', ',')} $`;
  const linies = [
    '# Resultat de la prova a cegues de gramàtica (pronoms febles i accentuació)',
    '',
    `Oracle: \`ORACLE.md\`. Veredictes: \`veredictes/veredictes.json\`, revisats en \`REVISIO.md\`. ${DEMANATS} exercicis demanats per model (${CASOS.length} crides de ${NOMBRE}, de ${BUITS} buits).`,
    '',
    '| Model | Lliurats | Passen | Precisió | Rendiment | Buits bons | Falla 1 (llengua) | 2 (única) | 3 (forma) | 4 (resoluble) | 5 (curs) | Apte |',
    '|---|---|---|---|---|---|---|---|---|---|---|---|',
    ...files.map(
      (f) =>
        `| ${f.model} | ${f.lliurats} | ${f.passen} | ${pct(f.precisio)} | ${pct(f.rendiment)} | ${f.buitsBons}/${f.buits} (${pct(f.buits ? f.buitsBons / f.buits : 0)}) | ${f.condicions.join(' | ')} | ${f.apte ? 'sí' : 'no'} |`,
    ),
    '',
    '## Per tipus',
    '',
    '| Model | Pronoms febles (passen/lliurats) | Accentuació (passen/lliurats) |',
    '|---|---|---|',
    ...files.map((f) => `| ${f.model} | ${f.perTipus.pronoms_febles.passen}/${f.perTipus.pronoms_febles.lliurats} | ${f.perTipus.accentuacio.passen}/${f.perTipus.accentuacio.lliurats} |`),
    '',
    '## El que la comprovació no ha deixat eixir',
    '',
    '| Model | Exercicis rebutjats | Motius | Buits tancats |',
    '|---|---|---|---|',
    ...files.map((f) => {
      const motius = Object.entries(f.rebutjats.reduce((m, r) => ({ ...m, [r.motiu]: (m[r.motiu] ?? 0) + 1 }), {}))
        .map(([k, v]) => `${k} ×${v}`)
        .join(', ');
      return `| ${f.model} | ${f.rebutjats.length} | ${motius || '—'} | ${f.tancats} |`;
    }),
    '',
    '## Cost',
    '',
    '| Model | Crides | Cost total | Per crida | Per exercici lliurat | Temps mitjà |',
    '|---|---|---|---|---|---|',
    ...files.map((f) => `| ${f.model} | ${f.crides} | ${usd(f.usd)} | ${usd(f.perCrida)} | ${usd(f.perLliurat)} | ${f.segons} s |`),
    '',
    '## Veredicte',
    '',
    aptes.length
      ? `Guanya **${aptes[0].model}**: precisió ${pct(aptes[0].precisio)} amb ${aptes[0].lliurats} lliurats${aptes.length > 1 && aptes[1].precisio === aptes[0].precisio ? ' (empat de precisió: guanya el més barat per crida)' : ''}.`
      : 'Cap model no és apte (precisió ≥ 90 % i almenys 12 lliurats). Els exercicis de gramàtica ixen igual, amb la revisió de la professora obligatòria, i la pantalla ho diu.',
    '',
    `Facturat en total en les proves (valencià i gramàtica): ${usd(gastFacturat())}.`,
    '',
  ];
  fs.writeFileSync(path.join(DIR, 'RESULTAT.md'), linies.join('\n'));
  console.log(linies.join('\n'));
}

// Torna a passar la comprovació (la mateixa funció que l'aplicació) sobre l'eixida crua guardada, sense
// cap crida: per quan canvia el codi de la comprovació. Deixa constància de la passada anterior.
async function reverifica() {
  const dic = await diccionari();
  for (const model of MODELS) {
    for (const cas of CASOS) {
      const f = fitxerEixida(model, cas);
      if (!fs.existsSync(f)) continue;
      const x = llig(f);
      if (!Array.isArray(x.cru) || !x.cru[0]) continue;
      const r = processaGramatica(dic, x.cru[0], cas.tipus);
      const abans = { lliurats: x.lliurats, rebutjats: x.rebutjats, tancats: x.tancats };
      escriu(f, {
        ...x,
        exercicis: r.exercicis,
        lliurats: r.exercicis.length,
        rebutjats: r.rebutjats,
        tancats: r.tancats,
        correccions: r.correccions,
        passadesAnteriors: [...(x.passadesAnteriors ?? []), { data: new Date().toISOString(), ...abans }],
      });
      console.log(
        `${model} · ${cas.nom}: ${abans.lliurats} → ${r.exercicis.length} lliurats de ${NOMBRE}, rebutjats: ${r.rebutjats.map((y) => `${y.motiu}${y.forma ? ` «${y.forma}»` : ''}`).join(', ') || '—'}, ${r.tancats.reduce((s, t) => s + t.buits.length, 0)} buits tancats`,
      );
    }
  }
  lotAnonim();
}

if (process.argv.includes('--puntua')) puntua();
else if (process.argv.includes('--reverifica')) await reverifica();
else {
  const apiKey = clau();
  console.log(`gramàtica · facturat fins ara en les proves: ${gastFacturat()} USD`);
  await Promise.all(MODELS.map((m) => generaModel(m, apiKey)));
  lotAnonim();
}
