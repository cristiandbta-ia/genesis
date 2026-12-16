// Ruta Neón · reglas. Carrera de 3 carriles con mapas y autos (ver datos.js).
// Reglas de Genesis: todo el azar sale de azar(semilla); solo sumas, restas, multiplicaciones, divisiones y Math.floor/min/max/abs;
// una acción como máximo por paso (-1 izquierda, 1 derecha, 2 turbo; 0 es «no hizo nada»).
// El mapa y el auto salen de la semilla (la repetición es idéntica); el seno y el coseno solo se usan, si acaso, en dibujo.js.
import { azar } from '../motor.js';
import { MAPAS, AUTOS, curvaEn } from './datos.js';

export const ID = 'ruta-neon', ACCIONES = [-1, 1, 2];
export const ANCHO = 360, ALTO = 640, PASOS_POR_SEGUNDO = 60, PASOS_MAX = 60 * 75; // vertical, 75 s como máximo
export const xCarril = (c) => (c - 1) * 560; // posición lateral: la ruta va de -1000 a 1000
const TURBO_PASOS = 150, INVULNERABLE = 90;

export function crear(semilla) {
  const s = semilla >>> 0;
  return { r: azar(semilla), paso: 0, puntos: 0, fin: false, ultimo: null, mapa: s % MAPAS.length, auto: Math.floor(s / MAPAS.length) % AUTOS.length,
    carril: 1, x: 0, vel: 0, dist: 0, vidas: 3, turbo: 0, turboT: 0, inv: 0, adel: 0, sig: 3000, rivales: [] };
}

export function avanzar(e, a) {
  if (e.fin) return;
  e.ultimo = null;
  const A = AUTOS[e.auto], M = MAPAS[e.mapa];
  if (a === -1) e.carril = Math.max(0, e.carril - 1);
  if (a === 1) e.carril = Math.min(2, e.carril + 1);
  if (a === 2 && e.turbo >= 100 && e.turboT === 0) { e.turboT = TURBO_PASOS; e.turbo = 0; e.ultimo = 'turbo'; }

  // Velocidad: tope del auto, más con turbo, menos si se sale a la orilla.
  let tope = e.turboT > 0 ? Math.floor((A.vmax * 3) / 2) : A.vmax;
  if (Math.abs(e.x) > 900) tope = Math.floor(tope / 2);
  if (e.vel < tope) e.vel = Math.min(tope, e.vel + (e.turboT > 0 ? A.acel * 3 : A.acel)); else e.vel = Math.max(tope, e.vel - 1.5);

  // Lateral: va hacia su carril con el agarre del auto; la curva lo empuja hacia afuera.
  const dx = (e.carril - 1) * 560 - e.x;
  e.x += Math.max(-A.agarre, Math.min(A.agarre, dx));
  e.x -= (curvaEn(M, e.dist) * e.vel) / 200;
  e.x = Math.max(-1150, Math.min(1150, e.x));
  e.dist += e.vel;

  // Rivales: salen adelante, más seguido con el tiempo.
  if (e.dist >= e.sig) {
    e.rivales.push({ z: e.dist + 5200, c: Math.floor(e.r() * 3), v: Math.floor(A.vmax * 0.5) + Math.floor(e.r() * 8), estado: 0, k: Math.floor(e.r() * 8) });
    e.sig = e.dist + 2200 - Math.min(1100, Math.floor(e.paso / 5)) + Math.floor(e.r() * 1400);
  }
  const quedan = [];
  for (const q of e.rivales) {
    q.z += q.v;
    const dz = q.z - e.dist;
    if (q.estado === 0 && dz < 70 && dz > -70 && Math.abs(e.x - xCarril(q.c)) < 330 && e.inv === 0) {
      q.estado = 2; e.vel = Math.floor(e.vel / 3); e.vidas -= 1; e.inv = INVULNERABLE; e.ultimo = 'choque';
    } else if (q.estado === 0 && dz < -90) {
      q.estado = 1; e.adel += 1; e.turbo = Math.min(100, e.turbo + 34); if (e.ultimo !== 'choque') e.ultimo = 'adelanto';
    }
    if (dz > -1500) quedan.push(q);
  }
  e.rivales = quedan;
  if (e.turboT > 0) e.turboT -= 1;
  if (e.inv > 0) e.inv -= 1;

  e.puntos = Math.floor(e.dist / 2000) + 3 * e.adel;
  e.paso += 1;
  if (e.vidas <= 0 || e.paso >= PASOS_MAX) { e.fin = true; e.ultimo = 'fin'; }
}
