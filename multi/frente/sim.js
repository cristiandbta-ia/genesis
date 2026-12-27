// Frente a frente · 1 vs 1. Dos naves en 5 carriles, asteroides en medio. Gana quien acierte 5 veces.
import { azar } from '../../juegos/motor.js';
export const ANCHO = 360, ALTO = 640, CARRILES = 5, Y0 = 580, Y1 = 60, META = 5, PASOS_MAX = 60 * 60 * 10;
export const ACCIONES = [1, 2, 3];
export const xCarril = (c) => (ANCHO / CARRILES) * (c + 0.5);
export const controles = (j) => [{ etiqueta: '◀', accion: j === 1 ? 2 : 1, aria: 'Mover a la izquierda' }, { etiqueta: 'FUEGO', accion: 3, aria: 'Disparar' }, { etiqueta: '▶', accion: j === 1 ? 1 : 2, aria: 'Mover a la derecha' }];

// En línea (comun/prediccion.js): la nave rival se desliza entre carriles y, en la copia que va adelante (e.previa),
// tu disparo no cuenta hasta saber si el rival se movió: así el marcador nunca sube y baja.
export const enLinea = { suaves: (e, yo) => [[e.carril, 1 - yo, 'carril']] };

export function crear(semilla) {
  const r = azar(semilla);
  const rocas = [];
  for (let k = 0; k < 4; k += 1) rocas.push({ x: Math.floor(r() * ANCHO), y: 220 + k * 66, v: (r() < 0.5 ? -1 : 1) * (0.6 + r() * 0.9), hp: 3 });
  return { r, n: 2, paso: 0, carril: [2, 2], arma: [0, 0], tocado: [0, 0], marcador: [0, 0], balas: [], rocas, fin: false, ultimo: null, ganador: -1 };
}

export function avanzar(e, acciones) {
  if (e.fin) return;
  e.ultimo = null;
  for (let j = 0; j < 2; j += 1) {
    const a = acciones[j];
    if (a === 1 || a === 2) e.carril[j] = Math.max(0, Math.min(CARRILES - 1, e.carril[j] + (a === 1 ? -1 : 1)));
    else if (a === 3 && e.arma[j] === 0) { e.balas.push({ j, x: xCarril(e.carril[j]), y: j === 0 ? Y0 - 26 : Y1 + 26, v: j === 0 ? -7 : 7 }); e.arma[j] = 36; e.ultimo = 'tiro'; }
    if (e.arma[j] > 0) e.arma[j] -= 1;
    if (e.tocado[j] > 0) e.tocado[j] -= 1;
  }
  for (const r of e.rocas) {
    r.x += r.v; if (r.x < -30) r.x = ANCHO + 30; if (r.x > ANCHO + 30) r.x = -30;
    if (r.hp <= 0) { r.vuelve = (r.vuelve || 240) - 1; if (r.vuelve <= 0) { r.hp = 3; r.vuelve = 0; } }
  }
  for (const b of e.balas) {
    b.y += b.v;
    for (const r of e.rocas) if (r.hp > 0 && Math.abs(b.x - r.x) < 26 && Math.abs(b.y - r.y) < 18) { r.hp -= 1; b.gastada = true; e.ultimo = 'roca'; break; }
    if (b.gastada) continue;
    const otro = 1 - b.j; const y = otro === 0 ? Y0 : Y1;
    if (Math.abs(b.y - y) < 18 && Math.abs(b.x - xCarril(e.carril[otro])) < 22 && e.tocado[otro] === 0) {
      if (e.previa && otro !== e.previa - 1) { e.duda = true; continue; }
      b.gastada = true; e.marcador[b.j] += 1; e.tocado[otro] = 60; e.ultimo = 'impacto';
      if (e.marcador[b.j] >= META) { e.fin = true; e.ganador = b.j; }
    }
  }
  e.balas = e.balas.filter((b) => !b.gastada && b.y > -20 && b.y < ALTO + 20);
  e.paso += 1;
  if (e.paso >= PASOS_MAX && !e.fin) { e.fin = true; e.ganador = e.marcador[0] === e.marcador[1] ? -1 : e.marcador[0] > e.marcador[1] ? 0 : 1; }
}

// La máquina como rival para practicar: esquiva balas que vienen a su carril y busca el carril del otro.
export function bot(e, j) {
  if (e.paso % 9) return 0;
  const yo = e.carril[j]; const otro = e.carril[1 - j];
  const peligro = e.balas.some((b) => b.j !== j && Math.abs(b.x - xCarril(yo)) < 10 && Math.abs(b.y - (j === 0 ? Y0 : Y1)) < 200);
  if (peligro) return yo > 0 ? 1 : 2;
  if (yo !== otro) return yo < otro ? 2 : 1;
  return e.arma[j] === 0 ? 3 : 0;
}
