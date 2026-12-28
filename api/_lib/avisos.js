// Conexión («En línea» o última conexión) y avisos de seguidores nuevos.
// Los avisos salen de la tabla seguidores: no se guardan aparte. La conexión y hasta dónde viste tus avisos viven en
// «presencia» (supabase/presencia.sql). Sin esa tabla nada se rompe: la conexión sale por día y lo visto lo recuerda el teléfono.
// Las cuentas de niño no tienen avisos ni muestran su conexión.
import { sb } from './supabase.js';
import { nivelDe } from '../../comun/progreso.js';
import { JUEGOS } from '../../juegos/catalogo.js';
import { MULTI } from '../../multi/catalogo.js';

export const PERSONA = 'usuario_id,xp,actualizado,avatar:estado->avatar,ultimoDiaJuego:estado->>ultimoDiaJuego,ultimaVisita:estado->>ultimaVisita';
export const lineaDe = (id, s, tabla) => (tabla && tabla[id]) || (s ? ultimaVez(diaDe(s), s.actualizado) : null);
export const EN_LINEA = 5 * 60e3; // el teléfono avisa cada 2 minutos
const TOPE = 30; const SIN_MARCA = 7 * 864e5; // la primera vez, cuentan como nuevos los de la última semana
const fechaValida = (x) => { const t = Date.parse(x || ''); return Number.isFinite(t) && t <= Date.now() + 60e3 ? new Date(t).toISOString() : null; };

// { id: { enLinea, visto } | { oculta: true } }, o null si la tabla aún no existe.
export async function conexiones(ids, ahora = Date.now()) {
  if (!ids.length) return {};
  try {
    const filas = await sb(`presencia?select=usuario_id,visto,oculta,jugando&usuario_id=in.(${ids.join(',')})`);
    return Object.fromEntries(filas.map((f) => {
      if (f.oculta) return [f.usuario_id, { oculta: true }];
      const enLinea = ahora - Date.parse(f.visto) < EN_LINEA;
      return [f.usuario_id, { enLinea, visto: f.visto, ...(enLinea && f.jugando ? { jugando: f.jugando } : {}) }];
    }));
  } catch (_) { return null; }
}
// Sin la tabla (o sin fila todavía): lo último que guardó su progreso. Esa hora solo vale si es del mismo día en que jugó o entró:
// si es de después, la movió otra persona (una compra, el equipo) y entonces solo se sabe el día.
const diaMexico = (x) => new Date(x).toLocaleDateString('en-CA', { timeZone: 'America/Mexico_City' });
export function ultimaVez(dia, actualizado) {
  if (!dia) return null;
  return actualizado && diaMexico(actualizado) === dia ? { enLinea: false, visto: actualizado } : { fecha: dia };
}
export const diaDe = (s) => [s.ultimoDiaJuego, s.ultimaVisita].filter(Boolean).sort().pop() || null;
const juegoValido = (j) => ([...JUEGOS, ...MULTI].some((x) => x.id === j) ? j : null);
const guardar = (fila) => sb('presencia?on_conflict=usuario_id&select=avisos_vistos,oculta', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=representation' }, body: JSON.stringify(fila) });
const esNino = async (id) => { const [p] = await sb(`perfiles?select=tipo&id=eq.${id}`); return !p || p.tipo === 'nino'; };
const marcaDe = (deLaTabla, delTelefono) => deLaTabla || fechaValida(delTelefono) || new Date(Date.now() - SIN_MARCA).toISOString();

// «Sigo aquí»: anota la conexión y dice cuántos seguidores nuevos hay desde que viste tus avisos.
export async function aqui(u, desde, juego) {
  if (await esNino(u.id)) return { nuevos: 0, guarda: false };
  let fila = null; let guarda = true;
  try { [fila] = await guardar({ usuario_id: u.id, visto: new Date().toISOString(), jugando: juegoValido(juego) }); } catch (_) { guarda = false; }
  const nuevos = await sb(`seguidores?select=seguidor&seguido=eq.${u.id}&creado=gt.${encodeURIComponent(marcaDe(fila && fila.avisos_vistos, desde))}&limit=100`);
  return { nuevos: nuevos.length, guarda };
}

export async function avisosDe(u, desde) {
  if (await esNino(u.id)) return { avisos: [], guarda: false };
  let fila = null; let guarda = true;
  try { [fila] = await sb(`presencia?select=avisos_vistos&usuario_id=eq.${u.id}`); } catch (_) { guarda = false; }
  const marca = Date.parse(marcaDe(fila && fila.avisos_vistos, desde));
  const mios = await sb(`seguidores?select=seguidor,creado&seguido=eq.${u.id}&order=creado.desc&limit=${TOPE}`);
  if (!mios.length) return { avisos: [], guarda };
  const ids = mios.map((x) => x.seguidor); const en = `in.(${ids.join(',')})`;
  const [perfiles, progreso, sigo, linea] = await Promise.all([
    sb(`perfiles?select=id,nombre_visible,tipo&id=${en}`), sb(`progreso?select=${PERSONA}&usuario_id=${en}`),
    sb(`seguidores?select=seguido&seguidor=eq.${u.id}&seguido=${en}`), conexiones(ids),
  ]);
  const avisos = mios.map((x) => {
    const p = perfiles.find((y) => y.id === x.seguidor); if (!p || p.tipo === 'nino') return null;
    const s = progreso.find((y) => y.usuario_id === x.seguidor);
    return { id: x.seguidor, nombre: p.nombre_visible, nivel: nivelDe(s ? s.xp : 0).nivel, avatar: (s && s.avatar) || null, fecha: x.creado, nuevo: Date.parse(x.creado) > marca, sigo: sigo.some((y) => y.seguido === x.seguidor), linea: lineaDe(x.seguidor, s, linea) };
  }).filter(Boolean);
  return { avisos, guarda };
}

export async function marcarVistos(u) {
  if (await esNino(u.id)) return { guarda: false };
  const ahora = new Date().toISOString();
  try { await guardar({ usuario_id: u.id, visto: ahora, avisos_vistos: ahora }); return { guarda: true }; } catch (_) { return { guarda: false }; }
}
export async function mostrarConexion(u, mostrar) {
  if (await esNino(u.id)) return { guarda: false };
  await guardar({ usuario_id: u.id, visto: new Date().toISOString(), oculta: !mostrar }); return { guarda: true };
}
