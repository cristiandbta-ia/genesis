-- Cierre del acceso directo a la base (dic 2026). Se puede correr más de una vez; no toca datos.
-- Génesis lee y escribe siempre desde su servidor (service_role). El navegador solo usa la clave pública para las salas en
-- tiempo real, que no pasan por tablas. Por eso las claves públicas (anon y authenticated) no necesitan ningún permiso aquí.
-- Para volver atrás: grant select on public.perfiles, public.monedas, public.retos, public.marcas, public.libros, public.temporadas, public.titulos, public.anuncios_config to anon, authenticated;
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
-- Lo que se cree después nace cerrado: cada tabla o función nueva se abre a mano solo si hace falta.
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public revoke execute on functions from anon, authenticated;
alter default privileges for role postgres revoke execute on functions from public;

-- Funciones sin ruta de búsqueda fija (aviso de Supabase): se fija para que nadie pueda ponerles una tabla o función falsa delante.
do $$ declare f record; begin
  for f in select p.oid::regprocedure as firma from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.prokind = 'f' and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%')
  loop execute format('alter function %s set search_path = public, extensions', f.firma); end loop;
end $$;
