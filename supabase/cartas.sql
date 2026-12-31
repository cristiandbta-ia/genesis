-- Buzón de cartas (dic 2026): los jugadores escriben al equipo y pueden mandar hasta 3 imágenes. Se puede correr más de una vez.
-- Solo entra el servidor: ningún navegador puede leer ni escribir la tabla ni el almacén. Cada quien ve sus cartas; el equipo, todas.
-- Una carta y sus imágenes se borran al año, o antes si la borra un fundador (api/_lib/cartas.js, limpiarCartas).
create table if not exists public.cartas (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid references public.perfiles(id) on delete set null,
  clave uuid not null, -- la pone el teléfono: si se corta el internet y reintenta, no queda la carta dos veces
  texto text not null check (char_length(texto) between 10 and 2000),
  imagenes jsonb not null default '[]' check (jsonb_typeof(imagenes) = 'array' and jsonb_array_length(imagenes) <= 3), -- [{ t: 'jpg' | 'png', b: bytes, w, h }]
  estado text not null default 'subiendo' check (estado in ('subiendo', 'nueva', 'leida')),
  leida_por uuid references public.perfiles(id) on delete set null,
  creado timestamptz not null default now(),
  unique (usuario_id, clave)
);
create index if not exists cartas_estado on public.cartas (estado, creado desc);
create index if not exists cartas_creado on public.cartas (creado);
alter table public.cartas enable row level security;
revoke all on public.cartas from public, anon, authenticated;
grant select, insert, update, delete on public.cartas to service_role;

-- Almacén privado: solo imágenes PNG y JPG de hasta 1 MB. No tiene reglas de acceso, así que solo entra el servidor.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cartas', 'cartas', false, 1048576, array['image/png', 'image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Aparta la carta antes de subir sus imágenes. De una en una, para que mandar muchas a la vez no se salte los topes.
-- Topes en 24 horas: 5 cartas por cuenta; entre todas las cuentas, 200 cartas y 100 MB de imágenes.
create or replace function public.apartar_carta(p_usuario uuid, p_clave uuid, p_texto text, p_imagenes jsonb) returns jsonb
language plpgsql set search_path = public as $$
declare c cartas; cuantas int; total int; peso bigint; nuevo bigint;
begin
  perform pg_advisory_xact_lock(hashtext('cartas'));
  select * into c from cartas where usuario_id = p_usuario and clave = p_clave;
  if found and c.estado <> 'subiendo' then return jsonb_build_object('estado', 'repetida', 'id', c.id); end if;
  if jsonb_array_length(p_imagenes) > 0 and not exists (select 1 from perfiles where id = p_usuario and tipo <> 'nino') then return jsonb_build_object('estado', 'nino'); end if;
  select count(*) filter (where usuario_id = p_usuario), count(*), coalesce(sum((select sum((x->>'b')::bigint) from jsonb_array_elements(imagenes) x)), 0)
    into cuantas, total, peso from cartas where creado > now() - interval '24 hours' and id is distinct from c.id;
  if cuantas >= 5 then return jsonb_build_object('estado', 'tope'); end if;
  if total >= 200 then return jsonb_build_object('estado', 'lleno'); end if;
  select coalesce(sum((x->>'b')::bigint), 0) into nuevo from jsonb_array_elements(p_imagenes) x;
  if nuevo > 0 and peso + nuevo > 104857600 then return jsonb_build_object('estado', 'sin_espacio'); end if;
  insert into cartas (usuario_id, clave, texto, imagenes) values (p_usuario, p_clave, p_texto, p_imagenes)
    on conflict (usuario_id, clave) do update set texto = excluded.texto, imagenes = excluded.imagenes returning * into c;
  return jsonb_build_object('estado', 'ok', 'id', c.id);
end $$;
revoke execute on function public.apartar_carta(uuid, uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.apartar_carta(uuid, uuid, text, jsonb) to service_role;
