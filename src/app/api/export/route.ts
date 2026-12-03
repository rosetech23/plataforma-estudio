import { z } from 'zod';
import { esCurs } from '@/features/curriculo/cursos';
import { aExercici, FilaExercici, SELECT_EXERCICI } from '@/features/ejercicios/files';
import { exportaGift } from '@/features/export-aules/gift';
import { exportaMoodleXml } from '@/features/export-aules/moodle-xml';
import { exportaRepasDiari } from '@/features/export-aules/repas-diari';
import type { ExerciciExport } from '@/features/export-aules/tipus';
import { supabaseServidor } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

// Exporta exercicis aprovats del banc. Sense «ids», exporta tots els del filtre (curs).
// format=diari: el «Repàs diari» de gramàtica, una categoria per dia (repas-diari.ts).
export async function GET(request: Request) {
  const url = new URL(request.url);
  const format = url.searchParams.get('format');
  if (format !== 'gift' && format !== 'xml' && format !== 'diari') return Response.json({ error: 'format' }, { status: 400 });
  const ids = url.searchParams.getAll('ids').filter((x) => /^[0-9a-f-]{36}$/i.test(x));
  const curs = url.searchParams.get('curs');

  const sb = await supabaseServidor();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return Response.json({ error: 'no_sessio' }, { status: 401 });
  const { data: dep } = await sb.from('departamentos').select('id, nombre').order('nombre').limit(1).maybeSingle();
  const departament = dep as { id: string; nombre: string } | null;
  if (!departament) return Response.json({ error: 'departament' }, { status: 403 });

  let consulta = sb
    .from('ejercicios')
    .select(SELECT_EXERCICI)
    .eq('departamento_id', departament.id)
    .eq('estado', 'aprobado')
    .order('creado')
    .order('orden')
    .order('id')
    .limit(1000);
  if (ids.length) consulta = consulta.in('id', ids);
  else if (esCurs(curs)) consulta = consulta.eq('curso', curs);
  const { data, error } = await consulta;
  if (error) return Response.json({ error: 'servidor' }, { status: 500 });
  const files = z.array(FilaExercici).parse(data ?? []);
  const exercicis: ExerciciExport[] = files.map((f) => ({ ...aExercici(f), id: f.id, curs: f.curso, departament: departament.nombre }));

  const data_ = new Date().toISOString().slice(0, 10);
  const sufix = esCurs(curs) && !ids.length ? `-${curs}` : '';
  if (format === 'gift') {
    const { text } = exportaGift(exercicis);
    return new Response(text, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Content-Disposition': `attachment; filename="banc${sufix}-${data_}.gift.txt"`,
        'Cache-Control': 'no-store',
      },
    });
  }
  if (format === 'diari') {
    const { text } = exportaRepasDiari(exercicis);
    return new Response(text, {
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Content-Disposition': `attachment; filename="repas-diari${sufix}-${data_}.xml"`,
        'Cache-Control': 'no-store',
      },
    });
  }
  const { text } = exportaMoodleXml(exercicis);
  return new Response(text, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Content-Disposition': `attachment; filename="banc${sufix}-${data_}.xml"`,
      'Cache-Control': 'no-store',
    },
  });
}
