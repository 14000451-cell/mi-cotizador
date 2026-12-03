-- El Cubo de Madera · tablas de Supabase
-- Pégalo completo en Supabase → SQL Editor → Run. Es seguro correrlo más de una vez.

create table if not exists public.cubo_documents (
  id             text        not null,
  taller         text        not null,
  payload        jsonb       not null,
  schema_version int         not null default 4,
  updated_by     text,
  updated_at     timestamptz not null default now(),
  primary key (id, taller)
);

create table if not exists public.cubo_marca (
  taller     text primary key,
  payload    jsonb       not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create or replace function public.cubo_touch() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;

drop trigger if exists cubo_documents_touch on public.cubo_documents;
create trigger cubo_documents_touch before update on public.cubo_documents
  for each row execute function public.cubo_touch();

alter table public.cubo_documents enable row level security;
alter table public.cubo_marca     enable row level security;

-- Sin login: la llave pública puede leer y escribir SOLO estas dos tablas.
-- Mantén en secreto la URL de la app; para más seguridad después se agrega login (Supabase Auth).
drop policy if exists cubo_documents_anon on public.cubo_documents;
create policy cubo_documents_anon on public.cubo_documents
  for all to anon using (true) with check (true);

drop policy if exists cubo_marca_anon on public.cubo_marca;
create policy cubo_marca_anon on public.cubo_marca
  for all to anon using (true) with check (true);
