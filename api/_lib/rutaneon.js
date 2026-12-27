// Persever Z en la cuenta: neones, autos, adornos, cajas, misiones y trofeos. Vive en la tabla «guardados» (juego «ruta-neon»), pero solo la escribe este archivo:
// el teléfono no puede mandar un garaje hecho a mano (nube.js no acepta este juego).
// El premio sale de volver a jugar la partida en el servidor, y cada partida se cobra una sola vez.
// Una ranura por temporada: «garaje» es la del estreno y «garaje2» la actual (el 24-dic-2026 todos empezaron de cero). La vieja no se borra. El teléfono dice su temporada:
// quien tenga abierta una página de antes sigue en la suya, y cada partida se paga en la temporada de las reglas con que se jugó.
// Todos los pedidos llevan además «temporada»; sin ella, es la 1.
//   POST /api/progreso { accion: 'ruta-leer' }                          → { garaje, nuevo }
//   POST /api/progreso { accion: 'ruta-comprar', auto }                 → { garaje, r }
//   POST /api/progreso { accion: 'ruta-elegir', auto }
//   POST /api/progreso { accion: 'ruta-vestir', auto, look }
//   POST /api/progreso { accion: 'ruta-abrir', caja }
//   POST /api/progreso { accion: 'ruta-perfil', trofeo }                → lleva el casco o la copa al perfil de Genesis (y a la repisa, si hay lugar)
//   POST /api/progreso { accion: 'ruta-adoptar', garaje }               → lo jugado sin cuenta en este teléfono, una vez y solo si cuadra
import { sb } from './supabase.js';
import { cambiarProgresoDe } from './progreso.js';
import { HUECOS } from '../../comun/vitrina.js';
import * as G from '../../juegos/ruta-neon/garaje.js';
import { lugarFinal } from '../../juegos/ruta-neon/sim.js';

const RANURA = { 1: 'garaje', [G.TEMPORADA]: G.LUGAR }, filtro = (u, t) => `usuario_id=eq.${u.id}&juego=eq.ruta-neon&ranura=eq.${RANURA[t]}`;
const hoy = () => Math.floor(Date.now() / 864e5); // número de día: fecha de los trofeos
async function leer(u, t) {
  const [f] = await sb(`guardados?select=datos,version&${filtro(u, t)}`); let x = null; try { x = f ? JSON.parse(f.datos) : null; } catch { /* dañado: empieza de nuevo */ }
  const p = G.normalizar(x); if (t === 1 && !p.autos.includes('neon')) p.autos.push('neon'); // en el estreno también era gratis
  return { p, version: f ? f.version : 0 };
}
// Guarda solo si nadie guardó después de leer. Devuelve si se pudo.
async function escribir(u, p, version, t) {
  const datos = JSON.stringify(p), actualizado = new Date().toISOString(), cab = { Prefer: 'return=representation' };
  const r = version > 0 ? await sb(`guardados?${filtro(u, t)}&version=eq.${version}&select=version`, { method: 'PATCH', headers: cab, body: JSON.stringify({ datos, version: version + 1, actualizado }) })
    : await sb('guardados?on_conflict=usuario_id,juego,ranura&select=version', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=representation' }, body: JSON.stringify({ usuario_id: u.id, juego: 'ruta-neon', ranura: RANURA[t], datos, version: 1, actualizado }) });
  return r.length > 0;
}
// Lee, cambia y guarda; si otro pedido se adelantó, vuelve a empezar con lo más reciente.
async function cambiar(u, t, f) {
  for (let k = 0; k < 5; k += 1) { const { p, version } = await leer(u, t), r = f(p, version); if (r.error) return { r, garaje: p }; if (await escribir(u, p, version, t)) return { r, garaje: p }; }
  throw new Error('El garaje está ocupado.');
}

// Pone el trofeo en el primer lugar vacío de la repisa del perfil. Si está llena, queda entre tus objetos y lo acomodas tú.
async function aLaRepisa(u, id) {
  let puesto = false;
  try {
    await cambiarProgresoDe(u.id, (s) => { const v = s.vitrina || {}, d = Array.from({ length: HUECOS }, (_, k) => (Array.isArray(v.decoracion) && v.decoracion[k]) || null), k = d.indexOf(null); puesto = d.includes(id); if (!puesto && k >= 0) { d[k] = id; puesto = true; s.vitrina = { ...v, decoracion: d }; } return { xp: 0, insignias: [], detalle: [] }; });
  } catch { return false; }
  return puesto;
}
// Trofeos que alguien llevó a su perfil, como objetos de la repisa. Valen los de todas las temporadas. No se venden: son de la cuenta que los ganó.
export async function trofeosDe(uid) {
  try {
    const filas = await sb(`guardados?select=datos&usuario_id=eq.${uid}&juego=eq.ruta-neon`), hay = new Set();
    for (const f of filas) { let x = null; try { x = JSON.parse(f.datos); } catch { continue; } for (const k of Object.keys(G.normalizar(x).perfil)) hay.add(k); }
    return Object.keys(G.TROFEOS).filter((k) => hay.has(k)).map((k) => ({ id: `ruta-${k}`, nombre: G.TROFEOS[k][0], icono: '', dibujo: { tipo: `ruta-${k}` }, descripcion: G.TROFEOS[k][1] }));
  } catch { return []; }
}

export async function rutaNeon(req, res, u) {
  const b = req.body || {}, t = Number(b.temporada) === G.TEMPORADA ? G.TEMPORADA : 1, bien = (x) => res.status(200).json({ activo: true, ...x });
  try {
    if (b.accion === 'ruta-leer') { const { p, version } = await leer(u, t); return bien({ garaje: p, nuevo: !version }); }
    const hacer = { 'ruta-comprar': (p) => G.comprar(p, String(b.auto || ''), hoy()), 'ruta-elegir': (p) => G.elegir(p, String(b.auto || '')), 'ruta-vestir': (p) => G.vestir(p, String(b.auto || ''), b.look), 'ruta-abrir': (p) => G.abrir(p, Math.max(0, Math.floor(Number(b.caja) || 0))),
      'ruta-adoptar': (p, version) => { if (version) return { error: 'Tu cuenta ya tiene garaje.' }; const x = G.normalizar(b.garaje); if (!G.cuadra(x)) return { error: 'Ese garaje no cuadra.' }; Object.assign(p, x, { perfil: {} }); return { adoptado: true }; }, 'ruta-perfil': (p) => G.llevar(p, String(b.trofeo || ''), hoy()) }[b.accion];
    if (!hacer) return res.status(400).json({ error: 'Acción desconocida.' });
    const { r, garaje } = await cambiar(u, t, hacer); if (r.trofeo) r.puesto = await aLaRepisa(u, `ruta-${r.trofeo}`); return bien({ garaje, r, ...(r.error ? { error: r.error } : {}) });
  } catch { return res.status(200).json({ activo: false, error: 'No se pudo usar tu garaje.' }); }
}

// Paga una partida que el servidor acaba de volver a jugar (e = estado final, semilla = la firmada). null si no se pudo.
export async function pagarRuta(u, semilla, e) {
  try { const { r, garaje } = await cambiar(u, e.v === 1 ? 1 : G.TEMPORADA, (p) => G.cobrar(p, G.deLaPartida(e, lugarFinal(e)), semilla >>> 0, hoy())); return { r, garaje }; } catch { return null; }
}
