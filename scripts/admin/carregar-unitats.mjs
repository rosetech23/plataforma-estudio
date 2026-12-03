#!/usr/bin/env node
// Carrega les unitats didàctiques d'un departament (taula «unidades») des d'un JSON que viu FORA del
// repositori: les programacions són documents interns del departament i no es publiquen.
//   node scripts/admin/carregar-unitats.mjs --fitxer /ruta/privada/unitats.json \
//     --centre "IES Sivera Font" --departament "Valencià" [--codi 46xxxxxx] [--sec]
// El JSON: [{curso, numero, titulo, criterios: ["5.2", …]}]. Cada codi ha d'existir en els criteris
// oficials carregats per a eixe curs; si no, no es carrega res. Crea el centre i el departament si no
// existixen. Reemplaça les unitats dels cursos que porta el fitxer (els materials que en penjaven
// queden sense unitat). --sec només comprova i diu què faria.
import fs from 'node:fs';
import { admin, args } from './_comu.mjs';

const a = args();
if (typeof a.fitxer !== 'string' || typeof a.centre !== 'string' || typeof a.departament !== 'string') {
  console.error('Ús: --fitxer … --centre … --departament … [--codi …] [--sec]');
  process.exit(1);
}
const sec = a.sec === true;
const sb = admin();
const fet = async (p, que) => {
  const { data, error } = await p;
  if (error) throw new Error(`${que}: ${error.message}`);
  return data;
};

const CURSOS = ['1ESO', '2ESO', '3ESO', '4ESO', '1BAT', '2BAT'];
const unitats = JSON.parse(fs.readFileSync(a.fitxer, 'utf8'));
if (!Array.isArray(unitats) || !unitats.length) throw new Error('El fitxer no porta cap unitat');

const criteris = await fet(sb.from('criterios').select('codigo, cursos').eq('materia', 'valencia-llengua-literatura'), 'criteris');
const valid = (curs, codi) => criteris.some((c) => c.codigo === codi && c.cursos.includes(curs));
const errors = [];
const vistes = new Set();
for (const u of unitats) {
  const clau = `${u.curso}#${u.numero}`;
  if (!CURSOS.includes(u.curso)) errors.push(`curs desconegut: ${u.curso}`);
  if (!Number.isInteger(u.numero) || u.numero < 1) errors.push(`${clau}: número no vàlid`);
  if (typeof u.titulo !== 'string' || !u.titulo.trim()) errors.push(`${clau}: sense títol`);
  if (vistes.has(clau)) errors.push(`${clau}: repetida`);
  vistes.add(clau);
  for (const c of u.criterios ?? []) if (!valid(u.curso, c)) errors.push(`${clau}: el criteri ${c} no és del curs`);
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}

const cursos = [...new Set(unitats.map((u) => u.curso))].sort((x, y) => CURSOS.indexOf(x) - CURSOS.indexOf(y));
const resum = cursos.map((c) => `${c}: ${unitats.filter((u) => u.curso === c).length}`).join(' · ');
if (sec) {
  console.log(`Tot correcte. Carregaria ${unitats.length} unitats (${resum}).`);
  process.exit(0);
}

let centre = (await fet(sb.from('centros').select('id').eq('nombre', a.centre).maybeSingle(), 'centre'))?.id;
if (!centre) centre = (await fet(sb.from('centros').insert({ nombre: a.centre, codigo: typeof a.codi === 'string' ? a.codi : null }).select('id').single(), 'centre nou')).id;
let dep = (await fet(sb.from('departamentos').select('id').eq('centro_id', centre).eq('nombre', a.departament).maybeSingle(), 'departament'))?.id;
if (!dep) dep = (await fet(sb.from('departamentos').insert({ centro_id: centre, nombre: a.departament, materia: 'valencia-llengua-literatura', es_prueba: false }).select('id').single(), 'departament nou')).id;

await fet(sb.from('unidades').delete().eq('departamento_id', dep).in('curso', cursos), 'esborrar les unitats velles');
await fet(
  sb.from('unidades').insert(
    unitats.map((u) => ({ departamento_id: dep, curso: u.curso, numero: u.numero, titulo: u.titulo.trim(), criterios: [...new Set(u.criterios ?? [])] })),
  ),
  'unitats',
);
const n = (await fet(sb.from('unidades').select('id').eq('departamento_id', dep), 'recompte')).length;
console.log(`Carregades ${unitats.length} unitats (${resum}); el departament en té ${n}.`);
