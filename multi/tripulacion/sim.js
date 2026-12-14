// Tripulación · cooperativo. Una nave, cuatro puestos repartidos entre los jugadores.
import { azar } from '../../juegos/motor.js';
export const ANCHO = 360, ALTO = 640, CARRILES = 6, NAVE_Y = 560, PISO_Y = 620, PASOS_MAX = 60 * 60 * 20;
export const ACCIONES = [1, 2, 3, 4, 5, 6]; // izquierda, derecha, empezar a disparar, escudo, reparar, dejar de disparar
export const PUESTOS = ['piloto', 'artillero', 'escudo', 'mecanico'];
export const xCarril = (c) => (ANCHO / CARRILES) * (c + 0.5);
const PERMISO = { 1: 'piloto', 2: 'piloto', 3: 'artillero', 4: 'escudo', 5: 'mecanico', 6: 'artillero' };
export const puestosDe = (j, n) => PUESTOS.filter((_, k) => k % n === j);

// Botones en dos filas para el pulgar: arriba los de vez en cuando (escudo, reparar),
// abajo los de siempre: mover a la izquierda y derecha, y FUEGO grande (se mantiene presionado).
export function controles(j, n) {
  const p = puestosDe(j, n); const b = [];
  if (p.includes('escudo')) b.push({ etiqueta: 'ESCUDO', accion: 4, aria: 'Activar el escudo', fila: 1, ancho: 2 });
  if (p.includes('mecanico')) b.push({ etiqueta: 'REPARAR', accion: 5, aria: 'Reparar el casco', fila: 1, ancho: 2 });
  if (p.includes('piloto')) b.push({ etiqueta: '◀', accion: 1, aria: 'Mover la nave a la izquierda', fila: 2 }, { etiqueta: '▶', accion: 2, aria: 'Mover la nave a la derecha', fila: 2 });
  if (p.includes('artillero')) b.push({ etiqueta: 'FUEGO', accion: 3, soltar: 6, aria: 'Disparar: mantén presionado', fila: 2, ancho: 2, principal: true });
  return b;
}

export function crear(semilla, n) {
  return { r: azar(semilla), n, paso: 0, carril: 2, x: xCarril(2), casco: 5, puntos: 0, balas: [], rocas: [], arma: 0, escudo: 0, cargaEscudo: 0, cargaReparar: 0, fuego: false, nivel: 1, fin: false, ultimo: null, quien: -1 };
}

export function avanzar(e, acciones) {
  if (e.fin) return;
  e.ultimo = null;
  for (let j = 0; j < e.n; j += 1) {
    const a = acciones[j]; if (!a || !puestosDe(j, e.n).includes(PERMISO[a])) continue;
    if (a === 1 || a === 2) e.carril = Math.max(0, Math.min(CARRILES - 1, e.carril + (a === 1 ? -1 : 1)));
    else if (a === 3) e.fuego = true;
    else if (a === 6) e.fuego = false;
    else if (a === 4 && e.cargaEscudo === 0) { e.escudo = 120; e.cargaEscudo = 480; e.ultimo = 'escudo'; }
    else if (a === 5 && e.cargaReparar === 0 && e.casco < 5) { e.casco += 1; e.cargaReparar = 600; e.ultimo = 'reparar'; }
  }
  // Mientras FUEGO esté presionado, la nave dispara sola cada 12 pasos.
  if (e.fuego && e.arma === 0) { e.balas.push({ c: e.carril, y: NAVE_Y - 26 }); e.arma = 12; }
  for (const k of ['arma', 'escudo', 'cargaEscudo', 'cargaReparar']) if (e[k] > 0) e[k] -= 1;
  e.x += Math.max(-16, Math.min(16, xCarril(e.carril) - e.x));
  e.nivel = 1 + Math.floor(e.paso / 1200);
  const cada = Math.max(22, 70 - e.nivel * 6);
  if (e.paso % cada === 0) {
    const t = e.r(); const hp = t < 0.6 ? 1 : t < 0.9 ? 2 : 3;
    e.rocas.push({ c: Math.floor(e.r() * CARRILES), y: -30, hp, max: hp, vel: 1.2 + e.nivel * 0.2 + (hp === 1 ? 0.4 : 0), golpe: 0 });
  }
  for (const b of e.balas) b.y -= 11;
  for (const r of e.rocas) { r.y += r.vel; if (r.golpe > 0) r.golpe -= 1; }
  for (const b of e.balas) for (const r of e.rocas) {
    if (r.hp > 0 && !b.gastada && r.c === b.c && Math.abs(r.y - b.y) < 14 + r.max * 5) { b.gastada = true; r.hp -= 1; r.golpe = 6; if (r.hp === 0) { e.puntos += r.max * 2 - 1; e.ultimo = 'boom'; } }
  }
  for (const r of e.rocas) {
    if (r.hp <= 0) continue;
    const choca = r.c === e.carril && r.y >= NAVE_Y - 28 && r.y <= NAVE_Y + 18;
    if (choca || r.y > PISO_Y) { r.hp = 0; if (e.escudo > 0 && choca) { e.ultimo = 'bloqueo'; e.puntos += 1; } else { e.casco -= 1; e.ultimo = 'golpe'; } }
  }
  e.balas = e.balas.filter((b) => !b.gastada && b.y > -20);
  e.rocas = e.rocas.filter((r) => r.hp > 0);
  e.paso += 1;
  if (e.casco <= 0 || e.paso >= PASOS_MAX) { e.fin = true; e.resultado = `La nave aguantó hasta el nivel ${e.nivel}: ${e.puntos} puntos en equipo.`; }
}
