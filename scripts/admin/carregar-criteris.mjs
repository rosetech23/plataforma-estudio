#!/usr/bin/env node
// Carrega (o actualitza) els criteris oficials de data/curriculo/valencia-llengua-literatura.json.
// Ús: node scripts/admin/carregar-criteris.mjs
import fs from 'node:fs';
import path from 'node:path';
import { ARREL, admin } from './_comu.mjs';

const { criteris } = JSON.parse(fs.readFileSync(path.join(ARREL, 'data/curriculo/valencia-llengua-literatura.json'), 'utf8'));
const files = criteris.map((c) => ({
  etapa: c.etapa,
  materia: c.materia,
  tramo: c.tram,
  cursos: c.cursos,
  competencia: c.competencia,
  codigo: c.codi,
  texto_va: c.text_va,
  texto_es: c.text_es,
  fuente_va: c.font_va,
  fuente_es: c.font_es,
}));
const { error } = await admin().from('criterios').upsert(files, { onConflict: 'materia,tramo,codigo' });
if (error) throw new Error(error.message);
const { count } = await admin().from('criterios').select('*', { count: 'exact', head: true });
console.log(`criteris al JSON: ${files.length} · criteris a la base de dades: ${count}`);
