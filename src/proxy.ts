import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';

// Rutes que no demanen sessió.
const PUBLIQUES = [/^\/entrar$/, /^\/acces$/, /^\/api\/version$/];

// Refresca la sessió de Supabase en cada petició i envia a /entrar qui no en té.
export async function proxy(request: NextRequest) {
  let resposta = NextResponse.next({ request });
  const url = process.env.SUPABASE_URL;
  const anon = process.env.SUPABASE_ANON_KEY;
  if (!url || !anon) return resposta;

  const supabase = createServerClient(url, anon, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (llista) => {
        for (const { name, value } of llista) request.cookies.set(name, value);
        resposta = NextResponse.next({ request });
        for (const { name, value, options } of llista) resposta.cookies.set(name, value, options);
      },
    },
  });
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const ruta = request.nextUrl.pathname;
  if (!user && !PUBLIQUES.some((re) => re.test(ruta))) {
    if (ruta.startsWith('/api/')) return NextResponse.json({ error: 'no_sessio' }, { status: 401 });
    const desti = request.nextUrl.clone();
    desti.pathname = '/entrar';
    desti.search = '';
    return NextResponse.redirect(desti);
  }
  return resposta;
}

export const config = {
  // La pujada de material (/api/materials) comprova la sessió ella mateixa: així el proxy no ha de
  // carregar en memòria fitxers de fins a 10 MB.
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.svg|api/materials).*)'],
};
