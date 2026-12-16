// Ruta Neón · reglas. Menú (carrera y auto), cuenta regresiva y carrera con volante, nitro, roces, choques y pits.
// El menú es parte de la partida: elegir y confirmar se guarda como acciones, así la repetición sale idéntica.
// Reglas de Genesis: todo el azar sale de azar(semilla); solo sumas, restas, multiplicaciones, divisiones y Math.floor/min/max/abs;
// una acción como máximo por paso; 0 es «no hizo nada».
// Acciones: 102…118 = posición del volante (110 al centro, 102 todo a la izquierda, 118 todo a la derecha), como la manda la palanca;
// -1 y 1 = volante casi a tope (botones, teclas y mitades de la pantalla; al soltar mandan 110); 2 = nitro.
// Conducir: el volante da velocidad de lado con inercia; las curvas empujan hacia afuera. Afuera del asfalto hay bordillo
// (frena un poco), tierra (frena mucho) y una barrera: llegar fuerte es choque, rozarla es raspón.
import { azar } from '../motor.js';
import { MAPAS, AUTOS, curvaEn, largoMapa, barrera, formaPits, PIT_IN } from './datos.js';

export const VOLANTE = 110, NIVELES = 8;
export const ID = 'ruta-neon', ACCIONES = [-1, 1, 2];
for (let k = -NIVELES; k <= NIVELES; k += 1) ACCIONES.push(VOLANTE + k);
export const ANCHO = 360, ALTO = 640, PASOS_POR_SEGUNDO = 60, PASOS_MAX = 60 * 90; // vertical, 90 s como máximo
// Cada pantalla del menú elige sola a los 6 s; luego 3 s de cuenta y 75 s de carrera (90 s en total como máximo).
export const MENU_PASOS = 60 * 6, CUENTA_PASOS = 60 * 3, CARRERA_PASOS = 60 * 75;
export const xCarril = (c) => (c - 1) * 560; // carriles de los rivales; la ruta va de -1000 a 1000
export const PIT_X = 1700; // centro del carril de pits, a la derecha de la ruta
export const NITRO_PASOS = 150, PARADA = 120; // nitro 2.5 s; parada en pits 2 s
export const MEDIO_AUTO = 250; // medio ancho del auto: la barrera se toca con el costado
const INVULNERABLE = 90, TECLA = 6; // botones y teclas giran 6 de 8
const hacia = (x, meta, paso) => x + Math.max(-paso, Math.min(paso, meta - x));
const cruzo = (antes, ahora, punto, L) => Math.floor((antes - punto) / L) < Math.floor((ahora - punto) / L);
const esVolante = (a) => a >= VOLANTE - NIVELES && a <= VOLANTE + NIVELES;
const signo = (v) => (v > 0 ? 1 : v < 0 ? -1 : 0);

export function crear(semilla) {
  return { r: azar(semilla), paso: 0, puntos: 0, fin: false, ultimo: null, fase: 'mapa', menuT: 0, cuentaT: 0, carreraT: 0, mapa: 0, auto: 0,
    vol: 0, lat: 0, suelo: 0, carril: 1, x: 0, vel: 0, dist: -700, vidas: 3, turbo: 0, turboT: 0, inv: 0, adel: 0, sig: 3000, rivales: [],
    pit: 0, pitT: 0, pitCaja: 0, pitSal: 0, roceT: 0, roceLado: 0, choqueT: 0, choqueLado: 0 };
}

// Volante: la palanca manda su posición; botones y teclas, casi a tope.
function leerVolante(e, a) {
  if (esVolante(a)) e.vol = a - VOLANTE;
  else if (a === -1) e.vol = -TECLA;
  else if (a === 1) e.vol = TECLA;
}

function nuevoRival(e, A, z, c) {
  e.rivales.push({ z, c, x: xCarril(c), v: Math.floor(A.vmax * 0.45) + Math.floor(e.r() * 6), estado: 0, k: Math.floor(e.r() * 8), roce: 0, lado: 0 });
}

// Menú y cuenta regresiva. Devuelve true mientras la carrera no ha empezado.
function antesDeCorrer(e, a) {
  if (e.fase === 'mapa' || e.fase === 'auto') {
    const clave = e.fase, n = clave === 'mapa' ? MAPAS.length : AUTOS.length, antes = e.vol;
    leerVolante(e, a);
    // cambia de opción al empujar la palanca más de la mitad (o con botones y teclas)
    const empuje = Math.abs(e.vol) >= 4 && (Math.abs(antes) < 4 || signo(antes) !== signo(e.vol)) ? signo(e.vol) : 0;
    if (empuje) { e[clave] = (e[clave] + empuje + n) % n; e.ultimo = 'cambio'; }
    e.menuT += 1; // el tiempo de cada pantalla no se reinicia: la partida nunca pasa de 90 s
    if (a === 2 || e.menuT >= MENU_PASOS) {
      e.menuT = 0; e.ultimo = 'elegir';
      if (clave === 'mapa') e.fase = 'auto';
      else { // a la parrilla: dos rivales adelante para la salida
        e.fase = 'cuenta'; e.cuentaT = CUENTA_PASOS;
        const A = AUTOS[e.auto];
        nuevoRival(e, A, e.dist + 500, 0); nuevoRival(e, A, e.dist + 1100, 2);
      }
    }
    return true;
  }
  if (e.fase === 'cuenta') {
    leerVolante(e, a);
    e.cuentaT -= 1;
    if (e.cuentaT <= 0) { e.fase = 'carrera'; e.ultimo = 'salida'; }
    else if (e.cuentaT % 60 === 0) e.ultimo = 'cuenta';
    return e.fase === 'cuenta';
  }
  return false;
}

function choque(e, lado) {
  e.vel = Math.floor(e.vel / 3); e.vidas -= 1; e.inv = INVULNERABLE; e.choqueT = 40; e.choqueLado = lado; e.ultimo = 'choque';
}
function raspon(e, lado) {
  e.vel = (e.vel * 85) / 100; e.roceT = 24; e.roceLado = lado; if (e.ultimo !== 'choque') e.ultimo = 'roce';
}

export function avanzar(e, a) {
  if (e.fin) return;
  e.ultimo = null;
  if (antesDeCorrer(e, a)) { e.paso += 1; if (e.paso >= PASOS_MAX) { e.fin = true; e.ultimo = 'fin'; } return; }
  const salida = e.ultimo === 'salida';
  const A = AUTOS[e.auto], M = MAPAS[e.mapa], L = largoMapa(M), [ENT, CAJA, SAL] = M.pits;
  if (!salida) leerVolante(e, a);
  if (e.pit === 0 && a === 2 && e.turbo >= 100 && e.turboT === 0) { e.turboT = NITRO_PASOS; e.turbo = 0; e.ultimo = 'turbo'; }

  // Suelo bajo el auto: 0 asfalto (también el carril de pits), 1 bordillo, 2 tierra.
  const ax = Math.abs(e.x), enCarrilPits = e.x > PIT_IN && formaPits(M, e.dist) > 0.3;
  e.suelo = enCarrilPits || ax <= 1000 ? 0 : ax <= 1120 ? 1 : 2;

  // Velocidad: tope del auto; más con nitro; menos con daño, en bordillo o tierra, o en pits.
  let tope = e.turboT > 0 ? Math.floor((A.vmax * 3) / 2) : A.vmax;
  if (e.vidas < 3) tope = Math.floor((tope * (e.vidas === 2 ? 9 : 8)) / 10);
  if (e.pit === 0 && e.suelo === 1) tope = Math.floor((tope * 85) / 100);
  if (e.pit === 0 && e.suelo === 2) tope = Math.floor(tope / 2);
  if (e.pit === 0 && enCarrilPits) tope = Math.min(tope, Math.floor((A.vmax * 45) / 100)); // limitador del carril de pits
  if (e.pit === 1) tope = Math.min(Math.floor((A.vmax * 45) / 100), Math.floor((e.pitCaja - e.dist) / 14) + 2);
  if (e.pit === 3) tope = Math.floor((A.vmax * 6) / 10);
  if (e.pit === 2) e.vel = 0;
  else if (e.vel < tope) e.vel = Math.min(tope, e.vel + (e.turboT > 0 ? A.acel * 3 : A.acel));
  else e.vel = Math.max(tope, e.vel - (e.suelo === 2 ? 1.2 : 0.8));

  // Lateral
  if (e.pit === 0) {
    // el volante pide una velocidad de lado; el agarre la alcanza poco a poco (menos en tierra); la curva empuja hacia afuera
    const responde = 0.35 + (0.65 * Math.min(1, e.vel / A.vmax));
    const meta = (e.vol / NIVELES) * A.giro * responde * (e.suelo === 2 ? 0.7 : 1);
    e.lat += (meta - e.lat) * (e.suelo === 2 ? A.agarre / 2 : A.agarre);
    const empuje = (curvaEn(M, e.dist) * e.vel) / 200, paso = e.lat - empuje;
    e.x += paso;
    // barreras: llegar fuerte es choque; rozarla, raspón. El auto rebota hacia adentro.
    const der = barrera(M, e.dist, 1) - MEDIO_AUTO, izq = -(barrera(M, e.dist, -1) - MEDIO_AUTO);
    if (e.x > der || e.x < izq) {
      const lado = e.x > der ? 1 : -1;
      e.x = lado > 0 ? der - 30 : izq + 30;
      if (Math.abs(paso) >= 10 && e.inv === 0) choque(e, lado);
      else if (e.roceT === 0) raspon(e, lado);
      e.lat = -lado * Math.max(3, Math.abs(e.lat) * 0.4);
    }
  } else {
    e.lat = 0;
    const meta = e.pit === 3 && e.dist > e.pitSal - 1400 ? xCarril(2) : PIT_X;
    e.x = hacia(e.x, meta, 14);
  }
  e.carril = e.x < -280 ? 0 : e.x > 280 ? 2 : 1;
  const antes = e.dist;
  e.dist += e.vel;

  // Pits: con el auto dañado, pegado a la derecha al pasar la entrada. Se detiene, repara un golpe y sale.
  if (e.pit === 0 && e.vidas < 3 && e.x > 380 && cruzo(antes, e.dist, ENT, L)) {
    e.pit = 1; e.pitCaja = e.dist + (CAJA - ENT); e.pitSal = e.dist + (SAL - ENT); e.ultimo = 'pits';
  } else if (e.pit === 1 && e.dist >= e.pitCaja - 4) { e.pit = 2; e.pitT = PARADA; e.vel = 0; }
  else if (e.pit === 2) { e.pitT -= 1; if (e.pitT <= 0) { e.pit = 3; e.vidas = Math.min(3, e.vidas + 1); e.ultimo = 'reparado'; } }
  else if (e.pit === 3 && e.dist >= e.pitSal && Math.abs(e.x - xCarril(2)) < 40) { e.pit = 0; e.vol = 0; }

  // Rivales: salen adelante, más seguido con el tiempo; a veces cambian de carril; el que choca se va a la orilla.
  if (e.dist >= e.sig) {
    nuevoRival(e, A, e.dist + 5200, Math.floor(e.r() * 3));
    e.sig = e.dist + 2200 - Math.min(1100, Math.floor(e.paso / 5)) + Math.floor(e.r() * 1400);
  }
  const quedan = [];
  for (const q of e.rivales) {
    const dz0 = q.z - e.dist;
    if (q.estado === 2) { q.v = Math.max(6, q.v - 0.2); q.x = hacia(q.x, q.lado * Math.min(1380, barrera(M, q.z, q.lado) - 320), 14); }
    else {
      if (dz0 > 1500 && e.r() < 0.004) q.c = q.c === 1 ? (e.r() < 0.5 ? 0 : 2) : 1;
      q.x = hacia(q.x, xCarril(q.c), 16);
    }
    q.z += q.v;
    const dz = q.z - e.dist, lat = Math.abs(e.x - q.x), lado = q.x > e.x ? 1 : -1;
    if (e.pit === 0 && dz < 70 && dz > -70) {
      if (q.estado === 0 && lat < 300 && e.inv === 0) { // por detrás o de frente: choque
        q.estado = 2; q.lado = -lado; q.v = Math.floor((q.v * 6) / 10); choque(e, lado);
      } else if (q.estado === 0 && lat < 540 && q.roce === 0) { // costado con costado: raspón y se separan
        q.roce = 1; raspon(e, lado); e.x -= lado * 40; e.lat = -lado * 6;
      } else if (q.estado === 2 && lat < 420 && e.inv === 0) choque(e, lado); // el auto chocado también estorba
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
