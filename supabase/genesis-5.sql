-- Génesis recibe 5 % en todo, y reparto 80 / 15 / 5 de la Incubadora (30 dic 2026). APLICADA el 30 dic 2026, con el sí de Cris; correrla otra vez no cambia nada.
-- En una base nueva no hace falta: `esquema.sql` ya trae estos valores.
--   · Bazar (reventas, obras de arte y ofertas de monedas): de 2 a 5 %.
--   · Venta de participaciones de la Incubadora: de 0 a 5 %, a la bolsa interna. Quien compra paga lo mismo.
--   · Hype: a los jugadores Beta les toca 15 % en vez de 10 %.
-- Cambia solo esas líneas de cada función tal como está en la base; si alguna ya no es como se espera, no cambia nada.
do $genesis$
declare c record; d text;
begin
  for c in select * from (values
    ('baz_comprar',         'round(precio * 0.02, 8)',   'round(precio * 0.05, 8)'),
    ('arte_comprar',        'round(o.precio * 0.02, 8)', 'round(o.precio * 0.05, 8)'),
    ('baz_monedas_comprar', 'round(o.precio * 0.02, 8)', 'round(o.precio * 0.05, 8)'),
    ('inc_dar_hype',        'round(10.0 / n, 4)',        'round(15.0 / n, 4)'),
    ('inc_comprar',         'values (o.vendedor, 0, total, ''2000-01-03'')', 'values (o.vendedor, 0, total - round(total * 0.05, 4), ''2000-01-03'')'),
    ('inc_comprar',         'return jsonb_build_object(''total'', total', 'perform bolsa_sumar(''comun'', round(total * 0.05, 4), ''comision participaciones'');' || chr(10) || '  return jsonb_build_object(''total'', total')
  ) as x(funcion, antes, ahora) loop
    select pg_get_functiondef(p.oid) into strict d from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = c.funcion;
    if (length(d) - length(replace(d, c.antes, ''))) / length(c.antes) <> 1 then raise exception 'genesis-5: % no es como se esperaba', c.funcion; end if;
    execute replace(d, c.antes, c.ahora);
  end loop;
end $genesis$;
