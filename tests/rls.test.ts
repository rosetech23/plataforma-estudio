// Prova de RLS entre departaments contra la base de dades real (Supabase autoallotjat).
// Crea un centre, dos departaments (A i B) i dos professors amb contrasenya; entra com a cada un
// amb la clau anon, com faria el navegador, i comprova que A no veu ni toca res de B. Ho esborra
// tot en acabar. Es salta si no hi ha claus (SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY).
//   npm run test:rls
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

function carregaEnv() {
  const f = path.resolve(import.meta.dirname, '../.env.local');
  if (!fs.existsSync(f)) return;
  for (const linia of fs.readFileSync(f, 'utf8').split('\n')) {
    const m = linia.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
    if (m && process.env[m[1]!] === undefined) process.env[m[1]!] = m[2]!.trim().replace(/^["']|["']$/g, '');
  }
}
carregaEnv();

const URL_ = process.env.SUPABASE_URL ?? '';
const ANON = process.env.SUPABASE_ANON_KEY ?? '';
const SERVEI = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';
const SENSE_SESSIO = { auth: { persistSession: false, autoRefreshToken: false } };
const DENEGAT = '42501'; // insufficient_privilege

// Executa una inserció de preparació (amb `.select('id').single()`) i en torna l'id.
async function un(p: PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<{ id: string }> {
  const { data, error } = await p;
  if (error || !data) throw new Error(`preparació: ${error?.message ?? 'sense dades'}`);
  return data as { id: string };
}

describe.skipIf(!URL_ || !ANON || !SERVEI)('RLS entre departaments', () => {
  const sufix = crypto.randomBytes(4).toString('hex');
  const admin = createClient(URL_, SERVEI, SENSE_SESSIO);
  const ids = { centre: '', depA: '', depB: '', userA: '', userB: '', matB: '', exB: '' };
  let a: SupabaseClient;
  let b: SupabaseClient;
  const anon = createClient(URL_, ANON, SENSE_SESSIO);

  async function professor(lletra: string, departament: string): Promise<{ id: string; client: SupabaseClient }> {
    const email = `prova-rls-${lletra}-${sufix}@example.com`;
    const password = crypto.randomBytes(18).toString('base64url');
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    if (error || !data.user) throw new Error(`preparació: ${error?.message}`);
    const id = data.user.id;
    await un(admin.from('perfiles').insert({ id, centro_id: ids.centre, rol: 'profesor' }).select('id').single());
    await un(admin.from('miembros_departamento').insert({ perfil_id: id, departamento_id: departament }).select('perfil_id').single());
    const client = createClient(URL_, ANON, SENSE_SESSIO);
    const { error: e } = await client.auth.signInWithPassword({ email, password });
    if (e) throw new Error(`preparació (entrar): ${e.message}`);
    return { id, client };
  }

  beforeAll(async () => {
    ids.centre = (await un(admin.from('centros').insert({ nombre: `Centre de prova RLS ${sufix}` }).select('id').single())).id;
    const dep = async (nom: string, prova: boolean) =>
      (
        await un(
          admin
            .from('departamentos')
            .insert({ centro_id: ids.centre, nombre: `Prova RLS ${nom} ${sufix}`, materia: 'valencia-llengua-literatura', es_prueba: prova })
            .select('id')
            .single(),
        )
      ).id as string;
    // A és un departament de proves; B és com un de real (el seu material no pot ser públic).
    ids.depA = await dep('A', true);
    ids.depB = await dep('B', false);
    ({ id: ids.userA, client: a } = await professor('a', ids.depA));
    ({ id: ids.userB, client: b } = await professor('b', ids.depB));
    ids.matB = (
      await un(
        b
          .from('materiales')
          .insert({ departamento_id: ids.depB, subido_por: ids.userB, titulo: 'Tema de B', curso: '2ESO', texto: 'Text del tema de B. '.repeat(20), tipo_fichero: 'text' })
          .select('id')
          .single(),
      )
    ).id;
    ids.exB = (
      await un(
        admin
          .from('ejercicios')
          .insert({ departamento_id: ids.depB, material_id: ids.matB, curso: '2ESO', tipo: 'vertader_fals', enunciado: 'Exercici del banc de B', solucion: { valor: true }, estado: 'aprobado' })
          .select('id')
          .single(),
      )
    ).id;
    await un(
      admin
        .from('enlaces_acceso')
        .insert({ user_id: ids.userA, token_hash: crypto.randomBytes(32).toString('hex'), caduca: new Date(Date.now() + 86_400_000).toISOString() })
        .select('id')
        .single(),
    );
  }, 60_000);

  afterAll(async () => {
    // Els departaments s'emporten membres, materials i exercicis (on delete cascade); els usuaris, perfils i enllaços.
    if (ids.depA || ids.depB) await admin.from('departamentos').delete().in('id', [ids.depA, ids.depB].filter(Boolean));
    for (const u of [ids.userA, ids.userB]) if (u) await admin.auth.admin.deleteUser(u);
    if (ids.centre) await admin.from('centros').delete().eq('id', ids.centre);
  }, 60_000);

  it('control: B veu el seu exercici i el seu material', async () => {
    const { data: ex } = await b.from('ejercicios').select('id').eq('id', ids.exB);
    const { data: mat } = await b.from('materiales').select('id').eq('id', ids.matB);
    expect(ex).toHaveLength(1);
    expect(mat).toHaveLength(1);
  });

  it('B pot marcar el seu material com a «generando» amb el progrés (com fan generar i generarGramatica)', async () => {
    const inici = new Date().toISOString();
    const { data, error } = await b
      .from('materiales')
      .update({ estado: 'generando', error: null, progreso: 'llegint', generacion_inicio: inici })
      .eq('id', ids.matB)
      .select('id');
    expect(error).toBeNull();
    expect(data).toHaveLength(1);
    const { data: real } = await admin.from('materiales').select('estado, progreso').eq('id', ids.matB).single();
    expect(real).toEqual({ estado: 'generando', progreso: 'llegint' });
    // A, en canvi, no pot tocar-lo.
    const intent = await a.from('materiales').update({ progreso: 'generant' }).eq('id', ids.matB).select('id');
    expect(intent.data ?? []).toEqual([]);
    await admin.from('materiales').update({ estado: 'extraido', progreso: null, generacion_inicio: null }).eq('id', ids.matB);
  });

  it('A no veu el banc de B, ni el seu material, ni el departament', async () => {
    const { data: ex, error } = await a.from('ejercicios').select('id').eq('departamento_id', ids.depB);
    expect(error).toBeNull();
    expect(ex).toEqual([]);
    expect((await a.from('ejercicios').select('id').eq('id', ids.exB)).data).toEqual([]);
    expect((await a.from('materiales').select('id').eq('id', ids.matB)).data).toEqual([]);
    expect((await a.from('departamentos').select('id').eq('id', ids.depB)).data).toEqual([]);
    expect((await a.from('perfiles').select('id').eq('id', ids.userB)).data).toEqual([]);
  });

  it('A no pot canviar ni descartar un exercici de B', async () => {
    const { data } = await a.from('ejercicios').update({ estado: 'descartado', enunciado: 'canviat per A' }).eq('id', ids.exB).select('id');
    expect(data ?? []).toEqual([]);
    const { data: real } = await admin.from('ejercicios').select('estado, enunciado').eq('id', ids.exB).single();
    expect(real).toEqual({ estado: 'aprobado', enunciado: 'Exercici del banc de B' });
  });

  it('A no pot inserir exercicis, materials ni generacions en el departament de B', async () => {
    const ex = await a.from('ejercicios').insert({ departamento_id: ids.depB, curso: '2ESO', tipo: 'vertader_fals', enunciado: 'intrús', solucion: { valor: true } });
    expect(ex.error?.code).toBe(DENEGAT);
    const mat = await a.from('materiales').insert({ departamento_id: ids.depB, subido_por: ids.userA, titulo: 'intrús', curso: '2ESO', texto: 'x'.repeat(300) });
    expect(mat.error?.code).toBe(DENEGAT);
    const gen = await a.from('generaciones').insert({ departamento_id: ids.depB, modelo: 'x', estado: 'ok' });
    expect(gen.error?.code).toBe(DENEGAT);
  });

  it('A no es pot afegir al departament de B ni canviar-se el rol', async () => {
    const m = await a.from('miembros_departamento').insert({ perfil_id: ids.userA, departamento_id: ids.depB });
    expect(m.error?.code).toBe(DENEGAT);
    const r = await a.from('perfiles').update({ rol: 'admin_centro' }).eq('id', ids.userA);
    expect(r.error?.code).toBe(DENEGAT);
  });

  it('ningú no llig els enllaços d\'accés amb la seua sessió, ni tan sols els propis', async () => {
    const { error } = await a.from('enlaces_acceso').select('id');
    expect(error?.code).toBe(DENEGAT);
  });

  it('el professorat no pot marcar material com a públic; només ho és el d\'un departament de proves', async () => {
    const intent = await b.from('materiales').insert({ departamento_id: ids.depB, subido_por: ids.userB, titulo: 't', curso: '2ESO', texto: 'x'.repeat(300), muestra_publica: true });
    expect(intent.error?.code).toBe(DENEGAT);
    const { data: real } = await admin.from('materiales').select('muestra_publica').eq('id', ids.matB).single();
    expect(real?.muestra_publica).toBe(false);
    const deProva = await a.from('materiales').insert({ departamento_id: ids.depA, subido_por: ids.userA, titulo: 'mostra', curso: '2ESO', texto: 'x'.repeat(300) }).select('muestra_publica').single();
    expect(deProva.data?.muestra_publica).toBe(true);
  });

  it('sense sessió no es llig res', async () => {
    for (const taula of ['ejercicios', 'materiales', 'departamentos', 'criterios', 'enlaces_acceso']) {
      const { error } = await anon.from(taula).select('*').limit(1);
      expect(error?.code, taula).toBe(DENEGAT);
    }
  });
});
