#!/usr/bin/env node
// Aplica les migracions de supabase/migrations que encara no s'han aplicat.
// Ús: node scripts/admin/aplicar-migracions.mjs
import fs from 'node:fs';
import path from 'node:path';
import { ARREL, sql } from './_comu.mjs';

await sql(`create table if not exists public._migracions (
  nom text primary key, aplicada timestamptz not null default now());
  alter table public._migracions enable row level security;
  revoke all on public._migracions from anon, authenticated;`);
const fetes = new Set((await sql('select nom from public._migracions')).map((r) => r.nom));
const dir = path.join(ARREL, 'supabase/migrations');
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()) {
  if (fetes.has(f)) { console.log(`ja aplicada: ${f}`); continue; }
  const cos = fs.readFileSync(path.join(dir, f), 'utf8');
  await sql(`begin;\n${cos}\ninsert into public._migracions (nom) values ('${f.replace(/'/g, "''")}');\ncommit;`);
  console.log(`aplicada: ${f}`);
}
// PostgREST guarda l'esquema en memòria: sense això, les taules noves no existixen per a l'API.
await sql("notify pgrst, 'reload schema'");
console.log('esquema de PostgREST recarregat');
