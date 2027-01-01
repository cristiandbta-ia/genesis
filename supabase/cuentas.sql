-- Cuentas (dic 2026): un correo, una cuenta. Se puede correr más de una vez. Necesita las tablas perfiles y monedas.
-- Qué agrega: el buzón de cada cuenta (sin repetir), nombres de jugador sin repetir, un freno a los intentos seguidos
-- y el registro de lo que cada quien acepta (términos y comunicaciones por correo). No cambia ni borra ninguna cuenta.
-- Solo entra el servidor: ningún navegador puede leer ni escribir estas tablas.

-- A qué buzón llega un correo: sin mayúsculas ni «+etiqueta»; en Gmail tampoco cuentan los puntos. Igual que buzonDe (api/_lib/altas.js).
create or replace function public.buzon_de(p_correo text) returns text language sql immutable set search_path = '' as $$
  select case when b.d in ('gmail.com', 'googlemail.com') then coalesce(nullif(replace(b.u, '.', ''), ''), b.u) || '@gmail.com' else b.u || '@' || b.d end
  from (select coalesce(nullif(split_part(split_part(a.c, '@', 1), '+', 1), ''), split_part(a.c, '@', 1)) as u, split_part(a.c, '@', 2) as d
        from (select lower(btrim(p_correo)) as c) a) b $$;
create or replace function public.huella_buzon(p_correo text) returns text language sql immutable set search_path = '' as $$
  select encode(sha256(convert_to(public.buzon_de(p_correo), 'UTF8')), 'hex') $$;

-- Se guarda la huella del buzón, no el correo: ya vive en auth.users y no hace falta otra copia.
create table if not exists public.buzones (
  usuario_id uuid primary key references auth.users(id) on delete cascade,
  huella text not null unique check (huella ~ '^[0-9a-f]{64}$')
);
-- Las cuentas que ya existen conservan la suya. Si dos compartieran buzón, las dos siguen entrando igual: solo se anota la más antigua.
insert into public.buzones (usuario_id, huella)
  select u.id, public.huella_buzon(u.email) from auth.users u join public.perfiles p on p.id = u.id where u.email is not null order by u.created_at
  on conflict do nothing;

-- Dos jugadores no pueden llamarse igual, aunque cambien mayúsculas.
create unique index if not exists perfiles_nombre_unico on public.perfiles (lower(nombre_visible));

-- Freno a los intentos seguidos: cuántas veces en cada tramo de tiempo. La clave es una huella; no se guarda la IP ni el correo.
create table if not exists public.frenos (
  clave text not null check (char_length(clave) between 8 and 80),
  tramo timestamptz not null,
  veces int not null default 0,
  primary key (clave, tramo)
);
create index if not exists frenos_tramo on public.frenos (tramo);
-- Suma un intento y dice si todavía cabe. Lo de hace más de un día se borra aquí mismo.
create or replace function public.frenar(p_clave text, p_tope int, p_segundos int) returns boolean
language plpgsql set search_path = public as $$
declare t timestamptz := to_timestamp(floor(extract(epoch from now()) / p_segundos) * p_segundos); n int;
begin
  delete from frenos where tramo < now() - interval '1 day';
  insert into frenos as f (clave, tramo, veces) values (p_clave, t, 1) on conflict (clave, tramo) do update set veces = f.veces + 1 returning veces into n;
  return n <= p_tope;
end $$;

-- Lo que cada cuenta acepta o quita, con fecha y versión del texto. Se suma un renglón por cambio: el más nuevo es el que vale.
create table if not exists public.aceptaciones (
  id bigint generated always as identity primary key,
  usuario_id uuid not null references public.perfiles(id) on delete cascade,
  que text not null check (que in ('terminos', 'correos')),
  si boolean not null,
  version text not null check (char_length(version) between 1 and 40),
  creado timestamptz not null default now()
);
create index if not exists aceptaciones_cuenta on public.aceptaciones (usuario_id, que, id desc);

-- Crea el perfil de una cuenta nueva en un solo paso: todo o nada. Dos altas a la vez con el mismo buzón o el mismo nombre: solo pasa una.
create or replace function public.crear_perfil(p_usuario uuid, p_correo text, p_nombre text, p_terminos text default null) returns text
language plpgsql set search_path = public as $$
declare cual text;
begin
  insert into buzones (usuario_id, huella) values (p_usuario, huella_buzon(p_correo));
  insert into perfiles (id, tipo, nombre_visible) values (p_usuario, 'adulto', p_nombre);
  insert into monedas (usuario_id) values (p_usuario);
  if p_terminos is not null then insert into aceptaciones (usuario_id, que, si, version) values (p_usuario, 'terminos', true, p_terminos); end if;
  return 'ok';
exception when unique_violation then
  get stacked diagnostics cual = constraint_name;
  return case cual when 'buzones_huella_key' then 'correo' when 'perfiles_nombre_unico' then 'nombre' else 'repetida' end;
end $$;
-- Antes de crear la cuenta: ¿están libres el correo y el nombre?
create or replace function public.alta_libre(p_correo text, p_nombre text) returns text
language sql stable set search_path = public as $$
  select case when exists (select 1 from buzones where huella = huella_buzon(p_correo)) then 'correo'
    when exists (select 1 from perfiles where lower(nombre_visible) = lower(p_nombre)) then 'nombre' else 'ok' end $$;

alter table public.buzones enable row level security;
alter table public.frenos enable row level security;
alter table public.aceptaciones enable row level security;
revoke all on public.buzones, public.frenos, public.aceptaciones from public, anon, authenticated;
grant select, insert, update, delete on public.buzones, public.frenos, public.aceptaciones to service_role;
revoke execute on function public.buzon_de(text), public.huella_buzon(text), public.frenar(text, int, int), public.crear_perfil(uuid, text, text, text), public.alta_libre(text, text) from public, anon, authenticated;
grant execute on function public.buzon_de(text), public.huella_buzon(text), public.frenar(text, int, int), public.crear_perfil(uuid, text, text, text), public.alta_libre(text, text) to service_role;
