// Conexión («En línea» o última conexión) y avisos de seguidores nuevos.
// Los avisos salen de la tabla seguidores: no se guardan aparte; hasta dónde los viste lo recuerda el teléfono.
// La conexión vive en «presencia» (supabase/presencia.sql) y es visible siempre: no se puede ocultar.
// Las cuentas de niño no tienen avisos ni muestran su conexión.
import { sb } from './supabase.js';
import { nivelDe } from '../../comun/progreso.js';
import { JUEGOS } from '../../juegos/catalogo.js';
import { MULTI } from '../../multi/catalogo.js';
import { semanaDeTester } from './testers.js';

export const PERSONA = 'usuario_id,xp,actualizado,avatar:estado->avatar,ultimoDiaJuego:estado->>ultimoDiaJuego,ultimaVisita:estado->>ultimaVisita';
// Lo más reciente entre su conexión y lo último que guardó (puede haber jugado donde aún no se anota la conexión).
export function lineaDe(id, s, tabla) {
  const a = tabla && tabla[id]; const b = s ? ultimaVez(diaDe(s), s.actualizado) : null;
  if (!a || !b || a.enLinea) return a || b;
  return (b.visto ? Date.parse(b.visto) > Date.parse(a.visto) : b.fecha > diaMexico(a.visto)) ? b : a;
}
export const EN_LINEA = 5 * 60e3; // el teléfono avisa cada 2 minutos
const TOPE = 30; const SIN_MARCA = 7 * 864e5; // la primera vez, cuentan como nuevos los de la última semana
const fechaValida = (x) => { const t = Date.parse(x || ''); return Number.isFinite(t) && t <= Date.now() + 60e3 ? new Date(t).toISOString() : null; };

// { id: { enLinea, visto, jugando } }, o null si no se pudo leer.
export async function conexiones(ids, ahora = Date.now()) {
  if (!ids.length) return {};
  try {
    const filas = await sb(`presencia?select=usuario_id,visto,jugando&usuario_id=in.(${ids.join(',')})`);
    return Object.fromEntries(filas.map((f) => {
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
const guardar = (fila) => sb('presencia?on_conflict=usuario_id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(fila) });
const esNino = async (id) => { const [p] = await sb(`perfiles?select=tipo&id=eq.${id}`); return !p || p.tipo === 'nino'; };
const marcaDe = (delTelefono) => fechaValida(delTelefono) || new Date(Date.now() - SIN_MARCA).toISOString();

// «Sigo aquí»: anota la conexión y dice cuántos seguidores nuevos hay desde que viste tus avisos.
export async function aqui(u, desde, juego) {
  if (await esNino(u.id)) return { nuevos: 0, guarda: false };
  let guarda = true;
  try { await guardar({ usuario_id: u.id, visto: new Date().toISOString(), jugando: juegoValido(juego) }); } catch (_) { guarda = false; }
  const [nuevos, tester] = await Promise.all([sb(`seguidores?select=seguidor&seguido=eq.${u.id}&creado=gt.${encodeURIComponent(marcaDe(desde))}&limit=100`), semanaDeTester(u.id)]);
  return { nuevos: nuevos.length, guarda, ...(tester ? { tester } : {}) }; // tester: hasta cuándo se registra su semana de prueba
}

export async function avisosDe(u, desde) {
  if (await esNino(u.id)) return { avisos: [] };
  const marca = Date.parse(marcaDe(desde));
  const mios = await sb(`seguidores?select=seguidor,creado&seguido=eq.${u.id}&order=creado.desc&limit=${TOPE}`);
  if (!mios.length) return { avisos: [] };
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
  return { avisos };
}
