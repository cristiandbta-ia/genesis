// Ruta Neón · reglas. Menú (carrera y auto), cuenta regresiva y carrera de 3 carriles con nitro, roces, choques y pits.
// El menú es parte de la partida: elegir con ◀ ▶ y confirmar con NITRO se guarda como acciones, así la repetición sale idéntica.
// Reglas de Genesis: todo el azar sale de azar(semilla); solo sumas, restas, multiplicaciones, divisiones y Math.floor/min/max/abs;
// una acción como máximo por paso (-1 izquierda, 1 derecha, 2 nitro; 0 es «no hizo nada»).
import { azar } from '../motor.js';
import { MAPAS, AUTOS, curvaEn, largoMapa } from './datos.js';

export const ID = 'ruta-neon', ACCIONES = [-1, 1, 2];
export const ANCHO = 360, ALTO = 640, PASOS_POR_SEGUNDO = 60, PASOS_MAX = 60 * 90; // vertical, 90 s como máximo
// Cada pantalla del menú elige sola a los 6 s; luego 3 s de cuenta y 75 s de carrera (90 s en total como máximo).
export const MENU_PASOS = 60 * 6, CUENTA_PASOS = 60 * 3, CARRERA_PASOS = 60 * 75;
export const xCarril = (c) => (c - 1) * 560; // posición lateral: la ruta va de -1000 a 1000
export const PIT_X = 1700; // centro del carril de pits, a la derecha de la ruta
export const NITRO_PASOS = 150, PARADA = 120; // nitro 2.5 s; parada en pits 2 s
const INVULNERABLE = 90;
const hacia = (x, meta, paso) => x + Math.max(-paso, Math.min(paso, meta - x));
const cruzo = (antes, ahora, punto, L) => Math.floor((antes - punto) / L) < Math.floor((ahora - punto) / L);

export function crear(semilla) {
  return { r: azar(semilla), paso: 0, puntos: 0, fin: false, ultimo: null, fase: 'mapa', menuT: 0, cuentaT: 0, carreraT: 0, mapa: 0, auto: 0,
    carril: 1, x: 0, vel: 0, dist: -700, vidas: 3, turbo: 0, turboT: 0, inv: 0, adel: 0, sig: 3000, rivales: [],
    pit: 0, pitT: 0, pitCaja: 0, pitSal: 0, roceT: 0, roceLado: 0, choqueT: 0, choqueLado: 0 };
}

// Menú y cuenta regresiva. Devuelve true mientras la carrera no ha empezado.
function antesDeCorrer(e, a) {
  if (e.fase === 'mapa' || e.fase === 'auto') {
    const clave = e.fase, n = clave === 'mapa' ? MAPAS.length : AUTOS.length;
    if (a === -1 || a === 1) { e[clave] = (e[clave] + a + n) % n; e.ultimo = 'cambio'; }
    e.menuT += 1; // el tiempo de cada pantalla no se reinicia: la partida nunca pasa de 90 s
    if (a === 2 || e.menuT >= MENU_PASOS) {
      e.menuT = 0; e.ultimo = 'elegir';
      if (clave === 'mapa') e.fase = 'auto';
      else { // a la parrilla: dos rivales adelante para la salida
        e.fase = 'cuenta'; e.cuentaT = CUENTA_PASOS;
        const A = AUTOS[e.auto];
        for (const [dz, c] of [[500, 0], [1100, 2]]) e.rivales.push({ z: e.dist + dz, c, x: xCarril(c), v: Math.floor(A.vmax * 0.5) + Math.floor(e.r() * 8), estado: 0, k: Math.floor(e.r() * 8), roce: 0, lado: 0 });
      }
    }
    return true;
  }
  if (e.fase === 'cuenta') {
    e.cuentaT -= 1;
    if (e.cuentaT <= 0) { e.fase = 'carrera'; e.ultimo = 'salida'; }
    else if (e.cuentaT % 60 === 0) e.ultimo = 'cuenta';
    return e.fase === 'cuenta';
  }
  return false;
}

export function avanzar(e, a) {
  if (e.fin) return;
  e.ultimo = null;
  if (antesDeCorrer(e, a)) { e.paso += 1; if (e.paso >= PASOS_MAX) { e.fin = true; e.ultimo = 'fin'; } return; }
  if (e.ultimo === 'salida') a = 0;
  const A = AUTOS[e.auto], M = MAPAS[e.mapa], L = largoMapa(M), [ENT, CAJA, SAL] = M.pits;
  if (e.pit === 0) {
    if (a === -1) e.carril = Math.max(0, e.carril - 1);
    if (a === 1) e.carril = Math.min(2, e.carril + 1);
    if (a === 2 && e.turbo >= 100 && e.turboT === 0) { e.turboT = NITRO_PASOS; e.turbo = 0; e.ultimo = 'turbo'; }
  }

  // Velocidad: tope del auto; más con nitro; menos con daño, fuera de la ruta o en pits.
  let tope = e.turboT > 0 ? Math.floor((A.vmax * 3) / 2) : A.vmax;
  if (e.vidas < 3) tope = Math.floor((tope * (e.vidas === 2 ? 9 : 8)) / 10);
  if (e.pit === 0 && Math.abs(e.x) > 900) tope = Math.floor(tope / 2);
  if (e.pit === 1) tope = Math.min(Math.floor((A.vmax * 45) / 100), Math.floor((e.pitCaja - e.dist) / 14) + 2);
  if (e.pit === 3) tope = Math.floor((A.vmax * 6) / 10);
  if (e.pit === 2) e.vel = 0;
  else if (e.vel < tope) e.vel = Math.min(tope, e.vel + (e.turboT > 0 ? A.acel * 3 : A.acel));
  else e.vel = Math.max(tope, e.vel - 1.5);

  // Lateral: en la ruta va a su carril con el agarre del auto y la curva lo empuja hacia afuera; en pits va al carril de pits.
  if (e.pit === 0) {
    e.x = hacia(e.x, xCarril(e.carril), A.agarre);
    e.x -= (curvaEn(M, e.dist) * e.vel) / 200;
    e.x = Math.max(-1150, Math.min(1150, e.x));
  } else {
    const meta = e.pit === 3 && e.dist > e.pitSal - 1400 ? xCarril(2) : PIT_X;
    e.x = hacia(e.x, meta, Math.floor(A.agarre / 2));
  }
  const antes = e.dist;
  e.dist += e.vel;

  // Pits: con el auto dañado, por el carril derecho al pasar la entrada. Se detiene, repara un golpe y sale.
  if (e.pit === 0 && e.vidas < 3 && e.carril === 2 && cruzo(antes, e.dist, ENT, L)) {
    e.pit = 1; e.pitCaja = e.dist + (CAJA - ENT); e.pitSal = e.dist + (SAL - ENT); e.ultimo = 'pits';
  } else if (e.pit === 1 && e.dist >= e.pitCaja - 4) { e.pit = 2; e.pitT = PARADA; e.vel = 0; }
  else if (e.pit === 2) { e.pitT -= 1; if (e.pitT <= 0) { e.pit = 3; e.vidas = Math.min(3, e.vidas + 1); e.ultimo = 'reparado'; } }
  else if (e.pit === 3 && e.dist >= e.pitSal && Math.abs(e.x - xCarril(2)) < 40) { e.pit = 0; e.carril = 2; }

  // Rivales: salen adelante, más seguido con el tiempo; a veces cambian de carril; el que choca se va a la orilla.
  if (e.dist >= e.sig) {
    const c = Math.floor(e.r() * 3);
    e.rivales.push({ z: e.dist + 5200, c, x: xCarril(c), v: Math.floor(A.vmax * 0.5) + Math.floor(e.r() * 8), estado: 0, k: Math.floor(e.r() * 8), roce: 0, lado: 0 });
    e.sig = e.dist + 2200 - Math.min(1100, Math.floor(e.paso / 5)) + Math.floor(e.r() * 1400);
  }
  const quedan = [];
  for (const q of e.rivales) {
    const dz0 = q.z - e.dist;
    if (q.estado === 2) { q.v = Math.max(8, q.v - 0.25); q.x = hacia(q.x, q.lado * 1380, 14); }
    else {
      if (dz0 > 1500 && e.r() < 0.004) q.c = q.c === 1 ? (e.r() < 0.5 ? 0 : 2) : 1;
      q.x = hacia(q.x, xCarril(q.c), 16);
    }
    q.z += q.v;
    const dz = q.z - e.dist, lat = Math.abs(e.x - q.x);
    if (e.pit === 0 && q.estado === 0 && dz < 70 && dz > -70) {
      if (lat < 330 && e.inv === 0) {
        q.estado = 2; q.lado = e.x <= q.x ? 1 : -1; q.v = Math.floor((q.v * 6) / 10);
        e.vel = Math.floor(e.vel / 3); e.vidas -= 1; e.inv = INVULNERABLE; e.choqueT = 40; e.choqueLado = q.lado; e.ultimo = 'choque';
      } else if (lat < 470 && q.roce === 0) {
        q.roce = 1; e.vel = (e.vel * 85) / 100; e.roceT = 24; e.roceLado = q.x > e.x ? 1 : -1; if (e.ultimo !== 'choque') e.ultimo = 'roce';
      }
    }
    if (q.estado === 0 && dz < -90) {
      q.estado = 1; e.adel += 1; e.turbo = Math.min(100, e.turbo + 34); if (!e.ultimo) e.ultimo = 'adelanto';
    }
    if (dz > -1500) quedan.push(q);
  }
  e.rivales = quedan;
  if (e.turboT > 0) e.turboT -= 1;
  if (e.inv > 0) e.inv -= 1;
  if (e.roceT > 0) e.roceT -= 1;
  if (e.choqueT > 0) e.choqueT -= 1;

  e.puntos = Math.max(0, Math.floor(e.dist / 2000)) + 3 * e.adel;
  e.paso += 1; e.carreraT += 1;
  if (e.vidas <= 0 || e.carreraT >= CARRERA_PASOS || e.paso >= PASOS_MAX) { e.fin = true; e.ultimo = 'fin'; }
}
