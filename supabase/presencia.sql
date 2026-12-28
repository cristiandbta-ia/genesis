-- Conexión de cada cuenta y hasta dónde vio sus avisos. Se puede correr más de una vez.
-- Una fila por cuenta: «visto» se pone al día cada 2 minutos mientras tiene Génesis abierto.
-- «jugando»: el juego que tiene abierto en ese momento, si está en uno.
-- Las cuentas de niño no se guardan aquí. Solo la usa el servidor.
create table if not exists presencia (
  usuario_id uuid primary key references perfiles(id) on delete cascade,
  visto timestamptz not null default now(),
  avisos_vistos timestamptz,
  oculta boolean not null default false,
  jugando text
);
alter table presencia enable row level security;
revoke all on presencia from anon, authenticated;
