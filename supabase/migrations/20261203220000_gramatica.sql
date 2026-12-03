-- Gramàtica (Rosa, 3-12-2026, «molt important»): exercicis d'omplir buits de pronoms febles i
-- d'accentuació, amb la resposta comprovada pel programa (src/features/ejercicios/verifica-gramatica.ts).
-- També es poden generar sense tema: un «material» de tipus «gramatica» sense text, que només diu
-- el curs, perquè la pàgina del material ja porta l'estat de la generació i la revisió.
alter table public.ejercicios drop constraint ejercicios_tipo_check;
alter table public.ejercicios add constraint ejercicios_tipo_check
  check (tipo in ('test', 'vertader_fals', 'resposta_curta', 'emparellar', 'omplir_buits', 'pronoms_febles', 'accentuacio'));

alter table public.materiales drop constraint materiales_tipo_fichero_check;
alter table public.materiales add constraint materiales_tipo_fichero_check
  check (tipo_fichero in ('pdf', 'docx', 'pptx', 'text', 'gramatica'));
