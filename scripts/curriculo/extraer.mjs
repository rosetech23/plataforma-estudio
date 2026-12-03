#!/usr/bin/env node
// Extrau els criteris d'avaluació oficials de «Valencià: Llengua i Literatura» dels PDF del DOGV.
//
// Ús:  node scripts/curriculo/extraer.mjs [--descarregar]
//
// - Llig data/curriculo/fuentes.json (URL, SHA-256 i pàgines de cada font).
// - Si falta un PDF i es passa --descarregar, el baixa del DOGV.
// - Verifica el SHA-256 de cada PDF abans de llegir-lo: si no coincidix, s'atura.
// - Extrau cada criteri de la versió oficial de la seua llengua (valencià i castellà per separat):
//   cap text es tradueix, ni amb IA ni a mà.
// - Escriu data/curriculo/valencia-llengua-literatura.json.
//
// Determinista: dues execucions sobre els mateixos PDF donen el mateix JSON.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { getDocumentProxy } from 'unpdf';

const ARREL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIR_FONTS = path.join(ARREL, 'data/curriculo/fuentes');
const FONTS = JSON.parse(fs.readFileSync(path.join(ARREL, 'data/curriculo/fuentes.json'), 'utf8'));
const EIXIDA = path.join(ARREL, 'data/curriculo/valencia-llengua-literatura.json');
const descarregar = process.argv.includes('--descarregar');

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

async function obrirPdf(font) {
  const fitxer = path.join(DIR_FONTS, font.fitxer);
  if (!fs.existsSync(fitxer)) {
    if (!descarregar) throw new Error(`Falta ${font.fitxer}. Torna a executar amb --descarregar.`);
    const r = await fetch(font.url);
    if (!r.ok) throw new Error(`No s'ha pogut baixar ${font.url}: ${r.status}`);
    fs.mkdirSync(DIR_FONTS, { recursive: true });
    fs.writeFileSync(fitxer, Buffer.from(await r.arrayBuffer()));
  }
  const buf = fs.readFileSync(fitxer);
  const hash = sha256(buf);
  if (hash !== font.sha256) throw new Error(`SHA-256 diferent en ${font.fitxer}: ${hash}`);
  return getDocumentProxy(new Uint8Array(buf));
}

// Desxifra el text de les pàgines del DOGV amb la font sense taula Unicode (Decret 108/2022).
// Cada glif ASCII està desplaçat 29 posicions (l'espai és U+0003, la «a» és «D»...). Els caràcters
// que eixirien del rang ASCII tenen codi propi, deduït de paraules conegudes del mateix decret
// (Valencià → «9DOHQFLj», competència → «FRPSHWqQFLD», col·lectiu → «FROāOHFWLX»...).
// L'U+0020 del text xifrat és un apòstrof recte entre lletres (comprendre'ls, d'Espanya) i un espai en la
// resta de casos; el «¶» és l'apòstrof tipogràfic (d’estil). Tots dos comprovats ampliant la imatge de la pàgina.
// Els accents descompostos (U+0493, U+0847) són l'agut i la dièresi combinants: es recomponen amb NFC.
// La correspondència es comprova contra la imatge de cada pàgina en data/curriculo/verificacio-manual.md.
const DESXIFRA_ESPECIALS = {
  '¶': '’', i: 'á', j: 'à', o: 'ç', p: 'é', q: 'è', t: 'í', w: 'ï', x: 'ñ', y: 'ó', z: 'ò', '~': 'ú',
  '\u0081': 'ü', '¬': 'À', 'ā': '·', '\u009e': 'º', 'ғ': '́', 'ࡇ': '̈',
};
function desxifra(s) {
  let out = '';
  for (const ch of s) {
    const c = ch.codePointAt(0);
    if (c === 0x20) out += '\u0000';
    else if (Object.hasOwn(DESXIFRA_ESPECIALS, ch)) out += DESXIFRA_ESPECIALS[ch];
    else if (c >= 0x03 && c + 29 <= 0x7e) out += String.fromCodePoint(c + 29);
    else out += `\u0001${c.toString(16)}\u0001`; // codi desconegut: es detecta i s'atura
  }
  return out
    .replace(/(?<=\p{L})\u0000(?=\p{L})/gu, "'")
    .replace(/\u0000/g, ' ')
    .normalize('NFC');
}
const RE_TEXT_VALID = /^[\p{L}\p{N} .,;:()'’«»"“”\-–—·/ºª%¿¡?!]+$/u;

// Línies d'una pàgina, cada una amb els seus fragments ordenats per x.
async function liniesPagina(pdf, n, { xifrat = false } = {}) {
  const page = await pdf.getPage(n);
  const tc = await page.getTextContent();
  const items = tc.items
    .filter((it) => typeof it.str === 'string' && it.str.length > 0)
    .map((it) => ({
      s: xifrat ? desxifra(it.str) : it.str,
      x: it.transform[4],
      y: it.transform[5],
      w: it.width,
    }))
    .filter((it) => it.s.trim().length > 0);
  // agrupa per y (tolerància 2 pt)
  items.sort((a, b) => b.y - a.y || a.x - b.x);
  const linies = [];
  for (const it of items) {
    const l = linies.find((li) => Math.abs(li.y - it.y) <= 2);
    if (l) l.items.push(it);
    else linies.push({ y: it.y, items: [it] });
  }
  for (const l of linies) l.items.sort((a, b) => a.x - b.x);
  linies.sort((a, b) => b.y - a.y);
  return linies;
}

// Uneix fragments en text, posant espai quan hi ha buit entre ells.
function unir(items) {
  let t = '';
  let fi = null;
  for (const it of items) {
    if (fi !== null && it.x - fi > 0.8 && !t.endsWith(' ') && !it.s.startsWith(' ')) t += ' ';
    t += it.s;
    fi = it.x + it.w;
  }
  return t.replace(/\s+/g, ' ').trim();
}

// «1.1.», «1.1», «4. 1.» i, en la versió castellana del 108/2022, «CA12.1».
const RE_CRITERI = /^(?:CA\s?)?(\d{1,2})\.\s?(\d{1,2})\.?\s+(\S.*)$/;
const RE_CAPCALERA_PAGINA = /^(Num\.|Núm\.)\s*\d+\s*\/|^\d{4,6}$|^CVE:|^\d+\s*\/\s*\d+$/;

function esFinal(text, bloc) {
  return bloc.finals.some((re) => new RegExp(re).test(text));
}
function esIgnorada(text, bloc) {
  return RE_CAPCALERA_PAGINA.test(text) || bloc.ignorar.some((re) => new RegExp(re).test(text));
}

// Converteix una seqüència de línies d'una columna en criteris {codi, text}.
function criterisDeLinies(linies) {
  const criteris = [];
  let actual = null;
  for (const text of linies) {
    const m = text.match(RE_CRITERI);
    if (m) {
      actual = { codi: `${Number(m[1])}.${Number(m[2])}`, text: m[3] };
      criteris.push(actual);
    } else if (actual) {
      actual.text += (actual.text.endsWith('-') ? '' : ' ') + text;
    }
  }
  for (const c of criteris) c.text = c.text.replace(/\s+/g, ' ').replace(/\s+([.,;:])/g, '$1').trim();
  return criteris;
}

// Vora esquerra de la columna dreta d'una taula (blocs amb «tallPerTaula»).
// En el Decret 108/2022 cada competència és una taula pròpia i l'amplària de les columnes canvia
// de taula a taula i de pàgina a pàgina (la dreta comença en x = 293, 296, 302, 308, 314...), i el
// buit entre columnes (≈ 7 pt) és menor que alguns buits entre paraules del text justificat. Per
// això no hi ha un tall fix: la vora és la x on comencen més fragments que obrin línia o que venen
// després d'un buit, dins de la finestra donada. Si dues vores empaten, s'atura: millor fallar que
// assignar una paraula a la columna equivocada sense avisar.
function voraDreta(linies, [min, max], context) {
  const xs = [];
  for (const l of linies) {
    l.items.forEach((it, k) => {
      if (it.x < min || it.x > max) return;
      const ant = l.items[k - 1];
      if (k > 0 && it.x - (ant.x + ant.w) <= 4) return;
      xs.push(it.x);
    });
  }
  if (xs.length === 0) return null; // cap text en la columna dreta
  const vots = xs.map((x) => ({ x, n: xs.filter((y) => Math.abs(y - x) <= 1).length }));
  const max_ = Math.max(...vots.map((v) => v.n));
  const guanyadors = vots.filter((v) => v.n === max_).map((v) => v.x);
  if (Math.max(...guanyadors) - Math.min(...guanyadors) > 1) {
    throw new Error(`Tall de columnes ambigu en ${context}: ${[...new Set(guanyadors.map((x) => x.toFixed(1)))].join(', ')}`);
  }
  return Math.min(...guanyadors);
}

async function extraureBloc(pdf, bloc) {
  const columnes = bloc.columnes ?? [{ id: 'unica', xMin: 0, xMax: 10000 }];
  if (bloc.tallPerTaula && columnes.map((c) => c.id).join() !== 'esquerra,dreta') {
    throw new Error(`${bloc.id}: «tallPerTaula» necessita exactament les columnes esquerra i dreta`);
  }
  const perColumna = Object.fromEntries(columnes.map((c) => [c.id, []]));
  const depura = process.env.DEPURA === bloc.id;

  // Reparteix les línies d'un tram de taula (línies seguides d'una pàgina) entre les columnes.
  function reparteix(linies, pagina) {
    if (linies.length === 0) return;
    let cols = columnes;
    if (bloc.tallPerTaula) {
      const vora = voraDreta(linies, bloc.tallPerTaula, `${bloc.id}, p. ${pagina}`);
      const tall = vora === null ? Infinity : vora - 3;
      if (depura) console.error(`[${bloc.id}] p. ${pagina}: ${linies.length} línies, columna dreta des de x = ${vora?.toFixed(1) ?? '—'}`);
      cols = [
        { id: 'esquerra', xMin: -Infinity, xMax: tall },
        { id: 'dreta', xMin: tall, xMax: Infinity },
      ];
    }
    for (const l of linies) {
      for (const col of cols) {
        const its = l.items.filter((it) => it.x >= col.xMin && it.x < col.xMax);
        if (its.length === 0) continue;
        const t = unir(its);
        if (t && !esIgnorada(t, bloc)) perColumna[col.id].push(t);
      }
    }
  }

  let dins = !bloc.inici;
  let acabat = false;
  for (let n = bloc.pagines[0]; n <= bloc.pagines[1] && !acabat; n++) {
    const linies = await liniesPagina(pdf, n, { xifrat: Boolean(bloc.xifrat) });
    let tram = []; // un tram s'acaba en canviar de pàgina i en cada línia ignorada (títol o capçalera de taula)
    for (const l of linies) {
      const sencera = unir(l.items);
      if (!dins) {
        if (new RegExp(bloc.inici).test(sencera)) dins = true;
        continue;
      }
      if (esFinal(sencera, bloc)) { acabat = true; break; }
      if (esIgnorada(sencera, bloc)) {
        reparteix(tram, n);
        tram = [];
        continue;
      }
      tram.push(l);
    }
    reparteix(tram, n);
  }
  if (!dins) throw new Error(`No s'ha trobat l'inici del bloc ${bloc.id}`);
  if (depura) {
    for (const [id, ls] of Object.entries(perColumna)) console.error(`--- ${bloc.id}/${id}\n` + ls.join('\n'));
  }
  return Object.fromEntries(Object.entries(perColumna).map(([id, ls]) => [id, criterisDeLinies(ls)]));
}

async function main() {
  const pdfs = {};
  for (const f of FONTS.fonts) pdfs[f.id] = await obrirPdf(f);

  // resultat[tram][idioma] = [{codi, text}]
  const resultat = {};
  for (const bloc of FONTS.blocs) {
    const perCol = await extraureBloc(pdfs[bloc.font], bloc);
    for (const [colId, criteris] of Object.entries(perCol)) {
      const tram = bloc.trams[colId];
      if (!tram) continue;
      resultat[tram] ??= {};
      if (resultat[tram][bloc.idioma]) throw new Error(`Tram ${tram}/${bloc.idioma} duplicat`);
      resultat[tram][bloc.idioma] = { criteris, font: bloc.font, pagines: bloc.pagines, referencia: bloc.referencia };
    }
  }

  const fontsPerId = Object.fromEntries(FONTS.fonts.map((f) => [f.id, f]));
  const criteris = [];
  const errors = [];
  for (const tramDef of FONTS.trams) {
    const r = resultat[tramDef.id];
    if (!r?.va || !r?.es) { errors.push(`Falta el tram ${tramDef.id} en alguna llengua`); continue; }
    const codisVa = r.va.criteris.map((c) => c.codi);
    const codisEs = r.es.criteris.map((c) => c.codi);
    if (codisVa.join('|') !== codisEs.join('|')) {
      errors.push(`Tram ${tramDef.id}: codis diferents\n  va: ${codisVa.join(' ')}\n  es: ${codisEs.join(' ')}`);
      continue;
    }
    const dupl = codisVa.filter((c, i) => codisVa.indexOf(c) !== i);
    if (dupl.length) errors.push(`Tram ${tramDef.id}: codis repetits ${dupl.join(' ')}`);
    for (const idioma of ['va', 'es']) {
      for (const c of r[idioma].criteris) {
        if (!RE_TEXT_VALID.test(c.text)) errors.push(`Tram ${tramDef.id}/${idioma} ${c.codi}: caràcters inesperats → ${JSON.stringify(c.text)}`);
      }
    }
    r.va.criteris.forEach((c, i) => {
      const fva = fontsPerId[r.va.font];
      const fes = fontsPerId[r.es.font];
      criteris.push({
        etapa: tramDef.etapa,
        materia: FONTS.materia,
        tram: tramDef.id,
        cursos: tramDef.cursos,
        competencia: `CE${c.codi.split('.')[0]}`,
        codi: c.codi,
        text_va: c.text,
        text_es: r.es.criteris[i].text,
        font_va: `${r.va.referencia} · ${fva.url} · sha256 ${fva.sha256}`,
        font_es: `${r.es.referencia} · ${fes.url} · sha256 ${fes.sha256}`,
      });
    });
  }
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exitCode = 1;
  }
  fs.writeFileSync(EIXIDA, JSON.stringify({ materia: FONTS.materia, generat_per: 'scripts/curriculo/extraer.mjs', criteris }, null, 2) + '\n');
  const perTram = {};
  for (const c of criteris) perTram[c.tram] = (perTram[c.tram] ?? 0) + 1;
  console.log(`Criteris escrits en ${path.relative(ARREL, EIXIDA)}:`, perTram);
}

main().catch((e) => { console.error(e); process.exit(1); });
