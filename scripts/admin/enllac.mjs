#!/usr/bin/env node
// Enllaç d'accés d'un sol ús per a un usuari que ja existix. No l'obri: obrir-lo el gastaria.
//   node scripts/admin/enllac.mjs --email x@y [--dies 7] [--url-base https://…]
import { admin, args, creaEnllac } from './_comu.mjs';

const a = args();
const email = String(a.email ?? '').toLowerCase();
if (!email) {
  console.error('Ús: --email … [--dies 7] [--url-base …]');
  process.exit(1);
}
if (typeof a['url-base'] === 'string') process.env.APP_URL = a['url-base'];
let usuari = null;
for (let pagina = 1; !usuari; pagina++) {
  const { data, error } = await admin().auth.admin.listUsers({ page: pagina, perPage: 200 });
  if (error) throw new Error(error.message);
  usuari = data.users.find((u) => u.email?.toLowerCase() === email) ?? null;
  if (data.users.length < 200) break;
}
if (!usuari) {
  console.error(`No hi ha cap usuari amb el correu ${email}: dona'l d'alta amb alta-professor.mjs.`);
  process.exit(1);
}
const { url, caduca } = await creaEnllac(usuari.id, Number(a.dies ?? 7));
console.error(`caduca ${caduca.slice(0, 16).replace('T', ' ')} UTC`);
console.log(url);
