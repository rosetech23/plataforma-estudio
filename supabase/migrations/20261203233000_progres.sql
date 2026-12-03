-- Progrés de la generació (83, 3-12-2026 21:25): els exercicis tarden prop d'un minut i la pàgina ha de
-- dir en quin pas va (llegint el tema → generant → comprovant) i quant fa que ha començat.
alter table public.materiales add column if not exists progreso text;
alter table public.materiales drop constraint if exists materiales_progreso_check;
alter table public.materiales add constraint materiales_progreso_check
  check (progreso is null or progreso in ('llegint', 'generant', 'comprovant'));
alter table public.materiales add column if not exists generacion_inicio timestamptz;
