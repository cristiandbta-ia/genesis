-- Revista de Genesis (dic 2026): artículos de la redacción con revisión del equipo y postulaciones de «Promociona tu juego».
-- Aplicada el 16 dic 2026 con el sí de Cristian (migración revista_articulos_y_promociones). Se puede volver a correr sin romper nada.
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

-- «Promociona tu juego» (dic 2026): un colega postula su videojuego externo; el equipo lo acepta y le da fechas
-- (4 semanas). Solo enlaces https que da el colega. Solo el servidor lee y escribe.
create table if not exists promociones (
  id bigint generated always as identity primary key,
  usuario_id uuid not null references perfiles(id) on delete cascade,
  juego text not null check (char_length(juego) between 2 and 80),
  estudio text not null check (char_length(estudio) between 2 and 80),
  tienda text not null check (tienda like 'https://%'),
  datos jsonb not null default '{}',        -- país, género, plataformas, etapa, precio, tráiler, kit de prensa, descripción, edad, copia, permisos
  estado text not null default 'revision' check (estado in ('revision','aceptada','rechazada','terminada')),
  nota text,
  inicio date,
  fin date,
  resena text,                              -- dirección de su reseña en la revista, si ya hay
  revisado_por uuid references perfiles(id) on delete set null,
  creado timestamptz default now(),
  actualizado timestamptz default now()
);
create index if not exists promociones_activas on promociones (estado, inicio, fin);
create index if not exists promociones_usuario on promociones (usuario_id, creado desc);
alter table promociones enable row level security;
