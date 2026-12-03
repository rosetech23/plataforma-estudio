-- Orden estable de los ejercicios dentro de una generación.
-- Todos los de una misma generación se insertan juntos y comparten `creado` (now() de la transacción):
-- ordenar sólo por `creado` los devolvía en el orden físico de la tabla, que cambia con cada UPDATE.
-- Al aprobar el primero, saltaba al final de la lista y la numeración de la profesora cambiaba.
alter table public.ejercicios add column orden smallint not null default 0;
comment on column public.ejercicios.orden is 'Posición dentro de su generación (0, 1, 2…), en el orden en que la IA los propuso.';
create index ejercicios_material_orden on public.ejercicios (material_id, creado, orden);
