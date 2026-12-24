// Expedición · corredor cooperativo. Un explorador; cada jugador tiene uno de sus movimientos.
import { azar } from '../../juegos/motor.js';
export const ANCHO = 360, ALTO = 640, SUELO = 470, X = 80, PASOS_MAX = 60 * 60 * 20;
export const ACCIONES = [1, 2, 3, 4];
export const PUESTOS = ['saltar', 'agacharse', 'disparar', 'escudo'];
const ETIQUETA = { saltar: 'SALTAR', agacharse: 'AGACHAR', disparar: 'DISPARAR', escudo: 'ESCUDO' };
export const puestosDe = (j, n) => PUESTOS.filter((_, k) => k % n === j);
// El escudo va arriba (se usa de vez en cuando); saltar, agacharse y disparar abajo, al alcance del pulgar.
export const controles = (j, n) => puestosDe(j, n).map((p) => ({ etiqueta: ETIQUETA[p], accion: PUESTOS.indexOf(p) + 1, aria: ETIQUETA[p], fila: p === 'escudo' ? 1 : 2 }));
// Qué pide cada obstáculo.
export const PIDE = { valla: 'saltar', barra: 'agacharse', bicho: 'disparar' };

// En línea (comun/prediccion.js): el explorador se corrige suave y las vidas salen de la partida oficial. En la copia que
// va adelante (e.previa) un choque espera a confirmarse, porque un compañero pudo saltar o cubrirlo.
export const enLinea = { suaves: (e) => [[e, 'y']], oficiales: (previa, oficial) => [[previa, 'vidas', oficial.vidas]] };

export function crear(semilla, n) {
  return { r: azar(semilla), n, paso: 0, y: SUELO, vy: 0, agachado: 0, escudo: 0, cargaEscudo: 0, arma: 0, invulnerable: 0, vidas: 3, puntos: 0, metros: 0, obs: [], tiros: [], proximo: 90, nivel: 1, fin: false, ultimo: null };
}

export function avanzar(e, acciones) {
  if (e.fin) return;
  e.ultimo = null;
  for (let j = 0; j < e.n; j += 1) {
    const a = acciones[j]; if (!a || !puestosDe(j, e.n).includes(PUESTOS[a - 1])) continue;
    if (a === 1 && e.y >= SUELO) { e.vy = -11.5; e.ultimo = 'salto'; }
    else if (a === 2) e.agachado = 45;
    else if (a === 3 && e.arma === 0) { e.tiros.push({ x: X + 20, y: e.y - 30 }); e.arma = 18; }
    else if (a === 4 && e.cargaEscudo === 0) { e.escudo = 100; e.cargaEscudo = 540; e.ultimo = 'escudo'; }
  }
  for (const k of ['agachado', 'escudo', 'cargaEscudo', 'arma', 'invulnerable']) if (e[k] > 0) e[k] -= 1;
  e.vy += 0.55; e.y = Math.min(SUELO, e.y + e.vy); if (e.y >= SUELO) e.vy = 0;
  e.nivel = 1 + Math.floor(e.paso / 1200);
  const vel = Math.min(9, 3.5 + e.nivel * 0.5);
  e.metros += vel / 10;
  e.proximo -= 1;
  if (e.proximo <= 0) {
    const t = e.r(); const tipo = t < 0.36 ? 'valla' : t < 0.66 ? 'barra' : t < 0.9 ? 'bicho' : 'gema';
    e.obs.push({ tipo, x: ANCHO + 30, alto: tipo === 'gema' && e.r() < 0.5 });
    e.proximo = Math.floor((170 + e.r() * 170) / vel) + Math.max(0, 30 - e.nivel * 3);
  }
  for (const t of e.tiros) t.x += 10;
  for (const o of e.obs) o.x -= vel;
  for (const t of e.tiros) for (const o of e.obs) if (o.tipo === 'bicho' && !o.listo && !t.gastado && t.x >= o.x - 16 && t.x <= o.x + 16) { o.listo = true; t.gastado = true; e.puntos += 2; e.ultimo = 'bicho'; }
  const alto = e.agachado > 0 ? 26 : 56; const arriba = e.y - alto; const abajo = e.y;
  for (const o of e.obs) {
    if (o.listo || o.x > X + 18 || o.x < X - 18) continue;
    let choca;
    if (o.tipo === 'valla') choca = abajo > SUELO - 30;
    else if (o.tipo === 'barra') choca = arriba < SUELO - 34;
    else if (o.tipo === 'bicho') choca = abajo > SUELO - 36;
    else { const gy = o.alto ? SUELO - 110 : SUELO - 20; if (gy > arriba - 10 && gy < abajo + 10) { o.listo = true; e.puntos += 3; e.ultimo = 'gema'; } continue; }
    if (!choca) continue;
    if (e.previa && e.n > 1) { e.duda = true; continue; }
    o.listo = true;
    if (e.escudo > 0 || e.invulnerable > 0) { e.ultimo = 'bloqueo'; continue; }
    e.vidas -= 1; e.invulnerable = 60; e.ultimo = 'golpe';
  }
  for (const o of e.obs) if (!o.listo && !o.pasado && o.x < X - 20 && o.tipo !== 'gema') { o.pasado = true; e.puntos += 1; }
  e.tiros = e.tiros.filter((t) => !t.gastado && t.x < ANCHO + 20);
  e.obs = e.obs.filter((o) => !o.listo && o.x > -40);
  e.paso += 1;
  if (e.vidas <= 0 || e.paso >= PASOS_MAX) { e.fin = true; e.resultado = `Recorrieron ${Math.floor(e.metros)} m y llegaron al nivel ${e.nivel}: ${e.puntos} puntos en equipo.`; }
}
