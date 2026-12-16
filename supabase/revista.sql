-- Revista de Genesis (dic 2026): artículos de la redacción con revisión del equipo.
-- PENDIENTE DE APLICAR: se aplica solo con el sí de Cristian. Se puede volver a correr sin romper nada.
-- Escriben fundadores, administradores y creadores; publica el equipo. Solo el servidor lee y escribe (sin reglas públicas).
create table if not exists articulos (
  id bigint generated always as identity primary key,
  autor_id uuid not null references perfiles(id) on delete cascade,
  seccion text not null check (seccion in ('noticias','resenas','entrevistas','eventos','devlog','mesa')),
  slug text unique,
  titulo text not null check (char_length(titulo) between 1 and 110),
  entrada text check (char_length(entrada) <= 280),
  cuerpo text check (char_length(cuerpo) <= 30000),
  ficha jsonb not null default '{}',        -- datos del formato fijo de la sección (calificación, juego, evento…)
  fuentes jsonb not null default '[]',      -- [{ nombre, url }] solo https
  con_ia boolean not null default false,
  patrocinado boolean not null default false check (not (patrocinado and seccion = 'resenas')),
  estado text not null default 'borrador' check (estado in ('borrador','revision','cambios','publicado','retirado')),
  nota text,                                 -- lo que el equipo le dice al autor
  revisado_por uuid references perfiles(id) on delete set null,
  creado timestamptz default now(),
  actualizado timestamptz default now(),
  publicado timestamptz
);
create index if not exists articulos_publicados on articulos (estado, publicado desc);
create index if not exists articulos_autor on articulos (autor_id, actualizado desc);
alter table articulos enable row level security;
