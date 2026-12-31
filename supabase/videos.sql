-- Videos de YouTube que se ven en TV: los elige un fundador en Equipo › Videos. Nada entra solo.
-- Solo el servidor la lee y la escribe. Se puede correr más de una vez.
create table if not exists public.videos_tv (
  id bigint generated always as identity primary key,
  youtube text not null unique check (youtube ~ '^[A-Za-z0-9_-]{11}$'),   -- el código del video, no el enlace
  fila text not null check (fila in ('oficial', 'creadores')),
  titulo text not null check (length(titulo) <= 120),
  canal text not null default '' check (length(canal) <= 80),
  vertical boolean not null default false,                                -- Short
  orden bigint not null,                                                  -- el más alto va primero
  creado_por uuid references public.perfiles(id) on delete set null,
  creado timestamptz not null default now()
);
create index if not exists videos_tv_orden on public.videos_tv (fila, orden desc);
create index if not exists videos_tv_creado_por on public.videos_tv (creado_por);
alter table public.videos_tv enable row level security;
revoke all on public.videos_tv from public, anon, authenticated;
grant select, insert, update, delete on public.videos_tv to service_role;
