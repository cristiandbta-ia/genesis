-- Última conexión de cada cuenta. Se puede correr más de una vez.
-- Una fila por cuenta: «visto» se pone al día cada 2 minutos mientras tiene Génesis abierto.
-- «jugando»: el juego que tiene abierto en ese momento, si está en uno.
-- Las cuentas de niño no se guardan aquí. Solo la usa el servidor: ningún navegador puede leerla ni escribirla.
create table if not exists public.presencia (
  usuario_id uuid primary key references public.perfiles(id) on delete cascade,
  visto timestamptz not null default now(),
  jugando text check (char_length(jugando) <= 40)
);
alter table public.presencia enable row level security;
revoke all on public.presencia from public, anon, authenticated;
grant select, insert, update, delete on public.presencia to service_role;
