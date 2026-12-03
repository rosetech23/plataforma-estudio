#!/usr/bin/env node
// Gasto estimat de la IA des d'una data: generacions de l'aplicació (taula generaciones) i crides
// de la prova a cegues (eval/valencia/eixides). En USD amb els preus de src/features/ejercicios/preus.ts.
// En euros es compta 1 $ = 1 € (el dòlar val menys que l'euro): l'estimació queda per dalt i l'avís
// no arriba tard. Els «ping» del pla de pagament (16 tokens com a màxim) no hi són: costen menys d'un cèntim.
//   node scripts/admin/consum.mjs [--des 2026-12-03T18:46:00Z] [--avisa 8]
import fs from 'node:fs';
import path from 'node:path';
import { costUsd } from '../../src/features/ejercicios/preus.ts';
import { ARREL, args, sql } from './_comu.mjs';

const a = args();
const avui = new Date();
avui.setHours(0, 0, 0, 0);
const des = new Date(typeof a.des === 'string' ? a.des : avui.toISOString());
if (Number.isNaN(des.getTime())) throw new Error('--des ha de ser una data ISO');
const llindar = typeof a.avisa === 'string' ? Number(a.avisa) : 8;

const files = await sql(`select modelo, estado, tokens_entrada, tokens_salida, tokens_razonamiento, coste_usd, creado
  from public.generaciones where creado >= '${des.toISOString()}' order by creado`);
let app = 0;
for (const f of files) {
  app += f.coste_usd !== null
    ? Number(f.coste_usd)
    : costUsd(f.modelo, { entrada: f.tokens_entrada ?? 0, eixida: f.tokens_salida ?? 0, raonament: f.tokens_razonamiento ?? 0, cache: 0 });
}

let evalUsd = 0;
let evalCrides = 0;
const dirEval = path.join(ARREL, 'eval/valencia/eixides');
for (const model of fs.existsSync(dirEval) ? fs.readdirSync(dirEval) : []) {
  const d = path.join(dirEval, model);
  if (!fs.statSync(d).isDirectory()) continue;
  for (const f of fs.readdirSync(d).filter((x) => x.endsWith('.json'))) {
    for (const c of JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')).crides ?? []) {
      if (c.facturada === false || new Date(c.inici) < des) continue;
      evalUsd += c.costUsd ?? 0;
      evalCrides++;
    }
  }
}

const total = app + evalUsd;
const r = (x) => x.toFixed(4);
console.log(`des de ${des.toISOString()}`);
console.log(`aplicació: ${files.length} generacions · ${r(app)} USD`);
console.log(`prova a cegues: ${evalCrides} crides facturades · ${r(evalUsd)} USD`);
console.log(`TOTAL: ${r(total)} USD ≈ ${r(total)} € com a màxim (1 $ = 1 €)`);
if (total > llindar) {
  console.log(`AVÍS: el gasto estimat passa de ${llindar} €`);
  process.exitCode = 2;
}
