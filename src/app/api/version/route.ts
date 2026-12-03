// Versió servida: el commit que es va desplegar. Serveix per a comprovar que un desplegament ha arribat.
export const dynamic = 'force-dynamic';

export function GET() {
  return Response.json({ commit: process.env.SOURCE_COMMIT ?? 'dev' });
}
