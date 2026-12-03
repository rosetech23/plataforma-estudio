'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { esIdioma, GALETA_IDIOMA, OPCIONS_GALETA } from '@/i18n/config';
import { supabaseServidor } from '@/lib/supabase/server';

export async function canviaIdioma(dades: FormData) {
  const idioma = dades.get('idioma');
  if (!esIdioma(idioma)) return;
  (await cookies()).set(GALETA_IDIOMA, idioma, OPCIONS_GALETA);
  const sb = await supabaseServidor();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (user) await sb.from('perfiles').update({ idioma }).eq('id', user.id);
  revalidatePath('/', 'layout');
}
