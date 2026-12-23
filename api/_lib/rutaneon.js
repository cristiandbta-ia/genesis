// Ruta Neón en la cuenta: neones, autos, adornos, cajas, misiones y trofeos. Vive en la tabla «guardados» (juego «ruta-neon», ranura «garaje»),
// pero solo la escribe este archivo: el teléfono no puede mandar un garaje hecho a mano (nube.js no acepta este juego).
// El premio sale de volver a jugar la partida en el servidor, y cada partida se cobra una sola vez.
//   POST /api/progreso { accion: 'ruta-leer' }                          → { garaje, nuevo }
//   POST /api/progreso { accion: 'ruta-comprar', auto }                 → { garaje, r }
//   POST /api/progreso { accion: 'ruta-elegir', auto }
//   POST /api/progreso { accion: 'ruta-vestir', auto, look }
//   POST /api/progreso { accion: 'ruta-abrir', caja }
//   POST /api/progreso { accion: 'ruta-adoptar', garaje }               → lo jugado sin cuenta en este teléfono, una vez y solo si cuadra
import { sb } from './supabase.js';
import * as G from '../../juegos/ruta-neon/garaje.js';
import { lugarFinal } from '../../juegos/ruta-neon/sim.js';

const FILTRO = (u) => `usuario_id=eq.${u.id}&juego=eq.ruta-neon&ranura=eq.garaje`;
const hoy = () => Math.floor(Date.now() / 864e5); // número de día: fecha de los trofeos
async function leer(u) {
  const [f] = await sb(`guardados?select=datos,version&${FILTRO(u)}`); let x = null; try { x = f ? JSON.parse(f.datos) : null; } catch { /* dañado: empieza de nuevo */ }
  return { p: G.normalizar(x), version: f ? f.version : 0 };
}
// Guarda solo si nadie guardó después de leer. Devuelve si se pudo.
async function escribir(u, p, version) {
  const datos = JSON.stringify(p), actualizado = new Date().toISOString(), cab = { Prefer: 'return=representation' };
  const r = version > 0 ? await sb(`guardados?${FILTRO(u)}&version=eq.${version}&select=version`, { method: 'PATCH', headers: cab, body: JSON.stringify({ datos, version: version + 1, actualizado }) })
    : await sb('guardados?on_conflict=usuario_id,juego,ranura&select=version', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=representation' }, body: JSON.stringify({ usuario_id: u.id, juego: 'ruta-neon', ranura: 'garaje', datos, version: 1, actualizado }) });
  return r.length > 0;
}
// Lee, cambia y guarda; si otro pedido se adelantó, vuelve a empezar con lo más reciente.
async function cambiar(u, f) {
  for (let k = 0; k < 5; k += 1) { const { p, version } = await leer(u), r = f(p, version); if (r.error) return { r, garaje: p }; if (await escribir(u, p, version)) return { r, garaje: p }; }
  throw new Error('El garaje está ocupado.');
}

export async function rutaNeon(req, res, u) {
  const b = req.body || {}, bien = (x) => res.status(200).json({ activo: true, ...x });
  try {
    if (b.accion === 'ruta-leer') { const { p, version } = await leer(u); return bien({ garaje: p, nuevo: !version }); }
    const hacer = { 'ruta-comprar': (p) => G.comprar(p, String(b.auto || ''), hoy()), 'ruta-elegir': (p) => G.elegir(p, String(b.auto || '')), 'ruta-vestir': (p) => G.vestir(p, String(b.auto || ''), b.look), 'ruta-abrir': (p) => G.abrir(p, Math.max(0, Math.floor(Number(b.caja) || 0))),
      'ruta-adoptar': (p, version) => { if (version) return { error: 'Tu cuenta ya tiene garaje.' }; const x = G.normalizar(b.garaje); if (!G.cuadra(x)) return { error: 'Ese garaje no cuadra.' }; Object.assign(p, x); return { adoptado: true }; } }[b.accion];
    if (!hacer) return res.status(400).json({ error: 'Acción desconocida.' });
    const { r, garaje } = await cambiar(u, hacer); return bien({ garaje, r, ...(r.error ? { error: r.error } : {}) });
  } catch { return res.status(200).json({ activo: false, error: 'No se pudo usar tu garaje.' }); }
}

// Paga una partida que el servidor acaba de volver a jugar (e = estado final, semilla = la firmada). null si no se pudo.
export async function pagarRuta(u, semilla, e) {
  try { const { r, garaje } = await cambiar(u, (p) => G.cobrar(p, G.deLaPartida(e, lugarFinal(e)), semilla >>> 0, hoy())); return { r, garaje }; } catch { return null; }
}
