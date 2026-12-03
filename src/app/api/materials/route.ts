import { z } from 'zod';
import { CURSOS } from '@/features/curriculo/cursos';
import { ExtraccioError, extrauText, netejaText, TEXT_MAXIM, TEXT_MINIM } from '@/features/material/extraure';
import { supabaseServidor } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const Camps = z.object({
  titol: z.string().trim().min(1).max(200),
  curs: z.enum(CURSOS),
  departament: z.string().min(1),
  unitat: z.string().optional(),
});

const error = (codi: string, status = 400) => Response.json({ error: codi }, { status });

// Puja un tema: n'extrau el text i el guarda. El fitxer original no es conserva.
export async function POST(request: Request) {
  const sb = await supabaseServidor();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return error('no_sessio', 401);

  let dades: FormData;
  try {
    dades = await request.formData();
  } catch {
    return error('massa_gran', 413);
  }
  const camps = Camps.safeParse({
    titol: dades.get('titol'),
    curs: dades.get('curs'),
    departament: dades.get('departament'),
    unitat: dades.get('unitat') || undefined,
  });
  if (!camps.success) return error('camps');

  // La RLS només deixa vore els departaments de qui fa la petició.
  const { data: dep } = await sb.from('departamentos').select('id').eq('id', camps.data.departament).maybeSingle();
  if (!dep) return error('departament', 403);

  const fitxer = dades.get('fitxer');
  const enganxat = dades.get('text');
  let text: string;
  let tipus: 'pdf' | 'docx' | 'pptx' | 'text';
  let nom: string | null = null;
  let mida: number | null = null;
  try {
    if (fitxer instanceof File && fitxer.size > 0) {
      const r = await extrauText(fitxer.name, await fitxer.arrayBuffer());
      text = r.text;
      tipus = r.tipus;
      nom = fitxer.name.slice(0, 200);
      mida = fitxer.size;
    } else if (typeof enganxat === 'string' && enganxat.trim()) {
      text = netejaText(enganxat);
      tipus = 'text';
      if (text.length < TEXT_MINIM) return error('sense_text');
      if (text.length > TEXT_MAXIM) return error('massa_llarg');
    } else {
      return error('sense_fitxer');
    }
  } catch (e) {
    if (e instanceof ExtraccioError) return error(e.codi);
    return error('illegible');
  }

  const { data: material, error: errorAlta } = await sb
    .from('materiales')
    .insert({
      departamento_id: camps.data.departament,
      subido_por: user.id,
      titulo: camps.data.titol,
      curso: camps.data.curs,
      unidad_id: camps.data.unitat ?? null,
      nombre_fichero: nom,
      tipo_fichero: tipus,
      tamano: mida,
      texto: text,
    })
    .select('id')
    .single();
  if (errorAlta || !material) return error('servidor', 500);
  return Response.json({ id: (material as { id: string }).id });
}
