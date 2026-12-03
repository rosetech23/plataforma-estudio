#!/usr/bin/env node
// Esborra els temes i els exercicis d'un departament DE PROVES (es_prueba = true), perquè la prova de
// punta a punta comence sempre del mateix estat. Es nega a tocar un departament real.
// Les generacions NO s'esborren: són el registre del que ha costat la IA (scripts/admin/consum.mjs).
// En esborrar el tema, la generació es queda amb material_id = null.
//   node scripts/admin/neteja-proves.mjs --departament "Proves E2E"
import { admin, args } from './_comu.mjs';

const a = args();
if (typeof a.departament !== 'string') {
  console.error('Ús: --departament "<nom>"');
  process.exit(1);
}
const sb = admin();
const { data: deps, error } = await sb.from('departamentos').select('id, nombre, es_prueba').eq('nombre', a.departament);
if (error) throw new Error(error.message);
if (!deps?.length) {
  console.error(`No existix el departament «${a.departament}».`);
  process.exit(1);
}
for (const d of deps) {
  if (d.es_prueba !== true) {
    console.error(`«${d.nombre}» NO és un departament de proves: no s'hi esborra res.`);
    process.exit(1);
  }
  for (const taula of ['ejercicios', 'materiales']) {
    const { error: e, count } = await sb.from(taula).delete({ count: 'exact' }).eq('departamento_id', d.id);
    if (e) throw new Error(`${taula}: ${e.message}`);
    console.log(`${d.nombre} · ${taula}: ${count ?? 0} files esborrades`);
  }
}
