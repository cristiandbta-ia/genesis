// Guardados por cuenta (tabla «guardados»): la partida de Querencia, Mis granjas, repeticiones y ajustes.
// Cada fila es (cuenta, juego, ranura) con un texto y un número de versión. Solo se toca lo de la cuenta con sesión.
// Escribir pide la versión que conoce el teléfono: si otro dispositivo guardó después, responde «conflicto»
// y no pisa lo más nuevo.
//   POST { accion: 'nube-leer', juego }                              → { filas: [{ ranura, datos, version, actualizado }] }
//   POST { accion: 'nube-escribir', juego, ranura, datos, base }     → { version } · 409 { conflicto, version }
//   POST { accion: 'nube-borrar', juego, ranura, base }              → { ok } · 409 { conflicto, version }
import { sb } from './supabase.js';

export const JUEGOS_NUBE = ['querencia', 'genesis'];
export const MAX_BYTES = 262144; // 256 KB por ranura
export const MAX_RANURAS = 24;   // por cuenta y juego
const RANURA = /^[A-Za-z0-9._-]{1,80}$/;
const filtro = (u, juego, ranura) => `usuario_id=eq.${u.id}&juego=eq.${juego}${ranura ? `&ranura=eq.${encodeURIComponent(ranura)}` : ''}`;

async function versionActual(u, juego, ranura) {
  const [f] = await sb(`guardados?select=version&${filtro(u, juego, ranura)}`);
  return f ? f.version : 0;
}

export async function nube(req, res, u) {
  const b = req.body || {};
  const juego = String(b.juego || '');
  if (!JUEGOS_NUBE.includes(juego)) return res.status(400).json({ error: 'Juego desconocido.' });
  try {
    if (b.accion === 'nube-leer') {
      const filas = await sb(`guardados?select=ranura,datos,version,actualizado&${filtro(u, juego)}&order=ranura.asc`);
      return res.status(200).json({ activo: true, filas });
    }
    const ranura = String(b.ranura || '');
    if (!RANURA.test(ranura)) return res.status(400).json({ error: 'Guardado desconocido.' });
    const base = Math.max(0, Math.floor(Number(b.base) || 0));
    if (b.accion === 'nube-escribir') {
      if (typeof b.datos !== 'string') return res.status(400).json({ error: 'Faltan los datos.' });
      if (Buffer.byteLength(b.datos, 'utf8') > MAX_BYTES) return res.status(413).json({ error: 'La partida es demasiado grande para guardarla.' });
      const ahora = new Date().toISOString();
      let fila;
      if (base > 0) {
        // Solo cambia si nadie guardó después (la versión sigue siendo la que conoce el teléfono).
        [fila] = await sb(`guardados?${filtro(u, juego, ranura)}&version=eq.${base}&select=version`, {
          method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ datos: b.datos, version: base + 1, actualizado: ahora }),
        });
      } else {
        const hay = await sb(`guardados?select=ranura&${filtro(u, juego)}&limit=${MAX_RANURAS}`);
        if (hay.length >= MAX_RANURAS) return res.status(400).json({ error: 'Tienes demasiados guardados en este juego.' });
        [fila] = await sb('guardados?on_conflict=usuario_id,juego,ranura&select=version', {
          method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=representation' },
          body: JSON.stringify({ usuario_id: u.id, juego, ranura, datos: b.datos, version: 1, actualizado: ahora }),
        });
      }
      if (fila) return res.status(200).json({ activo: true, version: fila.version });
      return res.status(409).json({ activo: true, conflicto: true, version: await versionActual(u, juego, ranura) });
    }
    if (b.accion === 'nube-borrar') {
      const borradas = await sb(`guardados?${filtro(u, juego, ranura)}${base > 0 ? `&version=eq.${base}` : ''}&select=ranura`, { method: 'DELETE', headers: { Prefer: 'return=representation' } });
      if (borradas.length || base === 0) return res.status(200).json({ activo: true, ok: true });
      const v = await versionActual(u, juego, ranura);
      if (!v) return res.status(200).json({ activo: true, ok: true }); // ya no estaba
      return res.status(409).json({ activo: true, conflicto: true, version: v });
    }
    return res.status(400).json({ error: 'Acción desconocida.' });
  } catch (e) {
    return res.status(200).json({ activo: false, error: 'No se pudo usar el guardado de la cuenta.' });
  }
}
