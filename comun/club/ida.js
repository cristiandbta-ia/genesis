// Juegos que se abren en su propia página, en la misma pestaña, y regresan al Castillo con su botón CASTILLO.
// Antes de salir se guarda dónde estabas; al volver apareces junto a esa máquina. Los demás juegos siguen en la cabina.
const CLAVE = 'genesis.castillo'; const HORAS = 12;
export const CON_REGRESO = ['ruta-neon']; // solo Persever Z; no agregar otros sin el sí de Cris
/** El enlace del juego con el camino de regreso. aqui: ruta del Castillo dentro del sitio. */
export const enlaceIda = (ruta, aqui) => `${ruta}?volver=${encodeURIComponent(aqui)}&lugar=castillo`;
/** donde: { dentro: guild o null, maquina, x, z }. datos: lo que la fuente quiera recuperar. */
export function guardaIda(donde, datos = null) { try { sessionStorage.setItem(CLAVE, JSON.stringify({ t: Date.now(), donde, datos })); } catch (_) { /* sin memoria: al volver, empieza en la entrada */ } }
/** Lo guardado, una sola vez. null si no hay, si no sirve o si ya pasó mucho. */
export function tomaIda() { try { const v = JSON.parse(sessionStorage.getItem(CLAVE) || 'null'); sessionStorage.removeItem(CLAVE); return v && v.donde && Date.now() - v.t < HORAS * 36e5 ? v : null; } catch (_) { return null; } }
/** Dónde pararse al volver: tu posición si estabas junto a la máquina; si no, frente a ella. Siempre viéndola. */
export function junto(l, d) { const cerca = Number.isFinite(d.x) && Number.isFinite(d.z) && Math.hypot(d.x - l.px, d.z - l.pz) < 1.2; const x = cerca ? d.x : l.px; const z = cerca ? d.z : l.pz; return { x, z, ry: Math.atan2(l.x - x, l.z - z) }; }
