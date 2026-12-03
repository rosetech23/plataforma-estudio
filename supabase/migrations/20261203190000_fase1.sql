-- Plataforma d'estudi · Fase 1: la meitat del professorat.
-- Cap taula guarda dades d'alumnat. Totes porten RLS i GRANT explícit.
-- El navegador no parla mai amb la base de dades: totes les crides les fa el servidor de Next,
-- però les polítiques es fan com si el client fóra hostil.

create extension if not exists pgcrypto;

-- ── Taules ───────────────────────────────────────────────────────────────────────────────────

create table public.centros (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  codigo text unique,
  creado timestamptz not null default now()
);

create table public.departamentos (
  id uuid primary key default gen_random_uuid(),
  centro_id uuid not null references public.centros on delete cascade,
  nombre text not null,
  materia text not null,
  idioma_ejercicios text not null default 'va' check (idioma_ejercicios in ('va', 'es')),
  -- Departament de proves: tot el que s'hi puja és material públic (es pot processar amb el pla gratuït).
  es_prueba boolean not null default false,
  creado timestamptz not null default now(),
  unique (centro_id, nombre)
);

create table public.perfiles (
  id uuid primary key references auth.users on delete cascade,
  centro_id uuid references public.centros,
  rol text not null check (rol in ('admin_centro', 'jefe_departamento', 'profesor')),
  alias text,
  idioma text not null default 'ca-ES-valencia' check (idioma in ('ca-ES-valencia', 'es-ES')),
  creado timestamptz not null default now()
);

create table public.miembros_departamento (
  perfil_id uuid not null references public.perfiles on delete cascade,
  departamento_id uuid not null references public.departamentos on delete cascade,
  primary key (perfil_id, departamento_id)
);

-- Criteris d'avaluació del decret: públics, només lectura. Els carrega scripts/admin/carregar-criteris.mjs
-- des de data/curriculo/valencia-llengua-literatura.json (extret del DOGV, amb font i SHA-256).
create table public.criterios (
  id uuid primary key default gen_random_uuid(),
  etapa text not null check (etapa in ('ESO', 'BAT')),
  materia text not null,
  tramo text not null,
  cursos text[] not null,
  competencia text not null,
  codigo text not null,
  texto_va text not null,
  texto_es text not null,
  fuente_va text not null,
  fuente_es text not null,
  unique (materia, tramo, codigo)
);
create index criterios_cursos_idx on public.criterios using gin (cursos);

-- Unitats didàctiques de la programació del departament: dada privada del departament.
create table public.unidades (
  id uuid primary key default gen_random_uuid(),
  departamento_id uuid not null references public.departamentos on delete cascade,
  curso text not null check (curso in ('1ESO', '2ESO', '3ESO', '4ESO', '1BAT', '2BAT')),
  numero int not null,
  titulo text not null,
  criterios text[] not null default '{}',
  unique (departamento_id, curso, numero)
);

-- Material del professorat. Es guarda el text extret; el fitxer original no es conserva.
create table public.materiales (
  id uuid primary key default gen_random_uuid(),
  departamento_id uuid not null references public.departamentos on delete cascade,
  subido_por uuid references public.perfiles on delete set null,
  titulo text not null check (length(titulo) between 1 and 200),
  curso text not null check (curso in ('1ESO', '2ESO', '3ESO', '4ESO', '1BAT', '2BAT')),
  unidad_id uuid references public.unidades on delete set null,
  nombre_fichero text,
  tipo_fichero text check (tipo_fichero in ('pdf', 'docx', 'pptx', 'text')),
  tamano int check (tamano >= 0),
  texto text not null,
  muestra_publica boolean not null default false,
  estado text not null default 'extraido' check (estado in ('extraido', 'generando', 'generado', 'error')),
  error text,
  creado timestamptz not null default now()
);
create index materiales_dep_idx on public.materiales (departamento_id, creado desc);

create table public.ejercicios (
  id uuid primary key default gen_random_uuid(),
  departamento_id uuid not null references public.departamentos on delete cascade,
  material_id uuid references public.materiales on delete set null,
  criterio_id uuid references public.criterios,
  unidad_id uuid references public.unidades on delete set null,
  curso text not null check (curso in ('1ESO', '2ESO', '3ESO', '4ESO', '1BAT', '2BAT')),
  tipo text not null check (tipo in ('test', 'vertader_fals', 'resposta_curta', 'emparellar', 'omplir_buits')),
  enunciado text not null,
  opciones jsonb,
  solucion jsonb not null,
  retroalimentacion text,
  idioma text not null default 'va' check (idioma in ('va', 'es')),
  estado text not null default 'propuesto' check (estado in ('propuesto', 'aprobado', 'descartado')),
  modelo text,
  creado_por uuid references public.perfiles on delete set null,
  revisado_por uuid references public.perfiles on delete set null,
  revisado_en timestamptz,
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now()
);
create index ejercicios_dep_idx on public.ejercicios (departamento_id, estado, curso);
create index ejercicios_material_idx on public.ejercicios (material_id);

-- Enllaços d'accés d'un sol ús. Només el servidor (service_role) els llig i els escriu.
create table public.enlaces_acceso (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  token_hash text not null unique,
  caduca timestamptz not null,
  usado_en timestamptz,
  creado timestamptz not null default now()
);

-- Registre de cada generació, per a mesurar el cost de la IA cada setmana.
create table public.generaciones (
  id uuid primary key default gen_random_uuid(),
  departamento_id uuid not null references public.departamentos on delete cascade,
  material_id uuid references public.materiales on delete set null,
  modelo text not null,
  tokens_entrada int,
  tokens_salida int,
  duracion_ms int,
  ejercicios int,
  estado text not null check (estado in ('ok', 'error')),
  error text,
  creado timestamptz not null default now()
);

-- ── Funcions i disparadors ───────────────────────────────────────────────────────────────────

create or replace function public.es_miembro(dep uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.miembros_departamento m
    where m.perfil_id = (select auth.uid()) and m.departamento_id = dep
  );
$$;
revoke all on function public.es_miembro(uuid) from public, anon;
grant execute on function public.es_miembro(uuid) to authenticated, service_role;

-- El professorat no pot marcar el seu material com a «públic» (és el que permet processar-lo amb el
-- pla gratuït de la IA). Només és públic el material d'un departament de proves o el que insereix
-- el servidor amb service_role (els temes públics de mostra).
create or replace function public.materiales_marca_publica() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user <> 'service_role' then
    new.muestra_publica := coalesce(
      (select d.es_prueba from public.departamentos d where d.id = new.departamento_id), false);
  end if;
  return new;
end $$;
create trigger materiales_marca_publica before insert on public.materiales
  for each row execute function public.materiales_marca_publica();

create or replace function public.toca_actualizado() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.actualizado := now();
  return new;
end $$;
create trigger ejercicios_actualizado before update on public.ejercicios
  for each row execute function public.toca_actualizado();

-- ── RLS ──────────────────────────────────────────────────────────────────────────────────────

alter table public.centros enable row level security;
alter table public.departamentos enable row level security;
alter table public.perfiles enable row level security;
alter table public.miembros_departamento enable row level security;
alter table public.criterios enable row level security;
alter table public.unidades enable row level security;
alter table public.materiales enable row level security;
alter table public.ejercicios enable row level security;
alter table public.enlaces_acceso enable row level security;
alter table public.generaciones enable row level security;

create policy centros_lectura on public.centros for select to authenticated using (
  exists (select 1 from public.departamentos d where d.centro_id = centros.id and public.es_miembro(d.id))
);
create policy departamentos_lectura on public.departamentos for select to authenticated
  using (public.es_miembro(id));
create policy perfiles_propio on public.perfiles for select to authenticated
  using (id = (select auth.uid()));
create policy perfiles_propio_cambio on public.perfiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy miembros_propios on public.miembros_departamento for select to authenticated
  using (perfil_id = (select auth.uid()));
create policy criterios_lectura on public.criterios for select to authenticated using (true);
create policy unidades_lectura on public.unidades for select to authenticated
  using (public.es_miembro(departamento_id));

create policy materiales_lectura on public.materiales for select to authenticated
  using (public.es_miembro(departamento_id));
create policy materiales_alta on public.materiales for insert to authenticated
  with check (public.es_miembro(departamento_id) and subido_por = (select auth.uid()));
create policy materiales_cambio on public.materiales for update to authenticated
  using (public.es_miembro(departamento_id)) with check (public.es_miembro(departamento_id));

create policy ejercicios_lectura on public.ejercicios for select to authenticated
  using (public.es_miembro(departamento_id));
create policy ejercicios_alta on public.ejercicios for insert to authenticated
  with check (public.es_miembro(departamento_id));
create policy ejercicios_cambio on public.ejercicios for update to authenticated
  using (public.es_miembro(departamento_id)) with check (public.es_miembro(departamento_id));

create policy generaciones_lectura on public.generaciones for select to authenticated
  using (public.es_miembro(departamento_id));
create policy generaciones_alta on public.generaciones for insert to authenticated
  with check (public.es_miembro(departamento_id));

-- enlaces_acceso: sense cap política. Només service_role (que salta la RLS) hi té accés.

-- ── GRANT explícit ───────────────────────────────────────────────────────────────────────────
-- RLS no basta sense GRANT, i el GRANT per defecte de Supabase és massa ample: es revoca tot i es
-- torna a donar només el que cal, columna a columna on fa falta.

revoke all on all tables in schema public from anon, authenticated;

grant select on public.centros, public.departamentos, public.miembros_departamento,
  public.criterios, public.unidades to authenticated;

grant select on public.perfiles to authenticated;
grant update (idioma, alias) on public.perfiles to authenticated;

grant select on public.materiales to authenticated;
grant insert (departamento_id, subido_por, titulo, curso, unidad_id, nombre_fichero, tipo_fichero,
  tamano, texto) on public.materiales to authenticated;
grant update (titulo, curso, unidad_id, estado, error) on public.materiales to authenticated;

grant select on public.ejercicios to authenticated;
grant insert (departamento_id, material_id, criterio_id, unidad_id, curso, tipo, enunciado, opciones,
  solucion, retroalimentacion, idioma, modelo, creado_por) on public.ejercicios to authenticated;
grant update (criterio_id, unidad_id, enunciado, opciones, solucion, retroalimentacion, estado,
  revisado_por, revisado_en) on public.ejercicios to authenticated;

grant select, insert on public.generaciones to authenticated;

grant all on all tables in schema public to service_role;
