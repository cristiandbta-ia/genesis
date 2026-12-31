-- Las participaciones se compran también en la etapa de demo (la función solo aceptaba QA y lanzamiento, y la compra se devolvía).
-- Cambia una sola línea de inc_comprar; lo demás queda igual.
do $$
declare d text := pg_get_functiondef('public.inc_comprar(bigint, uuid, numeric)'::regprocedure);
begin
  if position('in (''qa'',''lanzamiento'')' in d) > 0 then execute replace(d, 'in (''qa'',''lanzamiento'')', 'in (''demo'',''qa'',''lanzamiento'')'); end if;
end $$;
