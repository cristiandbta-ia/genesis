// Colores · cooperativo. Cada jugador atrapa solo lo de su color; la estrella blanca necesita a dos juntos.
import { azar } from '../../juegos/motor.js';
export const ANCHO = 360, ALTO = 640, CARRILES = 6, LINEA_Y = 570, PASOS_MAX = 60 * 60 * 20;
export const ACCIONES = [1, 2];
export const xCarril = (c) => (ANCHO / CARRILES) * (c + 0.5);
export const controles = () => [{ etiqueta: '◀', accion: 1, aria: 'Mover a la izquierda' }, { etiqueta: '▶', accion: 2, aria: 'Mover a la derecha' }];

export function crear(semilla, n) {
  const carriles = Array.from({ length: n }, (_, j) => Math.min(CARRILES - 1, j * 2 + (n === 1 ? 2 : 0)));
  return { r: azar(semilla), n, paso: 0, carriles, vidas: 5, puntos: 0, objs: [], nivel: 1, fin: false, ultimo: null };
}

export function avanzar(e, acciones) {
  if (e.fin) return;
  e.ultimo = null;
  for (let j = 0; j < e.n; j += 1) { const a = acciones[j]; if (a === 1 || a === 2) e.carriles[j] = Math.max(0, Math.min(CARRILES - 1, e.carriles[j] + (a === 1 ? -1 : 1))); }
  e.nivel = 1 + Math.floor(e.paso / 1200);
  const vel = Math.min(7, 2 + e.nivel * 0.4);
  const cada = Math.max(16, 50 - e.nivel * 4);
  if (e.paso % cada === 0) {
    const t = e.r(); const c = Math.floor(e.r() * CARRILES);
    // tipo: número de jugador (su color), 'bomba' o 'estrella' (con 2+ jugadores).
    const tipo = t < 0.14 ? 'bomba' : e.n >= 2 && t < 0.24 ? 'estrella' : Math.floor(e.r() * e.n);
    e.objs.push({ c, y: -20, tipo });
  }
  for (const o of e.objs) o.y += vel * (o.tipo === 'bomba' ? 1.1 : 1);
  for (const o of e.objs) {
    if (o.listo || o.y < LINEA_Y - 20) continue;
    const aqui = []; e.carriles.forEach((c, j) => { if (c === o.c) aqui.push(j); });
    if (o.y <= LINEA_Y + 20) {
      if (o.tipo === 'bomba') { if (aqui.length) { o.listo = true; e.vidas -= 1; e.ultimo = 'bomba'; } }
      else if (o.tipo === 'estrella') { if (aqui.length >= 2) { o.listo = true; e.puntos += 5; e.ultimo = 'estrella'; } }
      else if (aqui.includes(o.tipo)) { o.listo = true; e.puntos += 1; e.ultimo = 'bien'; }
    } else {
      o.listo = true;
      if (typeof o.tipo === 'number') { e.vidas -= 1; e.ultimo = 'perdida'; }
    }
  }
  e.objs = e.objs.filter((o) => !o.listo);
  e.paso += 1;
  if (e.vidas <= 0 || e.paso >= PASOS_MAX) { e.fin = true; e.resultado = `Llegaron al nivel ${e.nivel} con ${e.puntos} puntos en equipo.`; }
}
