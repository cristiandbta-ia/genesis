-- Códigos de tester y su semana de prueba (dic 2026). Se puede correr más de una vez. Necesita las tablas codigos, canjes, monedas y creadores.
-- Qué cambia: canjear pasa a un solo paso en la base (todo o nada) y los códigos de tipo «tester» abren una semana de prueba.
-- Durante esa semana, y solo con el aviso aceptado, se anota el uso de Génesis: qué secciones y juegos abre y cuánto tiempo.
-- No se guarda texto, ubicación, IP ni otros sitios. Se suma por hora (sin lista de cada toque) y se borra a los 90 días.
-- Solo entra el servidor: ningún navegador puede leer ni escribir estas tablas.

alter table public.codigos drop constraint if exists codigos_tipo_check;
alter table public.codigos add constraint codigos_tipo_check check (tipo in ('bienvenida', 'editorial', 'comunidad', 'premio', 'tester'));
alter table public.codigos add column if not exists grupo text check (char_length(grupo) between 1 and 40);
-- XP que da el canje: la suma el servidor en el progreso; si algo falla, al reintentar sabe cuánto falta. Vacío en los canjes de antes.
alter table public.canjes add column if not exists xp int;

create table if not exists public.testers (
  id bigint generated always as identity primary key,
  usuario_id uuid not null references public.perfiles(id) on delete cascade,
  codigo text not null references public.codigos(codigo) on delete cascade,
  acepto timestamptz not null default now(), -- cuándo aceptó el aviso
  inicio timestamptz not null default now(),
  fin timestamptz not null default now() + interval '7 days',
  salio timestamptz, -- dejó la prueba antes de tiempo
  unique (codigo, usuario_id)
);
create index if not exists testers_usuario on public.testers (usuario_id, fin desc);

create table if not exists public.actividad_tester (
  tester bigint not null references public.testers(id) on delete cascade,
  hora timestamptz not null,
  tipo text not null check (tipo in ('seccion', 'juego', 'partida', 'accion')),
  cosa text not null check (cosa ~ '^[a-z0-9-]{1,40}$'),
  segundos int not null default 0 check (segundos between 0 and 3600),
  veces int not null default 0 check (veces between 0 and 10000),
  ultimo timestamptz not null default now(),
  primary key (tester, hora, tipo, cosa)
);
create index if not exists actividad_tester_hora on public.actividad_tester (hora);

alter table public.testers enable row level security;
alter table public.actividad_tester enable row level security;
revoke all on public.testers, public.actividad_tester, public.codigos, public.canjes from public, anon, authenticated;
grant select, insert, update, delete on public.testers, public.actividad_tester, public.codigos, public.canjes to service_role;

-- Canjea un código en un solo paso: revisa, aparta el uso, paga y, si es de tester, abre su semana. Si algo falla, no queda nada a medias.
-- Un código de tester sin aceptar el aviso no se canjea: responde «aviso» con lo que da.
create or replace function public.canjear_codigo(p_codigo text, p_usuario uuid, p_acepto boolean default false) returns jsonb
language plpgsql set search_path = public as $$
declare c codigos; k canjes; t testers; da jsonb;
begin
  perform pg_advisory_xact_lock(hashtext('canje:' || p_usuario));
  select * into c from codigos where codigo = p_codigo for update;
  if not found then return jsonb_build_object('estado', 'no_existe'); end if;
  da := jsonb_build_object('tipo', c.tipo, 'monedas', c.monedas, 'xp', c.xp, 'doradas', c.doradas, 'diamantes', c.diamantes);
  select * into k from canjes where codigo = c.codigo and usuario_id = p_usuario;
  if found then
    select * into t from testers where codigo = c.codigo and usuario_id = p_usuario;
    return da || jsonb_build_object('estado', 'repetido', 'xp', k.xp, 'fin', case when t.salio is null then t.fin end);
  end if;
  if not c.activo then return jsonb_build_object('estado', 'no_existe'); end if;
  if c.vence < now() then return jsonb_build_object('estado', 'vencido'); end if;
  if c.usos >= c.usos_max then return jsonb_build_object('estado', 'agotado'); end if;
  if c.diamantes > 0 and not exists (select 1 from creadores where usuario_id = p_usuario) then return jsonb_build_object('estado', 'sin_creador'); end if;
  if c.tipo = 'tester' then
    if not exists (select 1 from perfiles where id = p_usuario and tipo <> 'nino') then return jsonb_build_object('estado', 'nino'); end if;
    if exists (select 1 from testers where usuario_id = p_usuario and salio is null and fin > now()) then return jsonb_build_object('estado', 'ya_tester'); end if;
    if not coalesce(p_acepto, false) then return da || jsonb_build_object('estado', 'aviso'); end if;
  end if;
  insert into canjes (codigo, usuario_id, xp) values (c.codigo, p_usuario, c.xp);
  update codigos set usos = usos + 1 where codigo = c.codigo;
  if c.monedas > 0 or c.doradas > 0 then
    update monedas set banco = banco + c.monedas, doradas_extra = doradas_extra + c.doradas where usuario_id = p_usuario;
    if not found then raise exception 'la cuenta no tiene monedas'; end if;
  end if;
  if c.diamantes > 0 then update creadores set diamantes = diamantes + c.diamantes where usuario_id = p_usuario; end if;
  if c.tipo = 'tester' then insert into testers (usuario_id, codigo) values (p_usuario, c.codigo) returning * into t; end if;
  return da || jsonb_build_object('estado', 'ok', 'fin', t.fin);
end $$;

-- Anota uso de un tester. Devuelve hasta cuándo se registra, o vacío si su semana ya terminó (y entonces no guarda nada).
-- p_cosas: [{ t: 'seccion' | 'juego' | 'partida' | 'accion', c: 'salon', s: segundos, n: veces }]
create or replace function public.anotar_tester(p_usuario uuid, p_cosas jsonb) returns timestamptz
language plpgsql set search_path = public as $$
declare t testers;
begin
  select * into t from testers where usuario_id = p_usuario and salio is null and fin > now() order by fin desc limit 1;
  if not found then return null; end if;
  if random() < 0.01 then delete from actividad_tester where hora < now() - interval '90 days'; end if;
  insert into actividad_tester as a (tester, hora, tipo, cosa, segundos, veces)
    select t.id, date_trunc('hour', now()), x.t, x.c, least(3600, sum(greatest(0, least(600, coalesce(x.s, 0))))), least(1000, sum(greatest(0, least(100, coalesce(x.n, 0)))))
    from jsonb_to_recordset(case when jsonb_typeof(p_cosas) = 'array' then p_cosas else '[]'::jsonb end) x(t text, c text, s int, n int)
    where x.t in ('seccion', 'juego', 'partida', 'accion') and x.c ~ '^[a-z0-9-]{1,40}$'
    group by x.t, x.c limit 60
  on conflict (tester, hora, tipo, cosa) do update
    set segundos = least(3600, a.segundos + excluded.segundos), veces = least(10000, a.veces + excluded.veces), ultimo = now();
  return t.fin;
end $$;

-- El reporte: un renglón por tester de un grupo (o de todos), con sus 7 días. Los días son tramos de 24 horas desde que canjeó.
create or replace function public.reporte_testers(p_grupo text default null) returns jsonb
language sql stable set search_path = public as $$
  select coalesce(jsonb_agg(r.fila order by r.inicio desc), '[]'::jsonb) from (
    select t.inicio, jsonb_build_object(
      'id', t.id, 'usuario', t.usuario_id, 'nombre', p.nombre_visible, 'codigo', t.codigo, 'grupo', c.grupo, 'apodo', c.descripcion,
      'inicio', t.inicio, 'fin', t.fin, 'salio', t.salio,
      'dias', (select coalesce(jsonb_object_agg(d.dia, d.seg), '{}'::jsonb) from (
        select least(7, 1 + floor(extract(epoch from greatest(a.hora, t.inicio) - t.inicio) / 86400)::int) dia, sum(a.segundos) seg from actividad_tester a where a.tester = t.id group by 1) d),
      'uso', (select coalesce(jsonb_agg(jsonb_build_object('t', u.tipo, 'c', u.cosa, 's', u.seg, 'n', u.veces) order by u.seg desc, u.veces desc), '[]'::jsonb) from (
        select a.tipo, a.cosa, sum(a.segundos) seg, sum(a.veces) veces from actividad_tester a where a.tester = t.id group by 1, 2) u),
      'ultimo', (select jsonb_build_object('t', a.tipo, 'c', a.cosa, 'en', a.ultimo) from actividad_tester a where a.tester = t.id and a.tipo in ('seccion', 'juego') order by a.ultimo desc, a.segundos desc limit 1),
      'errores', (select coalesce(jsonb_agg(jsonb_build_object('donde', e.juego, 'texto', e.texto, 'estado', e.estado, 'valido', e.valido, 'creado', e.creado) order by e.creado), '[]'::jsonb)
        from reportes e where e.usuario_id = t.usuario_id and e.juego <> 'conducta' and e.creado between t.inicio and coalesce(t.salio, t.fin)),
      'hype', (select coalesce(jsonb_agg(distinct h.k), '[]'::jsonb) from progreso g
        cross join lateral (select * from jsonb_each_text(case when jsonb_typeof(g.estado #> '{cont,hypeSalon}') = 'object' then g.estado #> '{cont,hypeSalon}' else '{}'::jsonb end)
          union all select * from jsonb_each_text(case when jsonb_typeof(g.estado #> '{cont,hypeJuegos}') = 'object' then g.estado #> '{cont,hypeJuegos}' else '{}'::jsonb end)) h(k, v)
        where g.usuario_id = t.usuario_id and h.v between to_char(t.inicio at time zone 'America/Mexico_City', 'YYYY-MM-DD') and to_char(coalesce(t.salio, t.fin) at time zone 'America/Mexico_City', 'YYYY-MM-DD')),
      'hypeProyectos', (select count(*) from inc_hype i where i.usuario_id = t.usuario_id and i.creado between t.inicio and coalesce(t.salio, t.fin))
    ) fila
    from testers t join perfiles p on p.id = t.usuario_id join codigos c on c.codigo = t.codigo
    where p_grupo is null or c.grupo = p_grupo
    order by t.inicio desc limit 200
  ) r;
$$;
revoke execute on function public.canjear_codigo(text, uuid, boolean), public.anotar_tester(uuid, jsonb), public.reporte_testers(text) from public, anon, authenticated;
grant execute on function public.canjear_codigo(text, uuid, boolean), public.anotar_tester(uuid, jsonb), public.reporte_testers(text) to service_role;
