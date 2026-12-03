-- 20261203233000_progres.sql va afegir progreso i generacion_inicio però no en va donar el permís
-- d'UPDATE a authenticated. Les accions generar() i generarGramatica() escriuen l'inici de la generació
-- amb la sessió del professor, i Postgres rebutjava l'UPDATE sencer (42501): el material no passava mai
-- a «generando» i la pàgina no mostrava el progrés (ho va trobar a7 en l'E2E de producció, 3-12 23:36).
grant update (progreso, generacion_inicio) on public.materiales to authenticated;
