// Utilitats comunes dels scripts d'administració. Llegixen les claus de l'entorn o de .env.local
// (que no es commiteja). Cap script imprimix una clau.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

export const ARREL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

function carregaEnv() {
  const fitxer = path.join(ARREL, '.env.local');
  if (!fs.existsSync(fitxer)) return;
  for (const linia of fs.readFileSync(fitxer, 'utf8').split('\n')) {
    const m = linia.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2];
  }
}
carregaEnv();

export function env(nom) {
  const v = process.env[nom];
  if (!v) throw new Error(`Falta la variable ${nom} (entorn o .env.local)`);
  return v;
}

export function admin() {
  return createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// SQL directe per la ruta /pg/query de Kong (protegida amb la clau service_role).
export async function sql(query) {
  const r = await fetch(`${env('SUPABASE_URL')}/pg/query`, {
    method: 'POST',
    headers: {
      apikey: env('SUPABASE_SERVICE_ROLE_KEY'),
      Authorization: `Bearer ${env('SUPABASE_SERVICE_ROLE_KEY')}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query }),
  });
  const cos = await r.text();
  if (!r.ok) throw new Error(`SQL ${r.status}: ${cos.slice(0, 500)}`);
  return JSON.parse(cos);
}

export function args() {
  const out = {};
  const a = process.argv.slice(2);
  for (let i = 0; i < a.length; i++) {
    if (!a[i].startsWith('--')) continue;
    const k = a[i].slice(2);
    out[k] = a[i + 1] && !a[i + 1].startsWith('--') ? a[++i] : true;
  }
  return out;
}

// Enllaç d'accés d'un sol ús: es guarda només el hash; el testimoni en clar només ix per pantalla.
export async function creaEnllac(userId, dies = 7) {
  const testimoni = crypto.randomBytes(32).toString('base64url');
  const hash = crypto.createHash('sha256').update(testimoni).digest('hex');
  const caduca = new Date(Date.now() + dies * 86400_000).toISOString();
  const { error } = await admin().from('enlaces_acceso').insert({ user_id: userId, token_hash: hash, caduca });
  if (error) throw new Error(`No s'ha pogut crear l'enllaç: ${error.message}`);
  return { url: `${env('APP_URL')}/acces?t=${testimoni}`, caduca };
}
