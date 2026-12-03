#!/usr/bin/env node
// Prova a cegues del valencià (vegeu ORACLE.md).
//   node eval/valencia/run.mjs            genera les eixides que falten i el lot anònim
//   node eval/valencia/run.mjs --puntua   puntua amb veredictes/veredictes.json i escriu RESULTAT.md
// Models: EVAL_MODELS (separats per comes). Clau: GEMINI_API_KEY (entorn o .env.local).
//
// Gasto: cada eixida guarda en «crides» el consum que torna l'AI SDK per crida (tokens d'entrada,
// d'eixida, de raonament i en memòria cau) i el seu cost en USD amb els preus de
// src/features/ejercicios/preus.ts. El saldo és un prepagament: la generació s'atura si una crida
// passa de LIMIT_CRIDA_USD o si el total del lot passa de LIMIT_TOTAL_USD.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { generaExercicis, GeneracioError } from '../../src/features/ejercicios/generar.ts';
import { costUsd, FONT_PREUS, PREUS } from '../../src/features/ejercicios/preus.ts';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const ARREL = path.resolve(DIR, '../..');
const NOMBRE = 10;
const LIMIT_CRIDA_USD = 0.2;
const LIMIT_TOTAL_USD = 1.6; // ≈1,5 € (a7: el lot sencer per sota de ~2 €)
const MODELS = (process.env.EVAL_MODELS ?? 'gemini-3.6-flash,gemini-3.8-flash,gemini-3.5-flash-lite')
  .split(',')
  .map((m) => m.trim())
  .filter(Boolean);
const TEMES = [
  { fitxer: '1-eso12-rondalla.txt', curs: '2ESO', tram: 'ESO-1-2' },
  { fitxer: '2-eso34-ausias-march.txt', curs: '3ESO', tram: 'ESO-3-4' },
  { fitxer: '3-bat-diglossia.txt', curs: '2BAT', tram: 'BAT-2' },
];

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
const fitxerEixida = (model, tema) => path.join(DIR, 'eixides', model, tema.fitxer.replace(/\.txt$/, '.json'));

// Totes les crides ja fetes (també les de les eixides amb error), per a portar el compte del lot.
function cridesFetes() {
  const totes = [];
  for (const model of MODELS) {
    for (const tema of TEMES) {
      const f = fitxerEixida(model, tema);
      if (fs.existsSync(f)) totes.push(...(llig(f).crides ?? []));
    }
  }
  return totes;
}
const totalUsd = (crides) => arrodonix(crides.reduce((t, c) => t + (c.costUsd ?? 0), 0));

async function genera() {
  const apiKey = clau();
  let gastat = totalUsd(cridesFetes());
  console.log(`gasto del lot fins ara: ${gastat} USD`);
  for (const model of MODELS) {
    for (const tema of TEMES) {
      const eixida = fitxerEixida(model, tema);
      const previ = fs.existsSync(eixida) ? llig(eixida) : null;
      // Una eixida amb exercicis ja està feta; una que només guarda l'error es torna a intentar.
      if (Array.isArray(previ?.exercicis)) {
        console.log(`ja fet: ${model} · ${tema.fitxer}`);
        continue;
      }
      const material = fs.readFileSync(path.join(DIR, 'temes', tema.fitxer), 'utf8');
      const crides = [...(previ?.crides ?? [])];
      const restaLot = arrodonix(totalUsd(cridesFetes()) - totalUsd(crides)); // tot menys este tema
      let r = null;
      let darrer = null;
      for (let intent = 1; intent <= 4 && !r; intent++) {
        if (gastat >= LIMIT_TOTAL_USD) {
          escriu(eixida, { model, tema: tema.fitxer, error: 'aturat: límit de gasto del lot', crides });
          throw new Error(`Aturat: el lot ja ha gastat ${gastat} USD (límit ${LIMIT_TOTAL_USD}).`);
        }
        try {
          r = await generaExercicis({
            apiKey,
            models: [model],
            curs: tema.curs,
            criteris: criterisTram(tema.tram),
            material,
            nombre: NOMBRE,
          });
          crides.push(...r.crides);
        } catch (e) {
          darrer = e;
          if (e instanceof GeneracioError) crides.push(...e.crides);
          console.log(`  ${model} · ${tema.fitxer}: intent ${intent} fallat (${String(e?.message ?? e).slice(0, 120)})`);
        }
        gastat = arrodonix(restaLot + totalUsd(crides));
        const cara = crides.find((c) => c.costUsd > LIMIT_CRIDA_USD);
        if (cara) {
          escriu(eixida, { model, tema: tema.fitxer, error: 'aturat: crida massa cara', crides });
          throw new Error(`Aturat: una crida de ${model} ha costat ${cara.costUsd} USD (límit ${LIMIT_CRIDA_USD}).`);
        }
        if (!r) await espera(20_000 * intent);
      }
      if (!r) {
        escriu(eixida, { model, tema: tema.fitxer, error: String(darrer?.message ?? darrer), crides });
        continue;
      }
      escriu(eixida, {
        model,
        tema: tema.fitxer,
        curs: tema.curs,
        tram: tema.tram,
        data: new Date().toISOString(),
        prompt: r.prompts[0],
        cru: r.crus,
        exercicis: r.exercicis.slice(0, NOMBRE),
        valids: r.exercicis.length,
        descartats: r.descartats,
        tokens: { entrada: r.tokensEntrada, eixida: r.tokensEixida, raonament: r.tokensRaonament },
        costUsd: totalUsd(crides),
        crides,
        ms: r.ms,
      });
      console.log(`${model} · ${tema.fitxer}: ${r.exercicis.length} vàlids, ${r.descartats} descartats, ${r.ms} ms, ${totalUsd(crides)} USD · lot: ${gastat} USD`);
    }
  }
  // Lot anònim: tots els exercicis barrejats, amb un identificador aleatori i sense el model.
  const items = [];
  const clauCega = {};
  for (const model of MODELS) {
    for (const tema of TEMES) {
      const f = fitxerEixida(model, tema);
      if (!fs.existsSync(f)) continue;
      const x = llig(f);
      for (const e of x.exercicis ?? []) {
        const id = crypto.randomBytes(4).toString('hex');
        clauCega[id] = model;
        const c = e.criteri ? criteris.find((k) => k.tram === tema.tram && k.codi === e.criteri) : null;
        items.push({ id, tema: tema.fitxer, curs: tema.curs, tram: tema.tram, criteri_text: c?.text_va ?? null, exercici: e });
      }
    }
  }
  for (let i = items.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [items[i], items[j]] = [items[j], items[i]];
  }
  escriu(path.join(DIR, 'eixides', 'cegues.json'), items);
  escriu(path.join(DIR, 'eixides', 'clau.json'), clauCega);
  console.log(`lot anònim: ${items.length} exercicis en eixides/cegues.json · gasto total del lot: ${gastat} USD`);
}

// Consum per model. Les crides sense el dada de raonament (fetes abans de registrar-lo) s'hi compten
// amb RAONAMENT_PROVISIONAL tokens, una cota alta (el màxim observat en una crida és 3.581), i es
// marquen com a estimades: és la mateixa xifra amb què es va calcular el costUsd d'eixes crides, de
// manera que el total d'ací i el de scripts/admin/consum.mjs coincidixen.
const RAONAMENT_PROVISIONAL = 8000;
function consumPerModel(model) {
  const crides = TEMES.flatMap((tema) => {
    const f = fitxerEixida(model, tema);
    return fs.existsSync(f) ? (llig(f).crides ?? []) : [];
  });
  let usd = 0;
  let facturat = 0;
  let estimades = 0;
  const t = { entrada: 0, eixida: 0, raonament: 0 };
  for (const c of crides) {
    const raonament = typeof c.raonament === 'number' && !c.estimat ? c.raonament : RAONAMENT_PROVISIONAL;
    if (!(typeof c.raonament === 'number' && !c.estimat)) estimades++;
    const cost = costUsd(model, { entrada: c.entrada, eixida: c.eixida, raonament, cache: c.cache ?? 0 });
    t.entrada += c.entrada;
    t.eixida += c.eixida;
    t.raonament += raonament;
    usd += cost;
    if (c.facturada !== false) facturat += cost;
  }
  return { crides: crides.length, ...t, usd: arrodonix(usd), facturat: arrodonix(facturat), estimades };
}

function puntua() {
  const clauCega = llig(path.join(DIR, 'eixides', 'clau.json'));
  const veredictes = llig(path.join(DIR, 'veredictes', 'veredictes.json'));
  const perId = new Map(veredictes.map((v) => [v.id, v]));
  const total = NOMBRE * TEMES.length;
  const files = MODELS.map((model) => {
    const ids = Object.keys(clauCega).filter((id) => clauCega[id] === model);
    const passen = ids.filter((id) => perId.get(id)?.passa === true).length;
    const perCondicio = [1, 2, 3, 4].map((c) => ids.filter((id) => perId.get(id)?.passa === false && perId.get(id)?.condicio === c).length);
    const sensVeredicte = ids.filter((id) => !perId.has(id)).length;
    return { model, generats: ids.length, passen, total, pct: Math.round((1000 * passen) / total) / 10, perCondicio, sensVeredicte, consum: consumPerModel(model) };
  });
  files.sort((a, b) => b.passen - a.passen);
  const guanyador = files[0] && files[0].passen / total >= 0.9 ? files[0].model : null;
  const usd = (x) => x.toFixed(4).replace('.', ',');
  const totalLot = arrodonix(files.reduce((t, f) => t + f.consum.usd, 0));
  const totalFacturat = arrodonix(files.reduce((t, f) => t + f.consum.facturat, 0));
  const md = [
    '# Resultat de la prova a cegues del valencià',
    '',
    `Puntuat el ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC amb \`node eval/valencia/run.mjs --puntua\`.`,
    'Un exercici que no s\'ha generat (o que la IA ha tornat mal format) compta com a no aprovat.',
    '',
    '| Model | Generats | Passen | % (sobre 30) | Falla 1 (llengua) | Falla 2 (criteri) | Falla 3 (solució) | Falla 4 (enunciat) | Sense veredicte |',
    '|---|---|---|---|---|---|---|---|---|',
    ...files.map((f) => `| ${f.model} | ${f.generats} | ${f.passen} | ${f.pct} % | ${f.perCondicio.join(' | ')} | ${f.sensVeredicte} |`),
    '',
    guanyador ? `**Guanyador: ${guanyador}** (arriba al 90 %).` : '**Cap model arriba al 90 %**: no hi ha guanyador.',
    '',
    '## Gasto',
    '',
    `Preus (USD per milió de tokens, pla de pagament; l'eixida inclou el raonament): ${FONT_PREUS}.`,
    ...MODELS.map((m) => `- ${m}: entrada ${PREUS[m]?.entrada ?? '?'} $, eixida ${PREUS[m]?.eixida ?? '?'} $, memòria cau ${PREUS[m]?.cache ?? '?'} $.`),
    '',
    '| Model | Crides | Tokens d\'entrada | Tokens d\'eixida | Tokens de raonament | Cost a preu de pagament (USD) | Facturat (USD) | Crides amb raonament estimat |',
    '|---|---|---|---|---|---|---|---|',
    ...files.map((f) => `| ${f.model} | ${f.consum.crides} | ${f.consum.entrada} | ${f.consum.eixida} | ${f.consum.raonament} | ${usd(f.consum.usd)} | ${usd(f.consum.facturat)} | ${f.consum.estimades} |`),
    `| **Total** | | | | | **${usd(totalLot)}** | **${usd(totalFacturat)}** | |`,
    '',
    '«Facturat» exclou les crides fetes amb el pla gratuït, abans que s\'activara la facturació (camp `facturada: false` de cada crida).',
    `Una crida sense el dada de raonament es va fer abans de registrar-lo: s'hi compten ${RAONAMENT_PROVISIONAL} tokens de raonament, una cota alta (camp \`estimat: true\`).`,
    'Les crides que Google rebutja (429, 503) no es facturen i no hi apareixen; les que tornen un objecte mal format sí que es compten.',
    '',
  ].join('\n');
  fs.writeFileSync(path.join(DIR, 'RESULTAT.md'), md);
  console.log(md);
}

if (process.argv.includes('--puntua')) puntua();
else await genera();
