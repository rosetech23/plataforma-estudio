import { supabaseServidor } from '@/lib/supabase/server';

// Redirecció relativa: darrere de Traefik, request.url du l'adreça interna (0.0.0.0:3000).
// Tanca només ESTA sessió: signOut() sense scope és 'global' i traia del compte tots els navegadors
// (8d, 4-12: en el compte compartit, una professora que eixia en treia les altres).
export async function POST() {
  const sb = await supabaseServidor();
  await sb.auth.signOut({ scope: 'local' });
  return new Response(null, { status: 303, headers: { Location: '/entrar' } });
}
