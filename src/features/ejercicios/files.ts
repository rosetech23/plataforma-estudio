// Lectura de files d'«ejercicios» de la base de dades, validades amb Zod (el client de Supabase no
// porta tipus generats: tot el que arriba de la base de dades es valida ací).
import { z } from 'zod';
import { CURSOS } from '../curriculo/cursos.ts';
import { Solucio, TIPUS, type Exercici } from './esquema.ts';

export const ESTATS = ['propuesto', 'aprobado', 'descartado'] as const;
export type Estat = (typeof ESTATS)[number];

export const SELECT_EXERCICI =
  'id, curso, tipo, enunciado, opciones, solucion, retroalimentacion, estado, modelo, actualizado, material_id, criterio:criterios(codigo)';

export const FilaExercici = z.object({
  id: z.string(),
  curso: z.enum(CURSOS),
  tipo: z.enum(TIPUS),
  enunciado: z.string(),
  opciones: z.array(z.string()).nullable(),
  solucion: Solucio,
  retroalimentacion: z.string().nullable(),
  estado: z.enum(ESTATS),
  modelo: z.string().nullable(),
  actualizado: z.string(),
  material_id: z.string().nullable(),
  criterio: z.object({ codigo: z.string() }).nullable(),
});
export type FilaExercici = z.infer<typeof FilaExercici>;

export function aExercici(f: FilaExercici): Exercici {
  return {
    tipus: f.tipo,
    criteri: f.criterio?.codigo ?? null,
    enunciat: f.enunciado,
    opcions: f.opciones,
    solucio: f.solucion,
    retroalimentacio: f.retroalimentacion ?? '',
  };
}
