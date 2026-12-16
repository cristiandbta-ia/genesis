// Títulos y permisos de una cuenta.
//   fundador: asigna títulos, cierra temporadas, autoriza lanzamientos y tiene todo lo de administrador.
//   asociado: vinculado a la empresa; el acceso de administrador se le prende o apaga según su función.
//   interno, colega: títulos visibles, sin accesos especiales.
//   pro: jugador destacado; lo pone un fundador.
//   administrador: acceso a la lista de usuarios, revisión de obras, códigos y alertas.
// Élite llega sola y solo sube (nunca baja):
//   C: quedar en el top semanal (30) de alguna máquina arcade.
//   B: estar en el top histórico (Libre, 50) de alguna máquina cuando cierra el mes.
//   A: quedar en el top 10 semanal de todas las máquinas arcade la misma semana.
//   S: quedar en el top 10 de la moneda dorada de alguna máquina al cerrar la temporada.
import { sb } from './supabase.js';

export const TITULOS = ['fundador', 'asociado', 'interno', 'pro', 'colega', 'administrador'];
export const ELITES = ['C', 'B', 'A', 'S'];
export async function permisosDe(u) {
  if (!u) return { titulo: null, elite: null, admin: false, fundador: false };
  let t = null; try { [t] = await sb(`titulos?select=titulo,admin,elite&usuario_id=eq.${u.id}`); } catch { t = null; }
  const titulo = t ? t.titulo : null; const fundador = titulo === 'fundador';
  return { titulo, elite: (t && t.elite) || null, fundador, admin: fundador || titulo === 'administrador' || Boolean(t && t.admin) };
}
// Títulos y Élite de varias cuentas a la vez (para mostrarlos junto al nombre en las tablas).
export async function titulosDe(ids) {
  const unicos = [...new Set(ids.filter(Boolean))]; if (!unicos.length) return {};
  try {
    const filas = await sb(`titulos?select=usuario_id,titulo,elite&usuario_id=in.(${unicos.join(',')})`);
    return Object.fromEntries(filas.filter((x) => x.titulo || x.elite).map((x) => [x.usuario_id, { titulo: x.titulo || null, elite: x.elite || null }]));
  } catch { return {}; }
}
// Sube el nivel de Élite de una cuenta si el nuevo es más alto. Nunca lo baja.
export async function subirElite(usuarioId, nivel) {
  if (!usuarioId || !ELITES.includes(nivel)) return false;
  try {
    const [t] = await sb(`titulos?select=elite&usuario_id=eq.${usuarioId}`);
    if (t && ELITES.indexOf(t.elite) >= ELITES.indexOf(nivel)) return false;
    await sb('titulos?on_conflict=usuario_id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ usuario_id: usuarioId, elite: nivel, actualizado: new Date().toISOString() }) });
    return true;
  } catch { return false; }
}
