import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { env } from '@/lib/env';

// Client amb la sessió de qui fa la petició: totes les consultes passen per la RLS.
export async function supabaseServidor() {
  const magatzem = await cookies();
  return createServerClient(env().SUPABASE_URL, env().SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => magatzem.getAll(),
      setAll: (llista) => {
        try {
          for (const { name, value, options } of llista) magatzem.set(name, value, options);
        } catch {
          // En un Server Component no es poden escriure galetes: ja les refresca el proxy.
        }
      },
    },
  });
}
