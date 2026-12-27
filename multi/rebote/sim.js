// Rebote · 1 vs 1. Paletas abajo (jugador 1) y arriba (jugador 2). Gana quien llegue a 5.
// Acciones: 1 mantener izquierda, 2 mantener derecha, 3 soltar. Cada jugador ve su paleta abajo.
import { azar } from '../../juegos/motor.js';
export const ANCHO = 360, ALTO = 640, PALETA = 76, Y0 = 590, Y1 = 50, META = 5, PASOS_MAX = 60 * 60 * 10;
export const ACCIONES = [1, 2, 3];
// Para el jugador de arriba la pantalla se ve girada: su izquierda es la derecha del campo.
export const controles = (j) => [{ etiqueta: '◀', accion: j === 1 ? 2 : 1, soltar: 3, aria: 'Mover a la izquierda' }, { etiqueta: '▶', accion: j === 1 ? 1 : 2, soltar: 3, aria: 'Mover a la derecha' }];

// En línea (comun/prediccion.js): se suavizan la paleta rival y la bola cuando se corrigen. En la copia que va adelante
// (e.previa) la paleta rival solo sigue su camino 10 pasos sin noticias, y un punto tuyo espera a confirmarse.
export const enLinea = { suaves: (e, yo) => [[e.x, 1 - yo], [e.bola, 'x'], [e.bola, 'y']] };
const ajena = (e, j) => Boolean(e.previa) && j !== e.previa - 1;

function saque(e, hacia) {
  const lado = e.r() < 0.5 ? -1 : 1;
  e.bola = { x: ANCHO / 2, y: ALTO / 2, vx: lado * (1.5 + e.r() * 1.5), vy: hacia * 4.5 };
  e.espera = 60;
}

export function crear(semilla) {
  const e = { r: azar(semilla), n: 2, paso: 0, x: [ANCHO / 2, ANCHO / 2], dir: [0, 0], marcador: [0, 0], golpes: 0, fin: false, ultimo: null, ganador: -1 };
  saque(e, 1);
  return e;
}

export function avanzar(e, acciones) {
  if (e.fin) return;
  e.ultimo = null;
  for (let j = 0; j < 2; j += 1) { const a = acciones[j]; if (a === 1) e.dir[j] = -1; else if (a === 2) e.dir[j] = 1; else if (a === 3) e.dir[j] = 0; }
  for (let j = 0; j < 2; j += 1) {
    if (ajena(e, j) && e.dir[j] && e.paso - e.desde >= 10) { e.duda = true; continue; }
    e.x[j] = Math.max(PALETA / 2, Math.min(ANCHO - PALETA / 2, e.x[j] + e.dir[j] * 7));
  }
  if (e.espera > 0) { e.espera -= 1; e.paso += 1; return; }
  const b = e.bola;
  b.x += b.vx; b.y += b.vy;
  if (b.x < 8) { b.x = 8; b.vx = -b.vx; } if (b.x > ANCHO - 8) { b.x = ANCHO - 8; b.vx = -b.vx; }
  const pega = (j, y) => Math.abs(b.y - y) <= 10 && Math.abs(b.x - e.x[j]) <= PALETA / 2 + 8;
  if (b.vy > 0 && pega(0, Y0)) rebota(e, 0, -1);
  else if (b.vy < 0 && pega(1, Y1)) rebota(e, 1, 1);
  if (b.y > ALTO + 10) { if (ajena(e, 0)) e.duda = true; else punto(e, 1); }
  else if (b.y < -10) { if (ajena(e, 1)) e.duda = true; else punto(e, 0); }
  e.paso += 1;
  if (e.paso >= PASOS_MAX && !e.fin) { e.fin = true; e.ganador = e.marcador[0] === e.marcador[1] ? -1 : e.marcador[0] > e.marcador[1] ? 0 : 1; }
}

function rebota(e, j, hacia) {
  const b = e.bola; e.golpes += 1;
  const vel = Math.min(11, 5 + e.golpes * 0.35);
  const efecto = (b.x - e.x[j]) / (PALETA / 2) * 3 + e.dir[j] * 1.5;
  b.vx = Math.max(-7, Math.min(7, b.vx * 0.5 + efecto)); b.vy = hacia * vel; e.ultimo = 'golpe';
}

function punto(e, j) {
  e.marcador[j] += 1; e.golpes = 0; e.ultimo = 'punto';
  if (e.marcador[j] >= META) { e.fin = true; e.ganador = j; return; }
  saque(e, j === 0 ? 1 : -1);
}

// La máquina como rival para practicar.
export function bot(e, j) {
  const b = e.bola; const viene = j === 0 ? b.vy > 0 : b.vy < 0;
  const meta = viene ? b.x : ANCHO / 2;
  const d = meta - e.x[j];
  const quiere = Math.abs(d) < 14 ? 0 : d < 0 ? -1 : 1;
  if (quiere === e.dir[j] || e.paso % 4) return 0;
  return quiere === -1 ? 1 : quiere === 1 ? 2 : 3;
}
