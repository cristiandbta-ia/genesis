-- Genesis · esquema de la fase 1 para Supabase (Postgres).
-- Se puede aplicar varias veces sin romper nada (todo es «if not exists» o se reemplaza).
-- Reglas: lo que da estatus (monedas, moneda dorada, Gran Tabla) solo lo escribe el servidor.

create table if not exists perfiles (
  id uuid primary key references auth.users on delete cascade,
  tipo text not null check (tipo in ('adulto','nino')),
  padre_id uuid references perfiles(id) on delete cascade,  -- solo para niños
  nombre_visible text not null,                              -- en niños, armado de una lista (sin texto libre)
  pais text,
  zona_horaria text default 'America/Mexico_City',
  creado timestamptz default now(),
  check (tipo = 'adulto' or padre_id is not null)
);

create table if not exists monedas (
  usuario_id uuid primary key references perfiles(id) on delete cascade,
  saldo int not null default 70 check (saldo >= 0),
  semana_recarga date not null default current_date,
  ultima_dorada date
);

create table if not exists retos (
  id bigint generated always as identity primary key,
  usuario_id uuid references perfiles(id) on delete set null,
  nombre_visible text,
  juego text not null,
  fecha date not null,
  semilla bigint not null,
  puntos int not null,
  pasos int not null,
  entradas jsonb not null,          -- la repetición: acciones, no video
  valido boolean not null default false,
  creado timestamptz default now()
);
-- Una moneda dorada al día por cuenta, en la máquina que elija (dic 2026: antes era una por máquina del día).
drop index if exists retos_uno_por_dia;
create unique index if not exists retos_una_dorada_al_dia on retos (usuario_id, fecha) where usuario_id is not null;
create index if not exists retos_tabla on retos (juego, fecha, puntos desc) where valido;

create table if not exists anuncios_config (
  id int primary key default 1 check (id = 1),
  activo boolean not null default true,
  proveedor text not null default 'casa',
  cada_partidas int not null default 5,
  banner boolean not null default true
);
insert into anuncios_config (id) values (1) on conflict do nothing;

alter table perfiles enable row level security;
alter table monedas enable row level security;
alter table retos enable row level security;
alter table anuncios_config enable row level security;

-- Cada quien ve su perfil; el adulto ve a sus niños.
drop policy if exists perfiles_leer on perfiles;
create policy perfiles_leer on perfiles for select using (id = auth.uid() or padre_id = auth.uid());
-- Cada quien lee su saldo; nadie lo escribe desde el teléfono (solo el servidor).
drop policy if exists monedas_leer on monedas;
create policy monedas_leer on monedas for select using (usuario_id = auth.uid() or usuario_id in (select id from perfiles where padre_id = auth.uid()));
-- La Gran Tabla es pública para lectura; escribir retos es solo del servidor.
drop policy if exists retos_leer on retos;
create policy retos_leer on retos for select using (valido);
drop policy if exists anuncios_leer on anuncios_config;
create policy anuncios_leer on anuncios_config for select using (true);

-- Marcas de la semana: la mejor partida libre (o reto) de cada cuenta en cada máquina.
create table if not exists marcas (
  id bigint generated always as identity primary key,
  usuario_id uuid not null references perfiles(id) on delete cascade,
  nombre_visible text,
  juego text not null,
  semana date not null,             -- lunes de la semana (hora de Ciudad de México)
  semilla bigint not null,
  puntos int not null,
  pasos int not null,
  entradas jsonb not null,          -- la repetición: acciones, no video
  creado timestamptz default now(),
  unique (usuario_id, juego, semana)
);
create index if not exists marcas_tabla on marcas (juego, semana, puntos desc);
alter table marcas enable row level security;
drop policy if exists marcas_leer on marcas;
create policy marcas_leer on marcas for select using (true);

-- Versión de las reglas con que se jugó cada partida (dic 2026). Las de antes son la versión 1.
alter table retos add column if not exists version int not null default 1;
alter table marcas add column if not exists version int not null default 1;
-- Fichas pasó a llamarse Carrera (dic 2026): las partidas guardadas conservan su versión 1.
update retos set juego = 'carrera' where juego = 'fichas';
update marcas set juego = 'carrera' where juego = 'fichas';

-- Progreso de cada cuenta (dic 2026): experiencia, nivel e insignias. Solo el servidor lo escribe.
create table if not exists progreso (
  usuario_id uuid primary key references perfiles(id) on delete cascade,
  xp int not null default 0,
  nivel int not null default 1,
  estado jsonb not null default '{}'::jsonb,   -- insignias ganadas, rachas y contadores
  actualizado timestamptz default now()
);
create index if not exists progreso_xp on progreso (xp desc);
alter table progreso enable row level security;

-- Vistas de las repeticiones de la Gran Tabla: una por persona y partida; 1 XP al dueño, pagada la semana siguiente.
create table if not exists vistas (
  id bigint generated always as identity primary key,
  de text not null,                 -- 'marcas' o 'retos'
  partida_id bigint not null,
  duenio uuid not null references perfiles(id) on delete cascade,
  visitante text not null,
  semana date not null,
  pagada boolean not null default false,
  creado timestamptz default now(),
  unique (de, partida_id, visitante)
);
alter table vistas enable row level security;

-- Premios semanales por lugar en cada máquina (fase 2).
create table if not exists premios_semana (
  semana date not null,
  juego text not null,
  usuario_id uuid not null references perfiles(id) on delete cascade,
  lugar int not null,
  xp int not null,
  creado timestamptz default now(),
  primary key (semana, juego, usuario_id)
);
alter table premios_semana enable row level security;
-- Mercado, Biblioteca, Creadores y premios semanales (dic 2026).
-- Equipo de Genesis: quienes revisan y aprueban lo que postulan los creadores.
create table if not exists equipo (
  usuario_id uuid primary key references perfiles(id) on delete cascade,
  creado timestamptz default now()
);
-- Creadores: datos públicos de su perfil de creador. Sin datos sensibles (ni nombre legal, ni dirección, ni datos bancarios).
create table if not exists creadores (
  usuario_id uuid primary key references perfiles(id) on delete cascade,
  nombre text not null,                       -- nombre público de creador
  tipos text[] not null default '{}',          -- libros, juegos, arte
  descripcion text,
  pais text,
  portafolio text,                             -- enlace opcional
  acepto_reglas timestamptz not null,
  regalias numeric(12,2) not null default 0,   -- monedas ganadas por ventas (80 %)
  fama int not null default 0,
  creado timestamptz default now()
);
-- Lo que un creador manda a revisión: libro, juego o arte.
create table if not exists postulaciones (
  id bigint generated always as identity primary key,
  creador_id uuid not null references creadores(usuario_id) on delete cascade,
  tipo text not null check (tipo in ('libro','juego','arte')),
  titulo text not null,
  descripcion text,
  edad text,
  precio_sugerido int check (precio_sugerido is null or precio_sugerido >= 0),
  con_ia boolean not null default false,
  archivo text,                                -- ruta en el almacén «obras»
  portada text,
  enlace text,
  estado text not null default 'revision' check (estado in ('subiendo','revision','aprobada','rechazada')),
  nota text,
  creado timestamptz default now(),
  revisado timestamptz
);
-- Libros publicados en la Biblioteca, ligados a la cuenta de su autor desde el inicio.
create table if not exists libros (
  id bigint generated always as identity primary key,
  postulacion_id bigint references postulaciones(id) on delete set null,
  autor_id uuid not null references perfiles(id) on delete cascade,
  titulo text not null,
  descripcion text,
  edad text,
  precio int not null check (precio >= 0),
  archivo text not null,
  portada text,
  lectores int not null default 0,
  publicado boolean not null default true,
  creado timestamptz default now()
);
create table if not exists compras_libros (
  usuario_id uuid not null references perfiles(id) on delete cascade,
  libro_id bigint not null references libros(id) on delete cascade,
  precio int not null,
  creado timestamptz default now(),
  leido timestamptz,
  terminado timestamptz,
  primary key (usuario_id, libro_id)
);
-- Monedas doradas extra (premio del 1er lugar semanal): se usan cuando ya usaste la del día.
alter table monedas add column if not exists doradas_extra int not null default 0;
drop index if exists retos_una_dorada_al_dia;
create unique index if not exists retos_una_dorada_por_maquina on retos (usuario_id, fecha, juego) where usuario_id is not null;

alter table equipo enable row level security;
alter table creadores enable row level security;
alter table postulaciones enable row level security;
alter table libros enable row level security;
alter table compras_libros enable row level security;
drop policy if exists libros_leer on libros;
create policy libros_leer on libros for select using (publicado);

-- Almacén privado de obras (archivos de libros, arte y juegos). Solo el servidor da enlaces temporales.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('obras', 'obras', false, 52428800, array['application/pdf','image/png','image/jpeg','image/webp','application/zip','application/epub+zip'])
on conflict (id) do nothing;

-- Códigos promocionales (dic 2026): bienvenida, editorial, comunidad (redes) y premios canjeables.
create table if not exists codigos (
  codigo text primary key check (codigo = upper(codigo) and length(codigo) between 4 and 24),
  tipo text not null check (tipo in ('bienvenida','editorial','comunidad','premio')),
  descripcion text,
  monedas int not null default 0 check (monedas between 0 and 500),
  xp int not null default 0 check (xp between 0 and 2000),
  doradas int not null default 0 check (doradas between 0 and 5),
  usos_max int,
  usos int not null default 0,
  vence timestamptz,
  activo boolean not null default true,
  creado_por uuid references perfiles(id) on delete set null,
  creado timestamptz default now()
);
create table if not exists canjes (
  codigo text not null references codigos(codigo) on delete cascade,
  usuario_id uuid not null references perfiles(id) on delete cascade,
  creado timestamptz default now(),
  primary key (codigo, usuario_id)
);
alter table codigos enable row level security;
alter table canjes enable row level security;

-- Temporadas de la moneda dorada (dic 2026): el equipo decide cuándo cierra cada una.
create table if not exists temporadas (
  id int generated always as identity primary key,
  nombre text not null,
  inicio date not null,
  fin date,
  cerrada boolean not null default false,
  creado timestamptz default now()
);
insert into temporadas (nombre, inicio) select 'Temporada 1', '2026-12-01' where not exists (select 1 from temporadas);
create table if not exists premios_temporada (
  temporada int not null references temporadas(id) on delete cascade,
  juego text not null,
  usuario_id uuid not null references perfiles(id) on delete cascade,
  lugar int not null,
  monedas int not null default 0,
  xp int not null default 0,
  doradas int not null default 0,
  creado timestamptz default now(),
  primary key (temporada, juego, usuario_id)
);
-- Monedas guardadas: las que ganas (premios, códigos) no se borran el lunes.
alter table monedas add column if not exists banco int not null default 0;
alter table temporadas enable row level security;
alter table premios_temporada enable row level security;
drop policy if exists temporadas_leer on temporadas;
create policy temporadas_leer on temporadas for select using (true);

-- Diamantes (dic 2026): moneda de creadores. Solo se ven en Perfil > Creadores.
alter table creadores add column if not exists diamantes int not null default 0;
alter table codigos add column if not exists diamantes int not null default 0;
alter table codigos drop constraint if exists codigos_diamantes_rango;
alter table codigos add constraint codigos_diamantes_rango check (diamantes between 0 and 10);

-- Títulos de cuentas (dic 2026): fundador, asociado, interno, PRO, colega, administrador. Élite (C, B, A, S) llega sola.
-- Solo un fundador los asigna (api/creadores.js, acción «titulo»). admin = acceso a la lista de cuentas y al panel del equipo.
create table if not exists titulos (
  usuario_id uuid primary key references perfiles(id) on delete cascade,
  titulo text check (titulo in ('fundador','asociado','interno','pro','colega','administrador')),
  admin boolean not null default false,
  elite text check (elite in ('C','B','A','S')),
  asignado_por uuid references perfiles(id) on delete set null,
  actualizado timestamptz default now()
);
alter table titulos enable row level security;
drop policy if exists titulos_leer on titulos;
create policy titulos_leer on titulos for select using (true);
-- Élite y PRO (dic 2026): si la tabla ya existía con «elite» como título.
alter table titulos add column if not exists elite text;
alter table titulos drop constraint if exists titulos_elite_check;
alter table titulos add constraint titulos_elite_check check (elite in ('C','B','A','S'));
alter table titulos drop constraint if exists titulos_titulo_check;
alter table titulos add constraint titulos_titulo_check check (titulo in ('fundador','asociado','interno','pro','colega','administrador'));

-- Errores que reportan los jugadores (dic 2026): dónde pasó y qué pasó. Los ven los administradores en Perfil › Equipo.
create table if not exists reportes (
  id bigint generated always as identity primary key,
  usuario_id uuid references perfiles(id) on delete set null,
  juego text not null,
  texto text not null check (char_length(texto) between 10 and 600),
  version text,
  estado text not null default 'nuevo' check (estado in ('nuevo','revisado')),
  revisado_por uuid references perfiles(id) on delete set null,
  creado timestamptz default now()
);
create index if not exists reportes_estado on reportes (estado, creado desc);
alter table reportes enable row level security;
