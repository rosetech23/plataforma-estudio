import { redirect } from 'next/navigation';
import { z } from 'zod';
import { supabaseServidor } from '@/lib/supabase/server';

export const Departament = z.object({
  id: z.string(),
  nombre: z.string(),
  materia: z.string(),
  es_prueba: z.boolean(),
  idioma_ejercicios: z.enum(['va', 'es']),
});
export type Departament = z.infer<typeof Departament>;

// Sessió de la pàgina: usuari, client amb RLS i departament actiu (el primer, en la Fase 1).
export async function sessio() {
  const sb = await supabaseServidor();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) redirect('/entrar');
  const { data } = await sb
    .from('departamentos')
    .select('id, nombre, materia, es_prueba, idioma_ejercicios')
    .order('nombre');
  const departaments = z.array(Departament).parse(data ?? []);
  return { sb, user, departament: departaments[0] ?? null, departaments };
}
