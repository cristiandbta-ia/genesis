// El Hype como «me gusta»: un corazón con cuántos lleva, en la portada de cada juego que no es arcade. Se da y se quita ahí mismo.
// Es el mismo Hype de siempre (gratis, a la wishlist y con XP una sola vez): ver progreso-cliente.js.
import { cuenta } from './genesis.js';
import { hypes, darHype } from './progreso-cliente.js';

export const CORAZON = '<svg class="corazon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.500 4.300 12.900a4.900 4.900 0 0 1 0-7 4.900 4.900 0 0 1 7 0l.7.700.7-.700a4.900 4.900 0 0 1 7 0 4.900 4.900 0 0 1 0 7Z"/></svg>';
const n = (x) => Number(x).toLocaleString('es-MX');
const botones = new Set(); let mios = new Set(); let total = {}; let leido = false; const cambios = {}; // cambios: { juego: { de: 12, mas: 1 } }, mientras el total de la base aún no trae el tuyo

// Sin cuenta, tu Hype vive en este teléfono y la base no lo suma: aquí se ve sumado.
function cuantos(juego) {
  const de = total[juego] || 0; const c = cambios[juego]; if (c && c.de !== de) delete cambios[juego];
  return Math.max(0, de + (cuenta.actual() ? (cambios[juego] || { mas: 0 }).mas : Number(mios.has(juego))));
}
function pintar(b) {
  const dado = mios.has(b.dataset.like); const x = cuantos(b.dataset.like);
  b.classList.toggle('dado', dado); b.setAttribute('aria-pressed', String(dado)); b.innerHTML = CORAZON;
  if (b.alPintar) b.append(b.alPintar(dado)); if (x) { const t = document.createElement('b'); t.textContent = n(x); b.append(t); }
  b.setAttribute('aria-label', `${dado ? 'Diste Hype a' : 'Dar Hype a'} ${b.nombre}${x ? `, lleva ${n(x)}` : ''}`);
}
const pintarTodos = () => { for (const b of botones) if (b.isConnected) pintar(b); else if (b.puesto) botones.delete(b); else pintar(b); };
// alPintar(dado): texto junto al corazón. alCambiar(dado, listo): para quien quiera decir algo más.
export function botonLike(juego, nombre, { clase = 'like', alPintar = null, alCambiar = null } = {}) {
  const b = document.createElement('button'); b.type = 'button'; b.className = clase; b.dataset.like = juego; b.nombre = nombre; b.alPintar = alPintar; b.disabled = !leido; pintar(b); botones.add(b);
  b.addEventListener('click', async () => {
    const dar = !mios.has(juego); for (const x of botones) if (x.dataset.like === juego) x.disabled = true;
    const r = await darHype(juego, dar);
    if (r) { if (dar) mios.add(juego); else mios.delete(juego); if (r.deCuenta) { const c = cambios[juego]; const mas = (c ? c.mas : 0) + (dar ? 1 : -1); if (mas) cambios[juego] = { de: total[juego] || 0, mas }; else delete cambios[juego]; } }
    for (const x of botones) if (x.dataset.like === juego) x.disabled = false; pintarTodos();
    if (alCambiar) alCambiar(dar, Boolean(r)); else if (!r) { b.textContent = 'No se guardó'; setTimeout(() => pintar(b), 2000); }
  });
  return b;
}
export function ponerTotales(juegos) { total = Object.fromEntries(Object.entries(juegos || {}).map(([k, v]) => [k, v.hype || 0])); pintarTodos(); }
// Lee a cuáles ya les diste. Devuelve lo mismo que hypes().
export async function leerMios() {
  const h = await hypes(); leido = true; mios = new Set(h.todos); if (!cuenta.actual()) for (const k of Object.keys(cambios)) delete cambios[k];
  for (const b of botones) { b.disabled = false; if (b.isConnected) b.puesto = true; } pintarTodos(); return h;
}
