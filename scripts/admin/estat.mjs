#!/usr/bin/env node
// Estat de la base de dades, només lectura: salut de l'autenticació, RLS i permisos de cada taula,
// criteris carregats i migracions aplicades. Ús: node scripts/admin/estat.mjs
import { env, sql } from './_comu.mjs';

const salut = await fetch(`${env('SUPABASE_URL')}/auth/v1/health`, { headers: { apikey: env('SUPABASE_ANON_KEY') } });
console.log(`auth/v1/health: ${salut.status}`);
const taules = await sql(`select c.relname as taula, c.relrowsecurity as rls,
  has_table_privilege('anon', c.oid, 'select') as anon_select,
  has_table_privilege('authenticated', c.oid, 'select') as authenticated_select,
  (select count(*) from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname)::int as politiques
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r' order by 1`);
console.table(taules);
console.log('criteris per tram:', JSON.stringify(await sql('select tramo, count(*)::int as n from public.criterios group by 1 order by 1')));
console.log('migracions:', JSON.stringify(await sql('select nom, aplicada from public._migracions order by 1')));
const sensRls = taules.filter((t) => !t.rls).map((t) => t.taula);
if (sensRls.length) {
  console.error(`TAULES SENSE RLS: ${sensRls.join(', ')}`);
  process.exitCode = 1;
}
