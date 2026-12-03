import { createClient } from '@supabase/supabase-js';
import { env } from '@/lib/env';

// Client service_role: salta la RLS. Només per a canjar enllaços d'accés i per a la feina de fons
// de la generació, sempre després d'haver comprovat amb el client de l'usuari que hi té accés.
export function supabaseAdmin() {
  return createClient(env().SUPABASE_URL, env().SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
