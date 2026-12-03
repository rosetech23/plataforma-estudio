#!/usr/bin/env node
// Dona d'alta un professor en un departament i n'imprimix l'enllaç d'accés d'un sol ús (no l'obri).
// Crea el centre i el departament si no existixen. Idempotent: si l'usuari ja existix, només
// n'assegura el perfil i la pertinença, i torna a fer un enllaç nou.
//   node scripts/admin/alta-professor.mjs --email x@y --centre "IES Sivera Font" [--codi 46xxxxxx] \
//     --departament "Valencià" [--materia valencia-llengua-literatura] [--rol profesor] [--idioma ca-ES-valencia] \
//     [--prova] [--dies 7]
// --prova marca el departament com de proves: el seu material és públic (es pot processar amb el pla
// gratuït). Mai per a un departament real.
import crypto from 'node:crypto';
import { admin, args, creaEnllac } from './_comu.mjs';

const a = args();
const email = String(a.email ?? '').toLowerCase();
if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !a.centre || !a.departament) {
  console.error('Ús: --email … --centre … --departament … [--codi …] [--materia …] [--rol …] [--idioma …] [--prova] [--dies 7]');
  process.exit(1);
}
const materia = a.materia ?? 'valencia-llengua-literatura';
const rol = a.rol ?? 'profesor';
const idioma = a.idioma ?? 'ca-ES-valencia';
const prova = a.prova === true;
const sb = admin();
const fet = async (p, que) => {
  const { data, error } = await p;
  if (error) throw new Error(`${que}: ${error.message}`);
  return data;
};

let centre = (await fet(sb.from('centros').select('id').eq('nombre', a.centre).maybeSingle(), 'centre'))?.id;
if (!centre) centre = (await fet(sb.from('centros').insert({ nombre: a.centre, codigo: typeof a.codi === 'string' ? a.codi : null }).select('id').single(), 'centre nou')).id;

let dep = await fet(sb.from('departamentos').select('id, es_prueba').eq('centro_id', centre).eq('nombre', a.departament).maybeSingle(), 'departament');
if (!dep) dep = await fet(sb.from('departamentos').insert({ centro_id: centre, nombre: a.departament, materia, es_prueba: prova }).select('id, es_prueba').single(), 'departament nou');
if (dep.es_prueba !== prova) throw new Error(`El departament ja existix amb es_prueba=${dep.es_prueba}: no es canvia des d'ací.`);

// Busca l'usuari per correu (llistat paginat de GoTrue).
let usuari = null;
for (let pagina = 1; !usuari; pagina++) {
  const { data, error } = await sb.auth.admin.listUsers({ page: pagina, perPage: 200 });
  if (error) throw new Error(`usuaris: ${error.message}`);
  usuari = data.users.find((u) => u.email?.toLowerCase() === email) ?? null;
  if (data.users.length < 200) break;
}
if (!usuari) {
  // Sense contrasenya utilitzable: s'entra només amb enllaços d'un sol ús.
  const { data, error } = await sb.auth.admin.createUser({ email, email_confirm: true, password: crypto.randomBytes(32).toString('base64url') });
  if (error) throw new Error(`usuari nou: ${error.message}`);
  usuari = data.user;
}
await fet(sb.from('perfiles').upsert({ id: usuari.id, centro_id: centre, rol, idioma }, { onConflict: 'id' }), 'perfil');
await fet(sb.from('miembros_departamento').upsert({ perfil_id: usuari.id, departamento_id: dep.id }, { onConflict: 'perfil_id,departamento_id' }), 'pertinença');

const { url, caduca } = await creaEnllac(usuari.id, Number(a.dies ?? 7));
console.log(`usuari: ${email} (${usuari.id}) · departament: ${a.departament}${prova ? ' [PROVES]' : ''}`);
console.log(`enllaç d'un sol ús (caduca ${caduca.slice(0, 16).replace('T', ' ')} UTC; NO l'obris: es gastaria):`);
console.log(url);
