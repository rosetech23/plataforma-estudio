'use server';

import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { esIdioma, GALETA_IDIOMA, OPCIONS_GALETA } from '@/i18n/config';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { supabaseServidor } from '@/lib/supabase/server';

// Canja un enllaç d'accés d'un sol ús. Ordre: (1) l'enllaç és vàlid, (2) s'obri la sessió i
// (3) es marca com a gastat només si ningú no l'ha gastat abans. Si GoTrue falla, l'enllaç no es perd.
export async function canjaEnllac(dades: FormData) {
  const testimoni = String(dades.get('t') ?? '');
  if (!/^[A-Za-z0-9_-]{30,100}$/.test(testimoni)) redirect('/acces?error=invalid');
  const hash = crypto.createHash('sha256').update(testimoni).digest('hex');
  const admin = supabaseAdmin();
  const ara = new Date().toISOString();

  const { data: enllac } = await admin
    .from('enlaces_acceso')
    .select('id, user_id')
    .eq('token_hash', hash)
    .is('usado_en', null)
    .gt('caduca', ara)
    .maybeSingle();
  const fila = enllac as { id: string; user_id: string } | null;
  if (!fila) redirect('/acces?error=invalid');

  const { data: usuari } = await admin.auth.admin.getUserById(fila.user_id);
  const correu = usuari.user?.email;
  if (!correu) redirect('/acces?error=servidor');

  const { data: magic, error: errorEnllac } = await admin.auth.admin.generateLink({ type: 'magiclink', email: correu });
  const hashOtp = magic?.properties?.hashed_token;
  if (errorEnllac || !hashOtp) redirect('/acces?error=servidor');

  const sb = await supabaseServidor();
  const { error: errorOtp } = await sb.auth.verifyOtp({ type: 'magiclink', token_hash: hashOtp });
  if (errorOtp) redirect('/acces?error=servidor');

  const { data: gastat } = await admin
    .from('enlaces_acceso')
    .update({ usado_en: new Date().toISOString() })
    .eq('id', fila.id)
    .is('usado_en', null)
    .select('id');
  if (!gastat || gastat.length !== 1) {
    // Només la sessió que s'acaba d'obrir: les altres del compte no tenen res a vore.
    await sb.auth.signOut({ scope: 'local' });
    redirect('/acces?error=invalid');
  }

  const { data: perfil } = await sb.from('perfiles').select('idioma').eq('id', fila.user_id).maybeSingle();
  const idioma = (perfil as { idioma?: string } | null)?.idioma;
  if (esIdioma(idioma)) (await cookies()).set(GALETA_IDIOMA, idioma, OPCIONS_GALETA);
  redirect('/materials');
}
