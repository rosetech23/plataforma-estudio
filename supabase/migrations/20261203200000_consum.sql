-- Cost de la IA per generació: Google factura el raonament («thinking») com a eixida, i el saldo és
-- un prepagament sense recàrrega automàtica. Es guarda per a poder sumar el gasto de cada nit.
alter table public.generaciones
  add column tokens_razonamiento int,
  add column coste_usd numeric(12, 6),
  add column llamadas jsonb;

comment on column public.generaciones.coste_usd is
  'Cost estimat en USD amb els preus de src/features/ejercicios/preus.ts (font i data allí).';
comment on column public.generaciones.llamadas is
  'Una entrada per crida al model: model, ok, tokens (entrada, eixida, raonament, cache), cost, error.';
