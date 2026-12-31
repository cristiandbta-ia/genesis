-- Reparto 80 / 15 / 5 de la Incubadora (30 dic 2026). SIN APLICAR: espera el sí de Cris.
-- Solo cambia inc_dar_hype: a los jugadores Beta les toca 15 % en vez de 10 %. Al 30 dic no hay proyectos con Hype que ajustar.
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
    select p_proyecto, usuario_id, 'hype', round(15.0 / n, 4) from inc_hype where proyecto = p_proyecto;
  return jsonb_build_object('hypes', n);
end $$;
