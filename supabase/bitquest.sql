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
