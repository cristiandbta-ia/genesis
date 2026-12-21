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
-- Reportes: válido = el equipo confirmó el error (suma 1 punto al rol de QA).
alter table reportes add column if not exists valido boolean;
-- Incubadora (dic 2026): proyectos de juegos por etapas, equipo, votos, Hype, participaciones y reparto de monedas.
-- Monedas con decimales (no se ven): las reparticiones pueden dejar fracciones.
alter table monedas alter column saldo type numeric(14,4), alter column banco type numeric(14,4);

create table if not exists inc_proyectos (
  id bigint generated always as identity primary key,
  creador_id uuid not null references perfiles(id) on delete cascade,
  titulo text not null check (char_length(titulo) between 3 and 60),
  descripcion text not null check (char_length(descripcion) between 10 and 1500),
  etapa text not null default 'idea' check (etapa in ('idea','prototipo','produccion','demo','qa','lanzamiento')),
  abierto boolean not null default false,
  inspiracion_tipo text not null default 'ninguna' check (inspiracion_tipo in ('ninguna','interna','externa')),
  inspiracion text,
  plataforma text check (plataforma in ('genesis','externo','exclusivo')),
  plataforma_nombre text,
  fecha_demo date, fecha_lanzamiento date,
  precio_demo numeric(14,4) not null default 0 check (precio_demo >= 0),
  enlace_demo text, demo_hasta date,
  precio_juego numeric(14,4) not null default 0 check (precio_juego >= 0),
  enlace_juego text,
  generado numeric(16,4) not null default 0,
  distribuido numeric(16,4) not null default 0,
  retenido numeric(16,4) not null default 0,
  creado timestamptz default now(),
  actualizado timestamptz default now()
);
create table if not exists inc_equipo (
  proyecto bigint not null references inc_proyectos(id) on delete cascade,
  usuario_id uuid not null references perfiles(id) on delete cascade,
  rol text,
  pct numeric(9,4) not null default 0 check (pct >= 0 and pct <= 75),
  primary key (proyecto, usuario_id)
);
create table if not exists inc_postulaciones (
  proyecto bigint not null references inc_proyectos(id) on delete cascade,
  usuario_id uuid not null references perfiles(id) on delete cascade,
  mensaje text,
  estado text not null default 'pendiente' check (estado in ('pendiente','aceptada','rechazada')),
  creado timestamptz default now(),
  primary key (proyecto, usuario_id)
);
create table if not exists inc_comentarios (
  id bigint generated always as identity primary key,
  proyecto bigint not null references inc_proyectos(id) on delete cascade,
  usuario_id uuid references perfiles(id) on delete set null,
  tipo text not null default 'comentario' check (tipo in ('comentario','mejora','bug','esbozo','equipo')),
  texto text not null check (char_length(texto) between 2 and 800),
  enlace text,
  etapa text,
  creado timestamptz default now()
);
create table if not exists inc_likes (proyecto bigint not null references inc_proyectos(id) on delete cascade, usuario_id uuid not null references perfiles(id) on delete cascade, primary key (proyecto, usuario_id));
create table if not exists inc_hype (proyecto bigint not null references inc_proyectos(id) on delete cascade, usuario_id uuid not null references perfiles(id) on delete cascade, creado timestamptz default now(), primary key (proyecto, usuario_id));
create table if not exists inc_participaciones (
  proyecto bigint not null references inc_proyectos(id) on delete cascade,
  usuario_id uuid not null references perfiles(id) on delete cascade,
  origen text not null check (origen in ('creador','hype','fundador','compra')),
  pct numeric(9,4) not null default 0 check (pct >= 0),
  primary key (proyecto, usuario_id, origen)
);
create table if not exists inc_ordenes (
  id bigint generated always as identity primary key,
  proyecto bigint not null references inc_proyectos(id) on delete cascade,
  vendedor uuid not null references perfiles(id) on delete cascade,
  pct numeric(9,4) not null check (pct > 0),
  restante numeric(9,4) not null check (restante >= 0),
  precio numeric(14,4) not null check (precio > 0),
  activa boolean not null default true,
  creado timestamptz default now()
);
create table if not exists inc_operaciones (
  id bigint generated always as identity primary key,
  proyecto bigint not null references inc_proyectos(id) on delete cascade,
  orden bigint references inc_ordenes(id) on delete set null,
  vendedor uuid references perfiles(id) on delete set null,
  comprador uuid references perfiles(id) on delete set null,
  pct numeric(9,4) not null, precio numeric(14,4) not null, total numeric(16,4) not null,
  creado timestamptz default now()
);
create table if not exists inc_ganancias (
  proyecto bigint not null references inc_proyectos(id) on delete cascade,
  usuario_id uuid not null references perfiles(id) on delete cascade,
  monto numeric(16,4) not null default 0,
  primary key (proyecto, usuario_id)
);
create table if not exists inc_accesos (
  proyecto bigint not null references inc_proyectos(id) on delete cascade,
  usuario_id uuid not null references perfiles(id) on delete cascade,
  tipo text not null check (tipo in ('demo','juego')),
  creado timestamptz default now(),
  primary key (proyecto, usuario_id, tipo)
);
create table if not exists inc_reclamos (
  id bigint generated always as identity primary key,
  proyecto bigint not null references inc_proyectos(id) on delete cascade,
  usuario_id uuid references perfiles(id) on delete set null,
  texto text not null check (char_length(texto) between 10 and 800),
  estado text not null default 'abierto' check (estado in ('abierto','aceptado','rechazado')),
  resuelto_por uuid references perfiles(id) on delete set null,
  creado timestamptz default now()
);
create index if not exists inc_proyectos_etapa on inc_proyectos (etapa, creado desc);
create index if not exists inc_comentarios_proyecto on inc_comentarios (proyecto, creado);
create index if not exists inc_ordenes_proyecto on inc_ordenes (proyecto) where activa;
do $$ declare t text; begin
  foreach t in array array['inc_proyectos','inc_equipo','inc_postulaciones','inc_comentarios','inc_likes','inc_hype','inc_participaciones','inc_ordenes','inc_operaciones','inc_ganancias','inc_accesos','inc_reclamos'] loop
    execute format('alter table %I enable row level security', t);
  end loop; end $$;

-- Reparte monedas que generó un juego entre quienes tienen participaciones (al banco, con decimales).
-- Mientras haya un reclamo de autoría abierto, la parte de los creadores queda retenida.
create or replace function inc_reparto(p_proyecto bigint, p_monto numeric) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r record; parte numeric; dado numeric := 0; ret numeric := 0; reclamo boolean;
begin
  if p_monto is null or p_monto <= 0 then return jsonb_build_object('repartido', 0, 'retenido', 0); end if;
  perform 1 from inc_proyectos where id = p_proyecto for update;
  if not found then raise exception 'proyecto'; end if;
  select exists(select 1 from inc_reclamos where proyecto = p_proyecto and estado = 'abierto') into reclamo;
  for r in select usuario_id, origen, pct from inc_participaciones where proyecto = p_proyecto and pct > 0 loop
    parte := round(p_monto * r.pct / 100, 4);
    continue when parte <= 0;
    if r.origen = 'creador' and reclamo then ret := ret + parte; continue; end if;
    insert into monedas (usuario_id, saldo, banco, semana_recarga) values (r.usuario_id, 0, parte, '2000-01-03')
      on conflict (usuario_id) do update set banco = monedas.banco + excluded.banco;
    insert into inc_ganancias (proyecto, usuario_id, monto) values (p_proyecto, r.usuario_id, parte)
      on conflict (proyecto, usuario_id) do update set monto = inc_ganancias.monto + excluded.monto;
    dado := dado + parte;
  end loop;
  update inc_proyectos set generado = generado + p_monto, distribuido = distribuido + dado, retenido = retenido + ret, actualizado = now() where id = p_proyecto;
  return jsonb_build_object('repartido', dado, 'retenido', ret);
end $$;

-- Hype: uno por jugador, solo en producción. El 10 % de los jugadores Beta se reparte en partes iguales.
create or replace function inc_dar_hype(p_proyecto bigint, p_usuario uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare n int; e text;
begin
  select etapa into e from inc_proyectos where id = p_proyecto for update;
  if e is null then raise exception 'proyecto'; end if;
  if e <> 'produccion' then raise exception 'etapa'; end if;
  insert into inc_hype (proyecto, usuario_id) values (p_proyecto, p_usuario);
  select count(*) into n from inc_hype where proyecto = p_proyecto;
  delete from inc_participaciones where proyecto = p_proyecto and origen = 'hype';
  insert into inc_participaciones (proyecto, usuario_id, origen, pct)
    select p_proyecto, usuario_id, 'hype', round(10.0 / n, 4) from inc_hype where proyecto = p_proyecto;
  return jsonb_build_object('hypes', n);
end $$;

-- Compra de participaciones de una orden de venta. El comprador ya pagó (monedas básicas); el vendedor recibe al banco.
create or replace function inc_comprar(p_orden bigint, p_comprador uuid, p_pct numeric) returns jsonb
language plpgsql security definer set search_path = public as $$
declare o record; total numeric; tiene numeric; falta numeric; r record; quita numeric;
begin
  select * into o from inc_ordenes where id = p_orden for update;
  if o.id is null or not o.activa then raise exception 'orden'; end if;
  if o.vendedor = p_comprador then raise exception 'propia'; end if;
  if p_pct is null or p_pct <= 0 or p_pct > o.restante then raise exception 'cantidad'; end if;
  perform 1 from inc_proyectos where id = o.proyecto and etapa in ('qa','lanzamiento') for update;
  if not found then raise exception 'etapa'; end if;
  select coalesce(sum(pct), 0) into tiene from inc_participaciones where proyecto = o.proyecto and usuario_id = o.vendedor;
  if tiene < p_pct then raise exception 'sin participaciones'; end if;
  total := round(p_pct * o.precio, 4); falta := p_pct;
  for r in select origen, pct from inc_participaciones where proyecto = o.proyecto and usuario_id = o.vendedor and pct > 0
           order by case origen when 'compra' then 1 when 'hype' then 2 when 'fundador' then 3 else 4 end loop
    exit when falta <= 0;
    quita := least(r.pct, falta);
    update inc_participaciones set pct = pct - quita where proyecto = o.proyecto and usuario_id = o.vendedor and origen = r.origen;
    falta := falta - quita;
  end loop;
  insert into inc_participaciones (proyecto, usuario_id, origen, pct) values (o.proyecto, p_comprador, 'compra', p_pct)
    on conflict (proyecto, usuario_id, origen) do update set pct = inc_participaciones.pct + excluded.pct;
  update inc_ordenes set restante = restante - p_pct, activa = (restante - p_pct) > 0 where id = p_orden;
  insert into monedas (usuario_id, saldo, banco, semana_recarga) values (o.vendedor, 0, total, '2000-01-03')
    on conflict (usuario_id) do update set banco = monedas.banco + excluded.banco;
  insert into inc_operaciones (proyecto, orden, vendedor, comprador, pct, precio, total) values (o.proyecto, p_orden, o.vendedor, p_comprador, p_pct, o.precio, total);
  return jsonb_build_object('total', total, 'proyecto', o.proyecto);
end $$;

-- Libera lo retenido a los creadores cuando no queda ningún reclamo abierto.
create or replace function inc_liberar(p_proyecto bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare monto numeric; tot numeric; r record; parte numeric; dado numeric := 0;
begin
  select retenido into monto from inc_proyectos where id = p_proyecto for update;
  if monto is null or monto <= 0 then return jsonb_build_object('liberado', 0); end if;
  if exists(select 1 from inc_reclamos where proyecto = p_proyecto and estado = 'abierto') then raise exception 'reclamo'; end if;
  select coalesce(sum(pct), 0) into tot from inc_participaciones where proyecto = p_proyecto and origen = 'creador' and pct > 0;
  if tot <= 0 then return jsonb_build_object('liberado', 0); end if;
  for r in select usuario_id, pct from inc_participaciones where proyecto = p_proyecto and origen = 'creador' and pct > 0 loop
    parte := round(monto * r.pct / tot, 4);
    continue when parte <= 0;
    insert into monedas (usuario_id, saldo, banco, semana_recarga) values (r.usuario_id, 0, parte, '2000-01-03')
      on conflict (usuario_id) do update set banco = monedas.banco + excluded.banco;
    insert into inc_ganancias (proyecto, usuario_id, monto) values (p_proyecto, r.usuario_id, parte)
      on conflict (proyecto, usuario_id) do update set monto = inc_ganancias.monto + excluded.monto;
    dado := dado + parte;
  end loop;
  update inc_proyectos set retenido = greatest(0, retenido - dado), distribuido = distribuido + dado, actualizado = now() where id = p_proyecto;
  return jsonb_build_object('liberado', dado);
end $$;

revoke execute on function inc_reparto(bigint, numeric), inc_dar_hype(bigint, uuid), inc_comprar(bigint, uuid, numeric), inc_liberar(bigint) from public, anon, authenticated;
grant execute on function inc_reparto(bigint, numeric), inc_dar_hype(bigint, uuid), inc_comprar(bigint, uuid, numeric), inc_liberar(bigint) to service_role;
-- Incubadora: inicio de proyecto completo, imágenes, novedades, postulaciones con rol y wishlist.
alter table inc_proyectos add column if not exists resumen text check (char_length(resumen) <= 160);
alter table inc_proyectos add column if not exists genero text;
alter table inc_proyectos add column if not exists portada text;
alter table inc_proyectos add column if not exists buscamos text;
alter table inc_comentarios add column if not exists imagen text;
alter table inc_comentarios drop constraint if exists inc_comentarios_tipo_check;
alter table inc_comentarios add constraint inc_comentarios_tipo_check check (tipo in ('comentario','mejora','bug','esbozo','equipo','novedad'));
alter table inc_postulaciones add column if not exists rol text;
create table if not exists inc_wishlist (
  proyecto bigint not null references inc_proyectos(id) on delete cascade,
  usuario_id uuid not null references perfiles(id) on delete cascade,
  creado timestamptz default now(),
  primary key (proyecto, usuario_id)
);
alter table inc_wishlist enable row level security;
-- Perfil público (dic 2026): intereses de una lista fija y una frase corta; reportes de conducta (a quién);
-- fans (quién sigue a quién) y publicaciones cortas en el perfil.
alter table perfiles add column if not exists intereses text[] not null default '{}';
alter table perfiles add column if not exists bio text check (bio is null or char_length(bio) <= 160);
alter table reportes add column if not exists sobre uuid references perfiles(id) on delete set null;
create index if not exists reportes_sobre on reportes (sobre) where sobre is not null;
create table if not exists seguidores (
  seguidor uuid not null references perfiles(id) on delete cascade,
  seguido uuid not null references perfiles(id) on delete cascade,
  creado timestamptz default now(),
  primary key (seguidor, seguido),
  check (seguidor <> seguido)
);
create index if not exists seguidores_seguido on seguidores (seguido);
alter table seguidores enable row level security;
create table if not exists publicaciones (
  id bigint generated always as identity primary key,
  usuario_id uuid not null references perfiles(id) on delete cascade,
  texto text not null check (char_length(texto) between 2 and 280),
  creado timestamptz default now()
);
create index if not exists publicaciones_usuario on publicaciones (usuario_id, creado desc);
alter table publicaciones enable row level security;
-- Bazar (dic 2026): objetos de los juegos que cualquier cuenta (no de niño) vende y compra en 4 monedas:
-- comunes, doradas, diamantes y BitQuest (BQ). La bolsa interna de Genesis se queda el 2 % de cada venta.
-- Doradas y diamantes pasan a tener decimales ocultos (como las monedas) para que el 2 % sea exacto.
alter table monedas alter column doradas_extra type numeric(14,4) using doradas_extra::numeric;
alter table creadores alter column diamantes type numeric(14,4) using diamantes::numeric;
alter table monedas add column if not exists bq numeric(20,8) not null default 0 check (bq >= 0);
-- Bolsa interna de Genesis: empieza con 0 comunes, 0 doradas, 20 000 diamantes y 0 BQ (los BQ se minan).
create table if not exists bolsa_interna (
  moneda text primary key check (moneda in ('comun','dorada','diamante','bq')),
  cantidad numeric(24,8) not null default 0 check (cantidad >= 0),
  actualizado timestamptz default now()
);
insert into bolsa_interna (moneda, cantidad) values ('comun', 0), ('dorada', 0), ('diamante', 20000), ('bq', 0) on conflict (moneda) do nothing;
create table if not exists bolsa_movimientos (
  id bigint generated always as identity primary key,
  moneda text not null check (moneda in ('comun','dorada','diamante','bq')),
  cantidad numeric(24,8) not null,
  motivo text not null,
  creado timestamptz default now()
);
alter table bolsa_interna enable row level security;
alter table bolsa_movimientos enable row level security;
-- Catálogo de objetos (se crearán con el crafteo de cada juego), inventario de cada cuenta, ventas y operaciones.
create table if not exists objetos (
  id text primary key,
  juego text not null,
  nombre text not null check (char_length(nombre) between 2 and 40),
  rareza text not null default 'comun' check (rareza in ('comun','poco-comun','rara','epica','legendaria','mitica','magnifica','especial','unica')),
  descripcion text,
  creado timestamptz default now()
);
create table if not exists inventario (
  id bigint generated always as identity primary key,
  objeto text not null references objetos(id),
  dueno uuid not null references perfiles(id) on delete cascade,
  origen text not null default 'crafteo',
  obtenido timestamptz default now()
);
create index if not exists inventario_dueno on inventario (dueno);
create table if not exists baz_ventas (
  id bigint generated always as identity primary key,
  inventario bigint not null references inventario(id) on delete cascade,
  vendedor uuid not null references perfiles(id) on delete cascade,
  moneda text not null check (moneda in ('comun','dorada','diamante','bq')),
  precio numeric(20,8) not null check (precio > 0),
  activa boolean not null default true,
  creado timestamptz default now()
);
create unique index if not exists baz_ventas_una_activa on baz_ventas (inventario) where activa;
create table if not exists baz_operaciones (
  id bigint generated always as identity primary key,
  venta bigint references baz_ventas(id) on delete set null,
  objeto text references objetos(id),
  vendedor uuid references perfiles(id) on delete set null,
  comprador uuid references perfiles(id) on delete set null,
  moneda text not null,
  precio numeric(20,8) not null,
  comision numeric(20,8) not null,
  creado timestamptz default now()
);
alter table objetos enable row level security;
alter table inventario enable row level security;
alter table baz_ventas enable row level security;
alter table baz_operaciones enable row level security;

-- Suma a la bolsa interna (comisiones, monedas gastadas en máquinas de Genesis).
create or replace function bolsa_sumar(p_moneda text, p_cantidad numeric, p_motivo text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_cantidad is null or p_cantidad <= 0 then return; end if;
  update bolsa_interna set cantidad = cantidad + p_cantidad, actualizado = now() where moneda = p_moneda;
  insert into bolsa_movimientos (moneda, cantidad, motivo) values (p_moneda, p_cantidad, p_motivo);
end $$;

-- Compra en el Bazar: cobra al comprador en la moneda de la venta, paga al vendedor el 98 %,
-- el 2 % va a la bolsa interna y el objeto cambia de dueño. Todo o nada.
create or replace function baz_comprar(p_venta bigint, p_comprador uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v record; inv record; precio numeric; comision numeric; neto numeric; m record; c record;
begin
  select * into v from baz_ventas where id = p_venta for update;
  if v.id is null or not v.activa then raise exception 'venta'; end if;
  if v.vendedor = p_comprador then raise exception 'propia'; end if;
  select * into inv from inventario where id = v.inventario for update;
  if inv.id is null or inv.dueno <> v.vendedor then raise exception 'objeto'; end if;
  precio := v.precio; comision := round(precio * 0.02, 8); neto := precio - comision;
  if v.moneda = 'comun' then
    select * into m from monedas where usuario_id = p_comprador for update;
    if m.usuario_id is null or m.saldo + m.banco < precio then raise exception 'fondos'; end if;
    update monedas set saldo = saldo - least(saldo, precio), banco = banco - (precio - least(saldo, precio)) where usuario_id = p_comprador;
    insert into monedas (usuario_id, saldo, banco, semana_recarga) values (v.vendedor, 0, neto, '2000-01-03')
      on conflict (usuario_id) do update set banco = monedas.banco + excluded.banco;
  elsif v.moneda = 'dorada' then
    select * into m from monedas where usuario_id = p_comprador for update;
    if m.usuario_id is null or m.doradas_extra < precio then raise exception 'fondos'; end if;
    update monedas set doradas_extra = doradas_extra - precio where usuario_id = p_comprador;
    insert into monedas (usuario_id, saldo, banco, semana_recarga, doradas_extra) values (v.vendedor, 0, 0, '2000-01-03', neto)
      on conflict (usuario_id) do update set doradas_extra = monedas.doradas_extra + excluded.doradas_extra;
  elsif v.moneda = 'diamante' then
    select * into c from creadores where usuario_id = p_comprador for update;
    if c.usuario_id is null or c.diamantes < precio then raise exception 'fondos'; end if;
    perform 1 from creadores where usuario_id = v.vendedor for update;
    if not found then raise exception 'vendedor'; end if;
    update creadores set diamantes = diamantes - precio where usuario_id = p_comprador;
    update creadores set diamantes = diamantes + neto where usuario_id = v.vendedor;
  elsif v.moneda = 'bq' then
    select * into m from monedas where usuario_id = p_comprador for update;
    if m.usuario_id is null or m.bq < precio then raise exception 'fondos'; end if;
    update monedas set bq = bq - precio where usuario_id = p_comprador;
    insert into monedas (usuario_id, saldo, banco, semana_recarga, bq) values (v.vendedor, 0, 0, '2000-01-03', neto)
      on conflict (usuario_id) do update set bq = monedas.bq + excluded.bq;
  else raise exception 'moneda'; end if;
  perform bolsa_sumar(v.moneda, comision, 'comision bazar');
  update inventario set dueno = p_comprador where id = inv.id;
  update baz_ventas set activa = false where id = v.id;
  insert into baz_operaciones (venta, objeto, vendedor, comprador, moneda, precio, comision) values (v.id, inv.objeto, v.vendedor, p_comprador, v.moneda, precio, comision);
  return jsonb_build_object('precio', precio, 'comision', comision, 'moneda', v.moneda, 'objeto', inv.objeto);
end $$;

revoke execute on function bolsa_sumar(text, numeric, text), baz_comprar(bigint, uuid) from public, anon, authenticated;
grant execute on function bolsa_sumar(text, numeric, text), baz_comprar(bigint, uuid) to service_role;

-- ===== Temporada: cierre programado (migración bitquest_y_cierre_temporada) =====
-- Cerrar temporada en dos pasos: se programa (con confirmación), se cierra sola a la semana y se puede revertir.
alter table temporadas add column if not exists cierre_pedido timestamptz;
alter table temporadas add column if not exists cierre_oficial timestamptz;
alter table temporadas add column if not exists cierre_corte date;
alter table temporadas add column if not exists cierre_nombre text;
alter table temporadas add column if not exists cierre_por uuid;

-- ===== BitQuest =====
-- BitQuest (BQ): cadena de bloques simulada de Genesis. Moneda interna de juego, sin valor en dinero.
-- Todo se valida en la base: la prueba de trabajo, el enlace entre bloques, las recompensas y el suministro.
-- Las reglas viven en bq_reglas y no se pueden cambiar (un disparador bloquea cualquier cambio).

create table if not exists bq_reglas (
  clave text primary key,
  valor numeric not null,
  descripcion text not null
);
insert into bq_reglas (clave, valor, descripcion) values
  ('suministro_max', 1000000, 'BQ que pueden existir en total. Ningún bloque emite más allá.'),
  ('halving', 20000, 'Cada tantos bloques la recompensa se divide entre 2.'),
  ('ceros_d1', 3, 'D1: el hash debe empezar con 3 ceros (unos 4 mil intentos).'),
  ('ceros_d2', 4, 'D2: 4 ceros (unos 65 mil intentos).'),
  ('ceros_d3', 5, 'D3: 5 ceros (alrededor de 1 millón de intentos).'),
  ('ceros_d4', 6, 'D4: 6 ceros (alrededor de 17 millones de intentos).'),
  ('ceros_d5', 7, 'D5: 7 ceros (alrededor de 268 millones de intentos).'),
  ('pago_d1', 2, 'Recompensa base de un bloque D1.'),
  ('pago_d2', 6, 'Recompensa base de un bloque D2.'),
  ('pago_d3', 12.5, 'Recompensa base de un bloque D3.'),
  ('pago_d4', 30, 'Recompensa base de un bloque D4.'),
  ('pago_d5', 250, 'Recompensa base de un bloque D5.'),
  ('espera_segundos', 20, 'Segundos mínimos entre dos bloques del mismo minero.'),
  ('comision_min', 0.01, 'Comisión mínima de una transacción; se la lleva quien mina el bloque.'),
  ('tx_por_bloque', 8, 'Transacciones máximas por bloque, además de la recompensa.'),
  ('boleto_minutos', 60, 'Minutos que dura un boleto de minado sin usarse.'),
  ('hardware_max', 3, 'Nivel máximo de hardware: cada nivel suma un núcleo minando a la vez.')
on conflict (clave) do nothing;

create or replace function bq_reglas_fijas() returns trigger language plpgsql as $$
begin raise exception 'Las reglas de BitQuest son permanentes'; end $$;
drop trigger if exists bq_reglas_fijas on bq_reglas;
create trigger bq_reglas_fijas before update or delete or truncate on bq_reglas for each statement execute function bq_reglas_fijas();

create or replace function bq_regla(p text) returns numeric language sql stable as $$ select valor from bq_reglas where clave = p $$;

-- Estado de la red (una sola fila).
create table if not exists bq_red (
  id int primary key default 1 check (id = 1),
  altura int not null default 0,
  ultimo_hash text not null,
  emitido numeric(20,8) not null default 0,
  pausada boolean not null default false,
  actualizado timestamptz not null default now()
);

create table if not exists bq_wallets (
  usuario_id uuid primary key references perfiles(id) on delete cascade,
  direccion text not null unique,
  hardware int not null default 0,
  bloques int not null default 0,
  ultimo_bloque timestamptz,
  creado timestamptz not null default now()
);

create table if not exists bq_bloques (
  altura int primary key,
  hash text not null unique,
  hash_previo text not null,
  minero uuid references perfiles(id) on delete set null,
  direccion text not null,
  nivel int not null,
  ceros int not null,
  semilla text not null,
  nonce text not null,
  prueba text not null,
  recompensa numeric(20,8) not null,
  comisiones numeric(20,8) not null default 0,
  txs_texto text not null default '',
  n_txs int not null default 0,
  creado timestamptz not null default now()
);

create table if not exists bq_tx (
  id bigserial primary key,
  de uuid not null references perfiles(id) on delete cascade,
  para uuid not null references perfiles(id) on delete cascade,
  de_dir text not null,
  para_dir text not null,
  monto numeric(20,8) not null check (monto > 0),
  comision numeric(20,8) not null,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'confirmada', 'cancelada')),
  bloque int references bq_bloques(altura),
  creado timestamptz not null default now(),
  confirmado timestamptz
);
create index if not exists bq_tx_de on bq_tx (de, creado desc);
create index if not exists bq_tx_para on bq_tx (para, creado desc);
create index if not exists bq_tx_pend on bq_tx (estado, comision desc, id) where estado = 'pendiente';

create table if not exists bq_boletos (
  id bigserial primary key,
  usuario_id uuid not null references perfiles(id) on delete cascade,
  semilla text not null,
  nivel int not null,
  ceros int not null,
  usado boolean not null default false,
  creado timestamptz not null default now()
);
create index if not exists bq_boletos_usuario on bq_boletos (usuario_id, creado desc);

create table if not exists bq_auditoria (
  id bigserial primary key,
  evento text not null,
  usuario_id uuid,
  detalle jsonb not null default '{}'::jsonb,
  creado timestamptz not null default now()
);
create index if not exists bq_auditoria_creado on bq_auditoria (creado desc);

alter table bq_reglas enable row level security;
alter table bq_red enable row level security;
alter table bq_wallets enable row level security;
alter table bq_bloques enable row level security;
alter table bq_tx enable row level security;
alter table bq_boletos enable row level security;
alter table bq_auditoria enable row level security;

create or replace function bq_sha(t text) returns text language sql immutable as $$ select encode(extensions.digest(t, 'sha256'), 'hex') $$;

-- Hash de un bloque: enlaza la altura, el hash anterior, las transacciones, el minero y su prueba de trabajo.
create or replace function bq_hash_bloque(p_altura int, p_previo text, p_txs text, p_dir text, p_ceros int, p_semilla text, p_nonce text, p_prueba text, p_recompensa numeric)
returns text language sql immutable as $$
  select bq_sha(p_altura || '|' || p_previo || '|' || p_txs || '|' || p_dir || '|' || p_ceros || '|' || p_semilla || '|' || p_nonce || '|' || p_prueba || '|' || trim(to_char(p_recompensa, 'FM999999990.00000000')))
$$;

-- Bloque génesis.
insert into bq_bloques (altura, hash, hash_previo, minero, direccion, nivel, ceros, semilla, nonce, prueba, recompensa)
select 0, bq_hash_bloque(0, repeat('0', 64), '', 'GENESIS', 0, 'bitquest', '0', repeat('0', 64), 0), repeat('0', 64), null, 'GENESIS', 0, 0, 'bitquest', '0', repeat('0', 64), 0
where not exists (select 1 from bq_bloques where altura = 0);
insert into bq_red (id, altura, ultimo_hash) select 1, 0, hash from bq_bloques where altura = 0 on conflict (id) do nothing;

create or replace function bq_direccion(p uuid) returns text language sql immutable as $$
  select 'BQ' || upper(substr(bq_sha('genesis-bq:' || p::text), 1, 24))
$$;

create or replace function bq_wallet(p_usuario uuid) returns bq_wallets
language plpgsql security definer set search_path = public as $$
declare w bq_wallets;
begin
  select * into w from bq_wallets where usuario_id = p_usuario;
  if w.usuario_id is null then
    insert into bq_wallets (usuario_id, direccion) values (p_usuario, bq_direccion(p_usuario)) on conflict do nothing;
    select * into w from bq_wallets where usuario_id = p_usuario;
    insert into bq_auditoria (evento, usuario_id, detalle) values ('wallet', p_usuario, jsonb_build_object('direccion', w.direccion));
  end if;
  return w;
end $$;

-- Recompensa de un bloque a cierta altura y nivel: pago base / 2^(halvings), sin pasar del suministro.
create or replace function bq_recompensa(p_altura int, p_nivel int, p_emitido numeric) returns numeric language sql stable as $$
  select greatest(0, least(
    round(bq_regla('pago_d' || p_nivel) / power(2, floor(p_altura / bq_regla('halving'))), 8),
    bq_regla('suministro_max') - p_emitido))
$$;

-- Boleto de minado: una semilla al azar para buscar un nonce. Uno activo por minero.
create or replace function bq_boleto(p_usuario uuid, p_nivel int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare w bq_wallets; r bq_red; espera numeric; s text; b bq_boletos;
begin
  if p_nivel not between 1 and 5 then raise exception 'nivel'; end if;
  select * into r from bq_red where id = 1;
  if r.pausada then raise exception 'pausada'; end if;
  w := bq_wallet(p_usuario);
  espera := bq_regla('espera_segundos') - extract(epoch from (now() - coalesce(w.ultimo_bloque, now() - interval '1 day')));
  if espera > 0 then raise exception 'espera:%', ceil(espera); end if;
  delete from bq_boletos where usuario_id = p_usuario;
  s := encode(extensions.gen_random_bytes(16), 'hex');
  insert into bq_boletos (usuario_id, semilla, nivel, ceros) values (p_usuario, s, p_nivel, bq_regla('ceros_d' || p_nivel)::int) returning * into b;
  return jsonb_build_object('boleto', b.id, 'semilla', b.semilla, 'nivel', b.nivel, 'ceros', b.ceros, 'direccion', w.direccion,
    'recompensa', bq_recompensa(r.altura + 1, p_nivel, r.emitido));
end $$;

-- Minar: verifica la prueba de trabajo del boleto y agrega el bloque a la cadena con hasta 8 transacciones.
create or replace function bq_minar(p_usuario uuid, p_boleto bigint, p_nonce text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r bq_red; b bq_boletos; w bq_wallets; prueba text; v_altura int; pago numeric; comis numeric := 0; txs text := ''; n int := 0; h text; t record;
begin
  if p_nonce is null or length(p_nonce) > 20 or p_nonce !~ '^[0-9]+$' then raise exception 'nonce'; end if;
  select * into r from bq_red where id = 1 for update;
  if r.pausada then raise exception 'pausada'; end if;
  select * into b from bq_boletos where id = p_boleto and usuario_id = p_usuario for update;
  if b.id is null or b.usado then raise exception 'boleto'; end if;
  if b.creado < now() - make_interval(mins => bq_regla('boleto_minutos')::int) then raise exception 'vencido'; end if;
  select * into w from bq_wallets where usuario_id = p_usuario for update;
  if w.ultimo_bloque is not null and w.ultimo_bloque > now() - make_interval(secs => bq_regla('espera_segundos')) then raise exception 'espera'; end if;
  prueba := bq_sha(b.semilla || '|' || w.direccion || '|' || b.ceros || '|' || p_nonce);
  if left(prueba, b.ceros) <> repeat('0', b.ceros) then
    insert into bq_auditoria (evento, usuario_id, detalle) values ('prueba-invalida', p_usuario, jsonb_build_object('boleto', b.id, 'nonce', p_nonce));
    raise exception 'prueba';
  end if;
  v_altura := r.altura + 1;
  pago := bq_recompensa(v_altura, b.nivel, r.emitido);
  for t in select * from bq_tx where estado = 'pendiente' order by comision desc, id limit bq_regla('tx_por_bloque')::int for update skip locked loop
    txs := txs || case when n = 0 then '' else ',' end || t.id || ':' || t.de_dir || '>' || t.para_dir || ':' || trim(to_char(t.monto, 'FM999999990.00000000')) || ':' || trim(to_char(t.comision, 'FM999999990.00000000'));
    n := n + 1; comis := comis + t.comision;
    insert into monedas (usuario_id, saldo, banco, semana_recarga, bq) values (t.para, 0, 0, '2000-01-03', t.monto)
      on conflict (usuario_id) do update set bq = monedas.bq + excluded.bq;
  end loop;
  h := bq_hash_bloque(v_altura, r.ultimo_hash, txs, w.direccion, b.ceros, b.semilla, p_nonce, prueba, pago);
  insert into bq_bloques (altura, hash, hash_previo, minero, direccion, nivel, ceros, semilla, nonce, prueba, recompensa, comisiones, txs_texto, n_txs)
    values (v_altura, h, r.ultimo_hash, p_usuario, w.direccion, b.nivel, b.ceros, b.semilla, p_nonce, prueba, pago, comis, txs, n);
  update bq_tx set estado = 'confirmada', bloque = v_altura, confirmado = now()
    where id in (select (split_part(x, ':', 1))::bigint from unnest(string_to_array(nullif(txs, ''), ',')) x);
  insert into monedas (usuario_id, saldo, banco, semana_recarga, bq) values (p_usuario, 0, 0, '2000-01-03', pago + comis)
    on conflict (usuario_id) do update set bq = monedas.bq + excluded.bq;
  update bq_red set altura = v_altura, ultimo_hash = h, emitido = emitido + pago, actualizado = now() where id = 1;
  update bq_wallets set bloques = bloques + 1, ultimo_bloque = now() where usuario_id = p_usuario;
  update bq_boletos set usado = true where id = b.id;
  insert into bq_auditoria (evento, usuario_id, detalle) values ('bloque', p_usuario, jsonb_build_object('altura', v_altura, 'nivel', b.nivel, 'recompensa', pago, 'comisiones', comis, 'txs', n));
  return jsonb_build_object('altura', v_altura, 'hash', h, 'prueba', prueba, 'recompensa', pago, 'comisiones', comis, 'txs', n);
end $$;

-- Enviar BQ: se descuenta al enviar (monto + comisión) y llega cuando alguien mina el bloque que la incluye.
create or replace function bq_enviar(p_de uuid, p_para uuid, p_monto numeric, p_comision numeric) returns jsonb
language plpgsql security definer set search_path = public as $$
declare m record; wd bq_wallets; wp bq_wallets; total numeric; t bq_tx;
begin
  if p_de = p_para then raise exception 'mismo'; end if;
  if p_monto is null or p_monto <= 0 then raise exception 'monto'; end if;
  if p_comision is null or p_comision < bq_regla('comision_min') then raise exception 'comision'; end if;
  total := round(p_monto, 8) + round(p_comision, 8);
  wd := bq_wallet(p_de); wp := bq_wallet(p_para);
  select * into m from monedas where usuario_id = p_de for update;
  if m.usuario_id is null or m.bq < total then raise exception 'fondos'; end if;
  update monedas set bq = bq - total where usuario_id = p_de;
  insert into bq_tx (de, para, de_dir, para_dir, monto, comision) values (p_de, p_para, wd.direccion, wp.direccion, round(p_monto, 8), round(p_comision, 8)) returning * into t;
  insert into bq_auditoria (evento, usuario_id, detalle) values ('tx', p_de, jsonb_build_object('tx', t.id, 'para', wp.direccion, 'monto', t.monto, 'comision', t.comision));
  return jsonb_build_object('tx', t.id, 'monto', t.monto, 'comision', t.comision, 'para', wp.direccion);
end $$;

-- Cancelar una transacción que sigue pendiente: devuelve monto y comisión.
create or replace function bq_cancelar(p_de uuid, p_tx bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare t bq_tx;
begin
  select * into t from bq_tx where id = p_tx and de = p_de for update;
  if t.id is null or t.estado <> 'pendiente' then raise exception 'tx'; end if;
  update bq_tx set estado = 'cancelada' where id = t.id;
  update monedas set bq = bq + t.monto + t.comision where usuario_id = p_de;
  insert into bq_auditoria (evento, usuario_id, detalle) values ('tx-cancelada', p_de, jsonb_build_object('tx', t.id));
  return jsonb_build_object('tx', t.id, 'devuelto', t.monto + t.comision);
end $$;

-- Validar la cadena completa: enlaces, hashes, pruebas de trabajo, alturas seguidas y suministro.
create or replace function bq_validar(p_usuario uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare b record; previo text := null; esperada int := 0; suma numeric := 0; r bq_red; v_error text := null; v_en int := null;
begin
  for b in select * from bq_bloques order by altura loop
    if b.altura <> esperada then v_error := 'Falta un bloque o la altura no sigue'; v_en := b.altura; exit; end if;
    if previo is not null and b.hash_previo <> previo then v_error := 'El hash anterior no coincide'; v_en := b.altura; exit; end if;
    if b.hash <> bq_hash_bloque(b.altura, b.hash_previo, b.txs_texto, b.direccion, b.ceros, b.semilla, b.nonce, b.prueba, b.recompensa) then v_error := 'El hash del bloque no coincide con su contenido'; v_en := b.altura; exit; end if;
    if b.altura > 0 and (b.prueba <> bq_sha(b.semilla || '|' || b.direccion || '|' || b.ceros || '|' || b.nonce) or left(b.prueba, b.ceros) <> repeat('0', b.ceros)) then v_error := 'La prueba de trabajo no es válida'; v_en := b.altura; exit; end if;
    suma := suma + b.recompensa; previo := b.hash; esperada := esperada + 1;
  end loop;
  select * into r from bq_red where id = 1;
  if v_error is null and (r.ultimo_hash <> previo or r.altura <> esperada - 1) then v_error := 'El estado de la red no coincide con el último bloque'; v_en := r.altura; end if;
  if v_error is null and (suma <> r.emitido or suma > bq_regla('suministro_max')) then v_error := 'Las recompensas no suman lo emitido'; end if;
  insert into bq_auditoria (evento, usuario_id, detalle) values ('validacion', p_usuario, jsonb_build_object('ok', v_error is null, 'bloques', esperada, 'error', v_error, 'en', v_en));
  return jsonb_build_object('ok', v_error is null, 'bloques', esperada, 'emitido', suma, 'error', v_error, 'en', v_en);
end $$;

create or replace function bq_pausar(p_usuario uuid, p_pausar boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  update bq_red set pausada = p_pausar, actualizado = now() where id = 1;
  insert into bq_auditoria (evento, usuario_id, detalle) values (case when p_pausar then 'red-pausada' else 'red-reanudada' end, p_usuario, '{}'::jsonb);
  return jsonb_build_object('pausada', p_pausar);
end $$;

revoke execute on function bq_wallet(uuid), bq_boleto(uuid, int), bq_minar(uuid, bigint, text), bq_enviar(uuid, uuid, numeric, numeric), bq_cancelar(uuid, bigint), bq_validar(uuid), bq_pausar(uuid, boolean) from public, anon, authenticated;
grant execute on function bq_wallet(uuid), bq_boleto(uuid, int), bq_minar(uuid, bigint, text), bq_enviar(uuid, uuid, numeric, numeric), bq_cancelar(uuid, bigint), bq_validar(uuid), bq_pausar(uuid, boolean) to service_role;

-- La Bolsa de Genesis: solo el servidor la lee (y la muestra a fundadores).
revoke all on bolsa_interna, bolsa_movimientos from anon, authenticated;

-- Incubadora: estudio y link oficial del juego (16 dic 2026).
alter table inc_proyectos add column if not exists estudio text;
alter table inc_proyectos add column if not exists enlace_oficial text;
-- BitQuest es solo para fundadores: ninguna función bq_ queda abierta a anon ni a authenticated (16 dic 2026).
do $$ declare f record; begin
  for f in select p.oid::regprocedure as firma from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'bq\_%' loop
    execute format('revoke execute on function %s from anon, authenticated, public', f.firma);
    execute format('grant execute on function %s to service_role', f.firma);
  end loop;
end $$;

-- Equipos (competitivos, máximo 4) y clanes (hasta 50). Una cuenta: un equipo y un clan. Solo el servidor los toca.
create table if not exists public.grupos (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('equipo','clan')),
  nombre text not null check (char_length(nombre) between 3 and 24),
  etiqueta text check (etiqueta ~ '^[A-Z0-9]{2,5}$'),
  lider uuid not null references public.perfiles(id) on delete cascade,
  creado timestamptz not null default now()
);
create unique index if not exists grupos_nombre_unico on public.grupos (lower(nombre));
create table if not exists public.grupo_miembros (
  grupo_id uuid not null references public.grupos(id) on delete cascade,
  usuario_id uuid not null references public.perfiles(id) on delete cascade,
  tipo text not null check (tipo in ('equipo','clan')),
  rol text not null default 'miembro' check (rol in ('lider','miembro')),
  unido timestamptz not null default now(),
  primary key (grupo_id, usuario_id),
  constraint grupo_miembros_usuario_id_tipo unique (usuario_id, tipo)
);
create table if not exists public.grupo_solicitudes (
  id bigint generated always as identity primary key,
  grupo_id uuid not null references public.grupos(id) on delete cascade,
  usuario_id uuid not null references public.perfiles(id) on delete cascade,
  tipo text not null check (tipo in ('invitacion','solicitud')),
  de uuid references public.perfiles(id) on delete set null,
  estado text not null default 'pendiente' check (estado in ('pendiente','aceptada','rechazada','cancelada')),
  creado timestamptz not null default now(),
  resuelto timestamptz
);
create unique index if not exists grupo_solicitud_pendiente on public.grupo_solicitudes (grupo_id, usuario_id) where estado = 'pendiente';
create index if not exists grupo_solicitudes_usuario on public.grupo_solicitudes (usuario_id) where estado = 'pendiente';
alter table public.grupos enable row level security;
alter table public.grupo_miembros enable row level security;
alter table public.grupo_solicitudes enable row level security;
revoke all on public.grupos, public.grupo_miembros, public.grupo_solicitudes from anon, authenticated;
-- El cupo se revisa en la base (aunque lleguen dos aceptaciones al mismo tiempo).
create or replace function public.grupo_cupo() returns trigger language plpgsql security definer set search_path = public as $$
declare g record; n int;
begin
  select * into g from public.grupos where id = new.grupo_id for update;
  if g is null then raise exception 'grupo no existe'; end if;
  new.tipo := g.tipo;
  select count(*) into n from public.grupo_miembros where grupo_id = new.grupo_id;
  if n >= (case when g.tipo = 'equipo' then 4 else 50 end) then raise exception 'grupo lleno'; end if;
  return new;
end $$;
drop trigger if exists grupo_cupo on public.grupo_miembros;
create trigger grupo_cupo before insert on public.grupo_miembros for each row execute function public.grupo_cupo();
revoke execute on function public.grupo_cupo() from public, anon, authenticated;

-- Catálogo de juegos de la Comunidad (juegos de afuera): fichas, reseñas con estrellas 1 a 5 y reacciones. Solo el servidor los toca.
create table if not exists public.cat_juegos (
  id bigint generated always as identity primary key,
  autor uuid not null references public.perfiles(id) on delete cascade,
  titulo text not null check (char_length(titulo) between 2 and 60),
  genero text not null default 'Otro',
  descripcion text check (char_length(descripcion) <= 500),
  enlace text not null check (enlace like 'https://%'),
  trailer text check (trailer like 'https://%'),
  creado timestamptz not null default now()
);
create unique index if not exists cat_juegos_titulo on public.cat_juegos (lower(titulo));
create table if not exists public.cat_resenas (
  juego_id bigint not null references public.cat_juegos(id) on delete cascade,
  usuario_id uuid not null references public.perfiles(id) on delete cascade,
  estrellas smallint not null check (estrellas between 1 and 5),
  texto text check (char_length(texto) <= 600),
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now(),
  primary key (juego_id, usuario_id)
);
create table if not exists public.cat_reacciones (
  juego_id bigint not null references public.cat_juegos(id) on delete cascade,
  usuario_id uuid not null references public.perfiles(id) on delete cascade,
  gusta boolean not null default false,
  comprado boolean not null default false,
  primary key (juego_id, usuario_id)
);
alter table public.cat_juegos enable row level security;
alter table public.cat_resenas enable row level security;
alter table public.cat_reacciones enable row level security;
revoke all on public.cat_juegos, public.cat_resenas, public.cat_reacciones from anon, authenticated;
-- ===== Arte y audio a la venta (roles Pegaso y Nigromante) =====
-- Obras de arte (imagen JPG) y audio (MP3) que su autor vende por copias. Solo cuentas desde nivel 16 (lo revisa el servidor).
-- Cada obra aprobada es un objeto del Bazar ('arte-<id>'); cada copia comprada es una fila del inventario.
-- En cada reventa en el Bazar, el autor recibe el 1 % del precio (sale de lo que recibe quien vende).
create table if not exists public.arte_obras (
  id bigint generated always as identity primary key,
  autor uuid not null references public.perfiles(id) on delete cascade,
  tipo text not null check (tipo in ('imagen','audio')),
  nombre text not null check (char_length(nombre) between 2 and 40),
  descripcion text check (char_length(descripcion) <= 300),
  archivo text,
  bytes int,
  duracion int check (duracion is null or duracion between 1 and 300),
  copias int not null check (copias between 1 and 1000),
  vendidas int not null default 0 check (vendidas >= 0),
  moneda text not null check (moneda in ('comun','dorada','diamante','bq')),
  precio numeric(20,8) not null check (precio > 0),
  estado text not null default 'subiendo' check (estado in ('subiendo','revision','aprobada','rechazada','retirada')),
  nota text,
  objeto text references public.objetos(id),
  creado timestamptz not null default now(),
  aprobado timestamptz
);
create index if not exists arte_obras_autor on public.arte_obras (autor);
create index if not exists arte_obras_estado on public.arte_obras (estado);
alter table public.arte_obras enable row level security;
revoke all on public.arte_obras from anon, authenticated;
alter table public.baz_operaciones add column if not exists regalia numeric(20,8) not null default 0;

-- El almacén de obras acepta MP3.
update storage.buckets set allowed_mime_types = array['application/pdf','image/png','image/jpeg','image/webp','application/zip','application/epub+zip','audio/mpeg'] where id = 'obras';

-- Paga a una cuenta en una de las 4 monedas (sin cuenta de creador, los diamantes van a la bolsa).
create or replace function public.arte_pagar(p_usuario uuid, p_moneda text, p_cantidad numeric) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_cantidad <= 0 then return; end if;
  if p_moneda = 'comun' then
    insert into monedas (usuario_id, saldo, banco, semana_recarga) values (p_usuario, 0, p_cantidad, '2000-01-03')
      on conflict (usuario_id) do update set banco = monedas.banco + excluded.banco;
  elsif p_moneda = 'dorada' then
    insert into monedas (usuario_id, saldo, banco, semana_recarga, doradas_extra) values (p_usuario, 0, 0, '2000-01-03', p_cantidad)
      on conflict (usuario_id) do update set doradas_extra = monedas.doradas_extra + excluded.doradas_extra;
  elsif p_moneda = 'bq' then
    insert into monedas (usuario_id, saldo, banco, semana_recarga, bq) values (p_usuario, 0, 0, '2000-01-03', p_cantidad)
      on conflict (usuario_id) do update set bq = monedas.bq + excluded.bq;
  elsif p_moneda = 'diamante' then
    update creadores set diamantes = diamantes + p_cantidad where usuario_id = p_usuario;
    if not found then perform bolsa_sumar('diamante', p_cantidad, 'regalia sin creador'); end if;
  else raise exception 'moneda'; end if;
end $$;

-- Cobra a quien compra en una de las 4 monedas (falla si no le alcanza).
create or replace function public.arte_cobrar(p_usuario uuid, p_moneda text, p_cantidad numeric) returns void
language plpgsql security definer set search_path = public as $$
declare m record; c record;
begin
  if p_moneda in ('comun','dorada','bq') then
    select * into m from monedas where usuario_id = p_usuario for update;
    if m.usuario_id is null then raise exception 'fondos'; end if;
    if p_moneda = 'comun' then
      if m.saldo + m.banco < p_cantidad then raise exception 'fondos'; end if;
      update monedas set saldo = saldo - least(saldo, p_cantidad), banco = banco - (p_cantidad - least(saldo, p_cantidad)) where usuario_id = p_usuario;
    elsif p_moneda = 'dorada' then
      if m.doradas_extra < p_cantidad then raise exception 'fondos'; end if;
      update monedas set doradas_extra = doradas_extra - p_cantidad where usuario_id = p_usuario;
    else
      if m.bq < p_cantidad then raise exception 'fondos'; end if;
      update monedas set bq = bq - p_cantidad where usuario_id = p_usuario;
    end if;
  elsif p_moneda = 'diamante' then
    select * into c from creadores where usuario_id = p_usuario for update;
    if c.usuario_id is null or c.diamantes < p_cantidad then raise exception 'fondos'; end if;
    update creadores set diamantes = diamantes - p_cantidad where usuario_id = p_usuario;
  else raise exception 'moneda'; end if;
end $$;

-- Compra de una copia nueva al autor: 2 % a la bolsa interna, el resto al autor; la copia entra a tu bolsa.
create or replace function public.arte_comprar(p_obra bigint, p_comprador uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare o record; comision numeric; inv bigint;
begin
  select * into o from arte_obras where id = p_obra for update;
  if o.id is null or o.estado <> 'aprobada' or o.objeto is null then raise exception 'obra'; end if;
  if o.autor = p_comprador then raise exception 'propia'; end if;
  if o.vendidas >= o.copias then raise exception 'agotada'; end if;
  comision := round(o.precio * 0.02, 8);
  perform arte_cobrar(p_comprador, o.moneda, o.precio);
  perform arte_pagar(o.autor, o.moneda, o.precio - comision);
  perform bolsa_sumar(o.moneda, comision, 'comision arte');
  insert into inventario (objeto, dueno, origen) values (o.objeto, p_comprador, 'arte') returning id into inv;
  update arte_obras set vendidas = vendidas + 1 where id = o.id;
  insert into baz_operaciones (venta, objeto, vendedor, comprador, moneda, precio, comision) values (null, o.objeto, o.autor, p_comprador, o.moneda, o.precio, comision);
  return jsonb_build_object('precio', o.precio, 'moneda', o.moneda, 'objeto', o.objeto, 'inventario', inv, 'autor', o.autor, 'tipo', o.tipo, 'vendidas', o.vendidas + 1);
end $$;

-- Reventa en el Bazar: igual que antes, y si el objeto es arte, el 1 % del precio va a su autor.
create or replace function public.baz_comprar(p_venta bigint, p_comprador uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v record; inv record; precio numeric; comision numeric; regalia numeric := 0; neto numeric; autor uuid;
begin
  select * into v from baz_ventas where id = p_venta for update;
  if v.id is null or not v.activa then raise exception 'venta'; end if;
  if v.vendedor = p_comprador then raise exception 'propia'; end if;
  select * into inv from inventario where id = v.inventario for update;
  if inv.id is null or inv.dueno <> v.vendedor then raise exception 'objeto'; end if;
  precio := v.precio; comision := round(precio * 0.02, 8);
  select a.autor into autor from arte_obras a where a.objeto = inv.objeto;
  if autor is not null and autor <> v.vendedor then regalia := round(precio * 0.01, 8); end if;
  neto := precio - comision - regalia;
  perform arte_cobrar(p_comprador, v.moneda, precio);
  if v.moneda = 'diamante' then
    perform 1 from creadores where usuario_id = v.vendedor for update;
    if not found then raise exception 'vendedor'; end if;
  end if;
  perform arte_pagar(v.vendedor, v.moneda, neto);
  if regalia > 0 then perform arte_pagar(autor, v.moneda, regalia); end if;
  perform bolsa_sumar(v.moneda, comision, 'comision bazar');
  update inventario set dueno = p_comprador where id = inv.id;
  update baz_ventas set activa = false where id = v.id;
  insert into baz_operaciones (venta, objeto, vendedor, comprador, moneda, precio, comision, regalia) values (v.id, inv.objeto, v.vendedor, p_comprador, v.moneda, precio, comision, regalia);
  return jsonb_build_object('precio', precio, 'comision', comision, 'regalia', regalia, 'moneda', v.moneda, 'objeto', inv.objeto);
end $$;

revoke execute on function public.arte_pagar(uuid, text, numeric), public.arte_cobrar(uuid, text, numeric), public.arte_comprar(bigint, uuid), public.baz_comprar(bigint, uuid) from public, anon, authenticated;
grant execute on function public.arte_pagar(uuid, text, numeric), public.arte_cobrar(uuid, text, numeric), public.arte_comprar(bigint, uuid), public.baz_comprar(bigint, uuid) to service_role;

-- ===== Coleccionables numerados (16 dic, migración coleccionables_numerados) =====
-- Coleccionables: cada copia de una obra es un ejemplar numerado (n de N) con un código que la liga a su obra y a su autor.
-- Regalía del 5 % al autor en cada reventa (no en la primera venta). Historial de dueños y precios por pieza.
alter table public.inventario add column if not exists ejemplar int check (ejemplar is null or ejemplar >= 1);
alter table public.inventario add column if not exists codigo text;
create unique index if not exists inventario_codigo on public.inventario (codigo) where codigo is not null;
alter table public.baz_operaciones add column if not exists inventario bigint references public.inventario(id) on delete set null;
create index if not exists baz_operaciones_inventario on public.baz_operaciones (inventario);

-- Código de un ejemplar: GEN-P12-7 = imagen (Pegaso) de la obra 12, ejemplar 7; N = audio (Nigromante).
create or replace function public.arte_codigo(p_tipo text, p_obra bigint, p_ejemplar int) returns text
language sql immutable as $$ select 'GEN-' || case when p_tipo = 'audio' then 'N' else 'P' end || p_obra || '-' || p_ejemplar $$;

-- Compra de un ejemplar nuevo al autor: 2 % a la bolsa interna y el resto al autor (sin regalía); recibe su número.
create or replace function public.arte_comprar(p_obra bigint, p_comprador uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare o record; comision numeric; inv bigint; n int; cod text;
begin
  select * into o from arte_obras where id = p_obra for update;
  if o.id is null or o.estado <> 'aprobada' or o.objeto is null then raise exception 'obra'; end if;
  if o.autor = p_comprador then raise exception 'propia'; end if;
  if o.vendidas >= o.copias then raise exception 'agotada'; end if;
  comision := round(o.precio * 0.02, 8);
  n := o.vendidas + 1; cod := arte_codigo(o.tipo, o.id, n);
  perform arte_cobrar(p_comprador, o.moneda, o.precio);
  perform arte_pagar(o.autor, o.moneda, o.precio - comision);
  perform bolsa_sumar(o.moneda, comision, 'comision arte');
  insert into inventario (objeto, dueno, origen, ejemplar, codigo) values (o.objeto, p_comprador, 'arte', n, cod) returning id into inv;
  update arte_obras set vendidas = n where id = o.id;
  insert into baz_operaciones (venta, objeto, vendedor, comprador, moneda, precio, comision, inventario) values (null, o.objeto, o.autor, p_comprador, o.moneda, o.precio, comision, inv);
  return jsonb_build_object('precio', o.precio, 'moneda', o.moneda, 'objeto', o.objeto, 'inventario', inv, 'autor', o.autor, 'tipo', o.tipo, 'vendidas', n, 'ejemplar', n, 'copias', o.copias, 'codigo', cod);
end $$;

-- Reventa en el Bazar: 2 % a la bolsa interna y, si es un coleccionable, 5 % a su autor (si no es quien vende).
create or replace function public.baz_comprar(p_venta bigint, p_comprador uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v record; inv record; precio numeric; comision numeric; regalia numeric := 0; neto numeric; autor uuid;
begin
  select * into v from baz_ventas where id = p_venta for update;
  if v.id is null or not v.activa then raise exception 'venta'; end if;
  if v.vendedor = p_comprador then raise exception 'propia'; end if;
  select * into inv from inventario where id = v.inventario for update;
  if inv.id is null or inv.dueno <> v.vendedor then raise exception 'objeto'; end if;
  precio := v.precio; comision := round(precio * 0.02, 8);
  select a.autor into autor from arte_obras a where a.objeto = inv.objeto;
  if autor is not null and autor <> v.vendedor then regalia := round(precio * 0.05, 8); end if;
  neto := precio - comision - regalia;
  perform arte_cobrar(p_comprador, v.moneda, precio);
  if v.moneda = 'diamante' then
    perform 1 from creadores where usuario_id = v.vendedor for update;
    if not found then raise exception 'vendedor'; end if;
  end if;
  perform arte_pagar(v.vendedor, v.moneda, neto);
  if regalia > 0 then perform arte_pagar(autor, v.moneda, regalia); end if;
  perform bolsa_sumar(v.moneda, comision, 'comision bazar');
  update inventario set dueno = p_comprador where id = inv.id;
  update baz_ventas set activa = false where id = v.id;
  insert into baz_operaciones (venta, objeto, vendedor, comprador, moneda, precio, comision, regalia, inventario) values (v.id, inv.objeto, v.vendedor, p_comprador, v.moneda, precio, comision, regalia, inv.id);
  return jsonb_build_object('precio', precio, 'comision', comision, 'regalia', regalia, 'moneda', v.moneda, 'objeto', inv.objeto, 'codigo', inv.codigo);
end $$;

revoke execute on function public.arte_codigo(text, bigint, int), public.arte_comprar(bigint, uuid), public.baz_comprar(bigint, uuid) from public, anon, authenticated;
grant execute on function public.arte_codigo(text, bigint, int), public.arte_comprar(bigint, uuid), public.baz_comprar(bigint, uuid) to service_role;

-- ===== Rarezas en 7 niveles (16 dic, migración rarezas_siete_niveles) =====
-- común, poco común, rara, épica (antes especial), legendaria (antes única), mítica (nueva), magnífica.
alter table public.objetos drop constraint if exists objetos_rareza_check;
update public.objetos set rareza = 'epica' where rareza = 'especial';
update public.objetos set rareza = 'legendaria' where rareza = 'unica';
alter table public.objetos add constraint objetos_rareza_check check (rareza in ('comun','poco-comun','rara','epica','legendaria','mitica','magnifica','especial','unica'));

-- ===== Tienda de doradas y venta de monedas (16 dic, migración tienda_doradas_y_venta_de_monedas) =====
-- Tipo de cambio y venta de monedas en el Bazar (16 dic, reglas de Cristian):
--  · La Tienda vende monedas doradas a 20 de plata (la moneda común) cada una.
--  · Diamantes y BQ se venden en el Bazar a precio libre (en comunes o doradas). BQ en unidades desde 0.0001.
--    Lo que pones a la venta queda apartado hasta que se vende o lo quitas. Genesis se queda el 2 % del precio.
create table if not exists public.baz_monedas (
  id bigint generated always as identity primary key,
  vendedor uuid not null references public.perfiles(id) on delete cascade,
  moneda text not null check (moneda in ('diamante','bq')),
  cantidad numeric(20,8) not null check (cantidad > 0),
  cobra text not null check (cobra in ('comun','dorada')),
  precio numeric(20,8) not null check (precio > 0),
  activa boolean not null default true,
  comprador uuid references public.perfiles(id) on delete set null,
  creado timestamptz not null default now(),
  cerrado timestamptz
);
create index if not exists baz_monedas_activas on public.baz_monedas (activa, creado desc);
alter table public.baz_monedas enable row level security;
revoke all on public.baz_monedas from anon, authenticated;

-- Tienda: comprar monedas doradas a 20 de plata cada una (la plata se cobra primero de la del día y luego de la guardada).
create or replace function public.tienda_dorada(p_usuario uuid, p_cantidad int) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if p_cantidad is null or p_cantidad < 1 or p_cantidad > 100 then raise exception 'cantidad'; end if;
  perform arte_cobrar(p_usuario, 'comun', 20 * p_cantidad);
  perform arte_pagar(p_usuario, 'dorada', p_cantidad);
  perform bolsa_sumar('comun', 20 * p_cantidad, 'doradas vendidas en la Tienda');
  return jsonb_build_object('doradas', p_cantidad, 'plata', 20 * p_cantidad);
end $$;

create or replace function public.baz_monedas_publicar(p_vendedor uuid, p_moneda text, p_cantidad numeric, p_cobra text, p_precio numeric) returns bigint
language plpgsql security definer set search_path = public as $$
declare nueva bigint;
begin
  perform arte_cobrar(p_vendedor, p_moneda, p_cantidad); -- queda apartado
  insert into baz_monedas (vendedor, moneda, cantidad, cobra, precio) values (p_vendedor, p_moneda, p_cantidad, p_cobra, p_precio) returning id into nueva;
  return nueva;
end $$;

create or replace function public.baz_monedas_quitar(p_id bigint, p_vendedor uuid) returns void
language plpgsql security definer set search_path = public as $$
declare o record;
begin
  select * into o from baz_monedas where id = p_id for update;
  if o.id is null or not o.activa or o.vendedor <> p_vendedor then raise exception 'oferta'; end if;
  update baz_monedas set activa = false, cerrado = now() where id = o.id;
  perform arte_pagar(o.vendedor, o.moneda, o.cantidad); -- vuelve a su dueño
end $$;

create or replace function public.baz_monedas_comprar(p_id bigint, p_comprador uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare o record; comision numeric;
begin
  select * into o from baz_monedas where id = p_id for update;
  if o.id is null or not o.activa then raise exception 'oferta'; end if;
  if o.vendedor = p_comprador then raise exception 'propia'; end if;
  if o.moneda = 'diamante' then perform 1 from creadores where usuario_id = p_comprador; if not found then raise exception 'creador'; end if; end if;
  comision := round(o.precio * 0.02, 8);
  perform arte_cobrar(p_comprador, o.cobra, o.precio);
  perform arte_pagar(o.vendedor, o.cobra, o.precio - comision);
  perform bolsa_sumar(o.cobra, comision, 'comision venta de monedas');
  perform arte_pagar(p_comprador, o.moneda, o.cantidad);
  update baz_monedas set activa = false, comprador = p_comprador, cerrado = now() where id = o.id;
  return jsonb_build_object('moneda', o.moneda, 'cantidad', o.cantidad, 'cobra', o.cobra, 'precio', o.precio, 'comision', comision);
end $$;

revoke execute on function public.tienda_dorada(uuid, int), public.baz_monedas_publicar(uuid, text, numeric, text, numeric), public.baz_monedas_quitar(bigint, uuid), public.baz_monedas_comprar(bigint, uuid) from public, anon, authenticated;
grant execute on function public.tienda_dorada(uuid, int), public.baz_monedas_publicar(uuid, text, numeric, text, numeric), public.baz_monedas_quitar(bigint, uuid), public.baz_monedas_comprar(bigint, uuid) to service_role;

-- ===== Calabazas de Querencia como coleccionables (18 dic, migración querencia_calabazas_coleccionables) =====
-- La calabaza de una medalla del concurso pasa al perfil: el jugador paga en Querencia el oro que vale la medalla.
-- Cada exportación queda anotada con una clave única por calabaza: la misma no entra dos veces (ni en otra cuenta).
create table if not exists public.exportes_juego (
  id bigint generated always as identity primary key,
  juego text not null,
  clave text not null check (char_length(clave) between 4 and 80),
  usuario_id uuid not null references public.perfiles(id) on delete cascade,
  inventario bigint references public.inventario(id) on delete set null,
  datos jsonb not null default '{}',
  oro_pagado int not null default 0,
  creado timestamptz default now(),
  unique (juego, clave)
);
create index if not exists exportes_juego_usuario on public.exportes_juego (usuario_id, creado);
create index if not exists exportes_juego_inventario on public.exportes_juego (inventario);
alter table public.exportes_juego enable row level security;

-- Rareza por lugar: igual de raro arriba que abajo (1º y 100º magníficas, 2º y 99º míticas…).
create or replace function public.querencia_rareza(p_lugar int) returns text language sql immutable as $$
  select case
    when least(p_lugar, 101 - p_lugar) = 1 then 'magnifica'
    when least(p_lugar, 101 - p_lugar) = 2 then 'mitica'
    when least(p_lugar, 101 - p_lugar) = 3 then 'legendaria'
    when least(p_lugar, 101 - p_lugar) <= 5 then 'epica'
    when least(p_lugar, 101 - p_lugar) <= 10 then 'rara'
    when least(p_lugar, 101 - p_lugar) <= 20 then 'poco-comun'
    else 'comun' end $$;

-- Crea la pieza: objeto «querencia-calabaza-<lugar>», ejemplar numerado y código GEN-Q<lugar>-<n>.
create or replace function public.querencia_exportar(p_usuario uuid, p_clave text, p_lugar int, p_altura numeric, p_clase text, p_concurso int, p_oro int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare ya record; obj text; n int; inv bigint; cod text;
begin
  if p_lugar < 1 or p_lugar > 100 then raise exception 'lugar'; end if;
  perform pg_advisory_xact_lock(hashtext('querencia:' || p_clave));
  select * into ya from exportes_juego where juego = 'querencia' and clave = p_clave;
  if ya.id is not null then
    return jsonb_build_object('repetida', true, 'mia', ya.usuario_id = p_usuario, 'inventario', ya.inventario, 'codigo', (select codigo from inventario where id = ya.inventario));
  end if;
  obj := 'querencia-calabaza-' || p_lugar;
  insert into objetos (id, juego, nombre, rareza, descripcion)
    values (obj, 'querencia', 'Calabaza del ' || p_lugar || 'º lugar', querencia_rareza(p_lugar), 'Calabaza que ganó la medalla del ' || p_lugar || 'º lugar en el concurso de Querencia.')
    on conflict (id) do nothing;
  perform pg_advisory_xact_lock(hashtext(obj));
  select coalesce(max(ejemplar), 0) + 1 into n from inventario where objeto = obj;
  cod := 'GEN-Q' || p_lugar || '-' || n;
  insert into inventario (objeto, dueno, origen, ejemplar, codigo) values (obj, p_usuario, 'querencia', n, cod) returning id into inv;
  insert into exportes_juego (juego, clave, usuario_id, inventario, datos, oro_pagado)
    values ('querencia', p_clave, p_usuario, inv, jsonb_build_object('lugar', p_lugar, 'altura', p_altura, 'clase', p_clase, 'concurso', p_concurso), p_oro);
  return jsonb_build_object('repetida', false, 'mia', true, 'inventario', inv, 'ejemplar', n, 'codigo', cod, 'objeto', obj, 'rareza', querencia_rareza(p_lugar));
end $$;

-- Reventa en el Bazar: el 5 % va al autor de la obra o, si es una calabaza de Querencia, al granjero que la llevó.
create or replace function public.baz_comprar(p_venta bigint, p_comprador uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v record; inv record; precio numeric; comision numeric; regalia numeric := 0; neto numeric; autor uuid;
begin
  select * into v from baz_ventas where id = p_venta for update;
  if v.id is null or not v.activa then raise exception 'venta'; end if;
  if v.vendedor = p_comprador then raise exception 'propia'; end if;
  select * into inv from inventario where id = v.inventario for update;
  if inv.id is null or inv.dueno <> v.vendedor then raise exception 'objeto'; end if;
  precio := v.precio; comision := round(precio * 0.02, 8);
  select a.autor into autor from arte_obras a where a.objeto = inv.objeto;
  if autor is null then select e.usuario_id into autor from exportes_juego e where e.inventario = inv.id; end if;
  if autor is not null and autor <> v.vendedor then regalia := round(precio * 0.05, 8); end if;
  neto := precio - comision - regalia;
  perform arte_cobrar(p_comprador, v.moneda, precio);
  if v.moneda = 'diamante' then
    perform 1 from creadores where usuario_id = v.vendedor for update;
    if not found then raise exception 'vendedor'; end if;
  end if;
  perform arte_pagar(v.vendedor, v.moneda, neto);
  if regalia > 0 then perform arte_pagar(autor, v.moneda, regalia); end if;
  perform bolsa_sumar(v.moneda, comision, 'comision bazar');
  update inventario set dueno = p_comprador where id = inv.id;
  update baz_ventas set activa = false where id = v.id;
  insert into baz_operaciones (venta, objeto, vendedor, comprador, moneda, precio, comision, regalia, inventario) values (v.id, inv.objeto, v.vendedor, p_comprador, v.moneda, precio, comision, regalia, inv.id);
  return jsonb_build_object('precio', precio, 'comision', comision, 'regalia', regalia, 'moneda', v.moneda, 'objeto', inv.objeto, 'codigo', inv.codigo);
end $$;

revoke execute on function public.querencia_rareza(int), public.querencia_exportar(uuid, text, int, numeric, text, int, int), public.baz_comprar(bigint, uuid) from public, anon, authenticated;
grant execute on function public.querencia_rareza(int), public.querencia_exportar(uuid, text, int, numeric, text, int, int), public.baz_comprar(bigint, uuid) to service_role;

-- ===== Calabazas: la granja donde se cultivó (18 dic, migración querencia_exportar_granja) =====
drop function if exists public.querencia_exportar(uuid, text, int, numeric, text, int, int);
create or replace function public.querencia_exportar(p_usuario uuid, p_clave text, p_lugar int, p_altura numeric, p_clase text, p_concurso int, p_oro int, p_granja text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare ya record; obj text; n int; inv bigint; cod text;
begin
  if p_lugar < 1 or p_lugar > 100 then raise exception 'lugar'; end if;
  perform pg_advisory_xact_lock(hashtext('querencia:' || p_clave));
  select * into ya from exportes_juego where juego = 'querencia' and clave = p_clave;
  if ya.id is not null then
    return jsonb_build_object('repetida', true, 'mia', ya.usuario_id = p_usuario, 'inventario', ya.inventario, 'codigo', (select codigo from inventario where id = ya.inventario));
  end if;
  obj := 'querencia-calabaza-' || p_lugar;
  insert into objetos (id, juego, nombre, rareza, descripcion)
    values (obj, 'querencia', 'Calabaza del ' || p_lugar || 'º lugar', querencia_rareza(p_lugar), 'Calabaza que ganó la medalla del ' || p_lugar || 'º lugar en el concurso de Querencia.')
    on conflict (id) do nothing;
  perform pg_advisory_xact_lock(hashtext(obj));
  select coalesce(max(ejemplar), 0) + 1 into n from inventario where objeto = obj;
  cod := 'GEN-Q' || p_lugar || '-' || n;
  insert into inventario (objeto, dueno, origen, ejemplar, codigo) values (obj, p_usuario, 'querencia', n, cod) returning id into inv;
  insert into exportes_juego (juego, clave, usuario_id, inventario, datos, oro_pagado)
    values ('querencia', p_clave, p_usuario, inv, jsonb_strip_nulls(jsonb_build_object('lugar', p_lugar, 'altura', p_altura, 'clase', p_clase, 'concurso', p_concurso, 'granja', left(p_granja, 24))), p_oro);
  return jsonb_build_object('repetida', false, 'mia', true, 'inventario', inv, 'ejemplar', n, 'codigo', cod, 'objeto', obj, 'rareza', querencia_rareza(p_lugar));
end $$;
revoke execute on function public.querencia_exportar(uuid, text, int, numeric, text, int, int, text) from public, anon, authenticated;
grant execute on function public.querencia_exportar(uuid, text, int, numeric, text, int, int, text) to service_role;

-- Guardados por cuenta (21 dic 2026): granjas de Querencia, Mis granjas, repeticiones y ajustes.
-- Solo el servidor la lee y escribe (sin políticas públicas); cada pedido toca solo la cuenta con sesión.
create table if not exists public.guardados (
  usuario_id uuid not null references public.perfiles(id) on delete cascade,
  juego text not null check (juego ~ '^[a-z0-9-]{1,30}$'),
  ranura text not null check (ranura ~ '^[A-Za-z0-9._-]{1,80}$'),
  datos text not null check (octet_length(datos) <= 262144),
  version integer not null default 1 check (version > 0),
  actualizado timestamptz not null default now(),
  primary key (usuario_id, juego, ranura)
);
alter table public.guardados enable row level security;
revoke all on public.guardados from anon, authenticated;
