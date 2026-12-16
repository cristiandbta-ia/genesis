// Títulos y permisos de una cuenta.
//   fundador: asigna títulos, cierra temporadas, autoriza lanzamientos y tiene todo lo de administrador.
//   asociado: vinculado a la empresa; el acceso de administrador se le prende o apaga según su función.
//   interno, élite, colega: títulos visibles, sin accesos especiales.
//   administrador: acceso a la lista de usuarios, revisión de obras, códigos y alertas.
import { sb } from './supabase.js';

export const TITULOS = ['fundador', 'asociado', 'interno', 'elite', 'colega', 'administrador'];
export async function permisosDe(u) {
  if (!u) return { titulo: null, admin: false, fundador: false };
  let t = null; try { [t] = await sb(`titulos?select=titulo,admin&usuario_id=eq.${u.id}`); } catch { t = null; }
  const titulo = t ? t.titulo : null; const fundador = titulo === 'fundador';
  return { titulo, fundador, admin: fundador || titulo === 'administrador' || Boolean(t && t.admin) };
}
// Títulos de varias cuentas a la vez (para mostrarlos junto al nombre en las tablas).
export async function titulosDe(ids) {
  const unicos = [...new Set(ids.filter(Boolean))]; if (!unicos.length) return {};
  try { return Object.fromEntries((await sb(`titulos?select=usuario_id,titulo&usuario_id=in.(${unicos.join(',')})&titulo=not.is.null`)).map((x) => [x.usuario_id, x.titulo])); }
  catch { return {}; }
}
