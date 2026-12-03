import { supabaseServidor } from '@/lib/supabase/server';

// Redirecció relativa: darrere de Traefik, request.url du l'adreça interna (0.0.0.0:3000).
export async function POST() {
  const sb = await supabaseServidor();
  await sb.auth.signOut();
  return new Response(null, { status: 303, headers: { Location: '/entrar' } });
}
