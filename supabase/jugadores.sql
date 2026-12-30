-- Jugadores por juego (dic 2026): cuántas personas distintas jugaron cada juego en los últimos 12 meses, con o sin cuenta.
-- Un renglón por juego y persona, con la primera y la última vez. La persona es «c:<cuenta>» o, si juega sin cuenta, «i:<huella>»:
-- la huella sale de un código al azar guardado en su teléfono. No se guarda IP, ubicación ni datos del equipo.
-- Solo entra el servidor; al público solo le llega el total de cada juego, nunca quién.
create table if not exists jugadores_juego (
  juego text not null check (juego ~ '^[a-z0-9-]{2,30}$'),
  persona text not null check (char_length(persona) between 10 and 80),
  usuario_id uuid references perfiles(id) on delete cascade,
  primera timestamptz not null default now(),
  ultima timestamptz not null default now(),
  primary key (juego, persona),
  check ((usuario_id is not null and persona = 'c:' || usuario_id) or (usuario_id is null and persona like 'i:%'))
);
create index if not exists jugadores_juego_persona on jugadores_juego (persona);
create index if not exists jugadores_juego_cuenta on jugadores_juego (usuario_id) where usuario_id is not null;
create index if not exists jugadores_juego_ultima on jugadores_juego (ultima);
alter table jugadores_juego enable row level security;
revoke all on jugadores_juego from public, anon, authenticated;
grant select, insert, update, delete on jugadores_juego to service_role;

-- Anota que alguien empezó una partida. Con cuenta, lo jugado antes como invitado en ese teléfono pasa a la cuenta y no se cuenta dos veces.
-- p_juego vacío: solo hace ese paso. Para que nadie infle el número, cada juego acepta hasta 300 invitados nuevos por hora.
create or replace function anotar_jugador(p_juego text, p_invitado text, p_usuario uuid) returns text
language plpgsql set search_path = public as $$
declare yo text; inv text := case when p_invitado ~ '^[0-9a-f]{40}$' then 'i:' || p_invitado end;
begin
  if random() < 0.01 then delete from jugadores_juego where ultima < now() - interval '13 months'; end if;
  if p_usuario is not null then
    yo := 'c:' || p_usuario;
    if inv is not null then
      insert into jugadores_juego as j (juego, persona, usuario_id, primera, ultima)
        select juego, yo, p_usuario, primera, ultima from jugadores_juego where persona = inv
        on conflict (juego, persona) do update set primera = least(j.primera, excluded.primera), ultima = greatest(j.ultima, excluded.ultima);
      delete from jugadores_juego where persona = inv;
    end if;
  else yo := inv; end if;
  if yo is null then return 'nadie'; end if;
  if p_juego is null then return 'ok'; end if;
  update jugadores_juego set ultima = now() where juego = p_juego and persona = yo;
  if found then return 'ok'; end if;
  if p_usuario is null then
    perform pg_advisory_xact_lock(hashtext('jugadores:' || p_juego));
    if (select count(*) from jugadores_juego where juego = p_juego and usuario_id is null and primera > now() - interval '1 hour') >= 300 then return 'tope'; end if;
  end if;
  insert into jugadores_juego (juego, persona, usuario_id) values (p_juego, yo, p_usuario) on conflict (juego, persona) do update set ultima = now();
  return 'ok';
end $$;

-- Los totales de cada juego: jugadores de los últimos 12 meses y cuántas cuentas le dieron Hype.
create or replace function cifras_juegos() returns table (juego text, jugadores bigint, hype bigint)
language sql stable set search_path = public as $$
  with j as (select x.juego, count(*) n from jugadores_juego x where x.ultima > now() - interval '12 months' group by 1),
  h as (
    select k.juego, count(distinct p.usuario_id) n from progreso p
    cross join lateral (
      select jsonb_object_keys(case when jsonb_typeof(p.estado #> '{cont,hypeSalon}') = 'object' then p.estado #> '{cont,hypeSalon}' else '{}'::jsonb end) juego
      union select jsonb_object_keys(case when jsonb_typeof(p.estado #> '{cont,hypeJuegos}') = 'object' then p.estado #> '{cont,hypeJuegos}' else '{}'::jsonb end)
    ) k group by 1
  )
  select coalesce(j.juego, h.juego), coalesce(j.n, 0), coalesce(h.n, 0) from j full join h on h.juego = j.juego;
$$;
revoke execute on function anotar_jugador(text, text, uuid), cifras_juegos() from public, anon, authenticated;
grant execute on function anotar_jugador(text, text, uuid), cifras_juegos() to service_role;

-- Lo que ya se sabe de las cuentas: los juegos que cada una jugó. A los invitados de antes no hay cómo contarlos.
insert into jugadores_juego (juego, persona, usuario_id, primera, ultima)
  select case k.juego when 'fichas' then 'carrera' else k.juego end, 'c:' || p.usuario_id, p.usuario_id, min(f.creado), max(coalesce(p.actualizado, f.creado))
  from progreso p join perfiles f on f.id = p.usuario_id
  cross join lateral jsonb_each(case when jsonb_typeof(p.estado -> 'porJuego') = 'object' then p.estado -> 'porJuego' else '{}'::jsonb end) k(juego, v)
  where k.juego ~ '^[a-z0-9-]{2,30}$' and coalesce((k.v ->> 'partidas')::numeric, 0) > 0
  group by 1, 2, 3
  on conflict (juego, persona) do nothing;
