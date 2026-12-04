-- El Cubo de Madera · tablas de Supabase (proyecto LaserDAM)
-- Estas tablas YA EXISTEN en producción con este esquema. Este archivo es solo documentación y es seguro
-- correrlo: no cambia nada si las tablas ya están. Usa siempre el prefijo cubo_ para no mezclarse
-- con las tablas del catálogo (designs, categories, admins, brand_settings, site_settings, social_links).

create table if not exists public.cubo_documents (
  id             text primary key,
  taller         text not null default 'el-cubo-de-madera',
  kind           text not null default 'snapshot',
  payload        jsonb not null default '{}'::jsonb,
  schema_version integer not null default 4,
  updated_at     timestamptz not null default now(),
  updated_by     text
);

create table if not exists public.cubo_marca (
  id         text primary key default 'principal',
  nombre     text,
  equipo     text,
  logo       text,
  telefono   text,
  tema       text,
  updated_at timestamptz not null default now()
);

alter table public.cubo_documents enable row level security;
alter table public.cubo_marca     enable row level security;
-- Políticas existentes: cubo_documents_anon_rw y cubo_marca_anon_rw (rol anon, ALL).
