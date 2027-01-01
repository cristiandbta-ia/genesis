// Guardados por cuenta (tabla «guardados»): la partida de Querencia, Mis granjas, el avance de Mazmorras Maker, repeticiones y ajustes.
// Cada fila es (cuenta, juego, ranura) con un texto y un número de versión. Solo se toca lo de la cuenta con sesión.
// Escribir pide la versión que conoce el teléfono: si otro dispositivo guardó después, responde «conflicto»
// y no pisa lo más nuevo.
//   POST { accion: 'nube-leer', juego }                              → { filas: [{ ranura, datos, version, actualizado }] }
//   POST { accion: 'nube-escribir', juego, ranura, datos, base }     → { version } · 409 { conflicto, version }
//   POST { accion: 'nube-borrar', juego, ranura, base }              → { ok } · 409 { conflicto, version }
//   POST { accion: 'nube-varias', juego, cambios: [{ ranura, datos | null, base }] } → { resultados } (un pedido para todo)
import { sb } from './supabase.js';

export const JUEGOS_NUBE = ['querencia', 'genesis', 'mazmorras'];
export const MAX_BYTES = 262144; // 256 KB por ranura
export const MAX_RANURAS = 24;   // por cuenta y juego
const RANURA = /^[A-Za-z0-9._-]{1,80}$/;
const filtro = (u, juego, ranura) => `usuario_id=eq.${u.id}&juego=eq.${juego}${ranura ? `&ranura=eq.${encodeURIComponent(ranura)}` : ''}`;

async function versionActual(u, juego, ranura) {
  const [f] = await sb(`guardados?select=version&${filtro(u, juego, ranura)}`);
  return f ? f.version : 0;
}

// Una escritura o un borrado: { estado, version } · { estado: 409, conflicto, version } · { estado: 4xx, error }.
async function escribir(u, juego, ranura, datos, base) {
  if (!RANURA.test(ranura)) return { estado: 400, error: 'Guardado desconocido.' };
  if (typeof datos !== 'string') return { estado: 400, error: 'Faltan los datos.' };
  if (Buffer.byteLength(datos, 'utf8') > MAX_BYTES) return { estado: 413, error: 'La partida es demasiado grande para guardarla.' };
  const ahora = new Date().toISOString();
  let fila;
  if (base > 0) {
    // Solo cambia si nadie guardó después (la versión sigue siendo la que conoce el teléfono).
    [fila] = await sb(`guardados?${filtro(u, juego, ranura)}&version=eq.${base}&select=version`, {
      method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ datos, version: base + 1, actualizado: ahora }),
    });
  } else {
    const hay = await sb(`guardados?select=ranura&${filtro(u, juego)}&limit=${MAX_RANURAS}`);
    if (hay.length >= MAX_RANURAS) return { estado: 400, error: 'Tienes demasiados guardados en este juego.' };
    [fila] = await sb('guardados?on_conflict=usuario_id,juego,ranura&select=version', {
      method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=representation' },
      body: JSON.stringify({ usuario_id: u.id, juego, ranura, datos, version: 1, actualizado: ahora }),
    });
  }
  if (fila) return { estado: 200, version: fila.version };
  return { estado: 409, conflicto: true, version: await versionActual(u, juego, ranura) };
}
async function borrar(u, juego, ranura, base) {
  if (!RANURA.test(ranura)) return { estado: 400, error: 'Guardado desconocido.' };
  const borradas = await sb(`guardados?${filtro(u, juego, ranura)}${base > 0 ? `&version=eq.${base}` : ''}&select=ranura`, { method: 'DELETE', headers: { Prefer: 'return=representation' } });
  if (borradas.length || base === 0) return { estado: 200, ok: true };
  const v = await versionActual(u, juego, ranura);
  if (!v) return { estado: 200, ok: true }; // ya no estaba
  return { estado: 409, conflicto: true, version: v };
}
const baseDe = (x) => Math.max(0, Math.floor(Number(x) || 0));
const enviar = (res, { estado, ...r }) => res.status(estado).json({ activo: true, ...r });

export async function nube(req, res, u) {
  const b = req.body || {};
  const juego = String(b.juego || '');
  if (!JUEGOS_NUBE.includes(juego)) return res.status(400).json({ error: 'Juego desconocido.' });
  try {
    if (b.accion === 'nube-leer') {
      const filas = await sb(`guardados?select=ranura,datos,version,actualizado&${filtro(u, juego)}&order=ranura.asc`);
      return res.status(200).json({ activo: true, filas });
    }
    if (b.accion === 'nube-escribir') return enviar(res, await escribir(u, juego, String(b.ranura || ''), b.datos, baseDe(b.base)));
    if (b.accion === 'nube-borrar') return enviar(res, await borrar(u, juego, String(b.ranura || ''), baseDe(b.base)));
    // Varios cambios en un solo pedido (datos null = borrar): { resultados: [{ ranura, version | ok | conflicto | error }] }.
    if (b.accion === 'nube-varias') {
      const cambios = Array.isArray(b.cambios) ? b.cambios.slice(0, 12) : [];
      const resultados = [];
      for (const c of cambios) {
        const ranura = String((c && c.ranura) || '');
        const r = c && c.datos === null ? await borrar(u, juego, ranura, baseDe(c.base)) : await escribir(u, juego, ranura, c && c.datos, baseDe(c && c.base));
        const { estado, ...resto } = r; resultados.push({ ranura, ...resto });
      }
      return res.status(200).json({ activo: true, resultados });
    }
    return res.status(400).json({ error: 'Acción desconocida.' });
  } catch (e) {
    return res.status(200).json({ activo: false, error: 'No se pudo usar el guardado de la cuenta.' });
  }
}
