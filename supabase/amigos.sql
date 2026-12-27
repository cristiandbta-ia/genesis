-- Con quién jugaste en línea (dic 2026). Cada cuenta anota la partida que terminó; dos cuentas «jugaron juntas»
-- solo si las dos anotaron la misma. «partida» es una huella (sha-256) de juego, sala y semilla: no guarda nombres,
-- mensajes ni resultados. Cada cuenta conserva 90 días. Solo entra el servidor: sin políticas, nadie más la lee.
create table if not exists partidas_juntos (
  partida text not null check (char_length(partida) = 64),
  usuario_id uuid not null references perfiles(id) on delete cascade,
  juego text not null check (char_length(juego) <= 24),
  creado timestamptz not null default now(),
  primary key (partida, usuario_id)
);
create index if not exists partidas_juntos_usuario on partidas_juntos (usuario_id, creado desc);
alter table partidas_juntos enable row level security;
revoke all on partidas_juntos from anon, authenticated;
