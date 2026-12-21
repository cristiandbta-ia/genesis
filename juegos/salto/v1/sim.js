// Salto · corredor. Toca para saltar; en el aire, una vez más para el doble salto.
import { azar } from '../../motor.js';
export const ID = 'salto', ACCIONES = [1];
export const ANCHO = 360, ALTO = 640, PASOS_POR_SEGUNDO = 60, PASOS_MAX = 60 * 90;
export const SUELO = 540, JX = 64, JW = 28, JH = 40;

export function crear(semilla) {
  return { r: azar(semilla), paso: 0, y: SUELO, vy: 0, saltos: 0, puntos: 0, vidas: 1, obs: [], monedas: [], dist: 0, proximo: 300, fin: false, ultimo: null };
}

const choca = (ax, ay, aw, ah, bx, by, bw, bh) => ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;

export function avanzar(e, a) {
  if (e.fin) return;
  e.ultimo = null;
  if (a === 1) {
    if (e.y >= SUELO) { e.vy = -11.6; e.saltos = 1; e.ultimo = 'salto'; }
    else if (e.saltos === 1) { e.vy = -9.4; e.saltos = 2; e.ultimo = 'doble'; }
  }
  e.vy += 0.55; e.y += e.vy;
  if (e.y >= SUELO) { e.y = SUELO; e.vy = 0; e.saltos = 0; }

  const vel = 4.2 + e.paso / 750;
  e.dist += vel; e.proximo -= vel;
  if (e.proximo <= 0) {
    const t = e.r(); const x = ANCHO + 10;
    const nuevos = [];
    if (e.paso < 600 || t < 0.4) nuevos.push({ tipo: 'caja', w: 26, h: 34, alto: 0 });
    else if (t < 0.58) nuevos.push({ tipo: 'alta', w: 22, h: 60, alto: 0 });
    else if (t < 0.72) nuevos.push({ tipo: 'caja', w: 26, h: 34, alto: 0 }, { tipo: 'caja', w: 26, h: 34, alto: 0, dx: 26 + 34 + Math.floor(e.r() * 30) });
    else if (t < 0.86) nuevos.push({ tipo: 'ave', w: 32, h: 22, alto: 62 });
    else nuevos.push({ tipo: 'bloque', w: 30, h: 24, alto: 24 });
    for (const o of nuevos) { o.x = x + (o.dx || 0); delete o.dx; o.pasado = false; e.obs.push(o); }
    const ultimo = nuevos[nuevos.length - 1];
    if (ultimo.tipo === 'caja' || ultimo.tipo === 'alta') { if (e.r() < 0.4) e.monedas.push({ x: ultimo.x + ultimo.w / 2, y: SUELO - 115 }); }
    e.proximo = 200 + Math.floor(e.r() * 180) + vel * 22 + (ultimo.x - x);
  }
  for (const o of e.obs) o.x -= vel;
  for (const m of e.monedas) m.x -= vel;

  // Caja del jugador con 3 px de margen para que se sienta justo.
  const px = JX + 3, py = e.y - JH + 3, pw = JW - 6, ph = JH - 6;
  for (const o of e.obs) {
    if (choca(px, py, pw, ph, o.x, SUELO - o.alto - o.h, o.w, o.h)) { e.vidas -= 1; e.ultimo = 'golpe'; break; }
    if (!o.pasado && o.x + o.w < JX) { o.pasado = true; e.puntos += 1; }
  }
  for (const m of e.monedas) {
    if (!m.tomada && choca(JX, e.y - JH, JW, JH, m.x - 9, m.y - 9, 18, 18)) { m.tomada = true; e.puntos += 3; e.ultimo = 'moneda'; }
  }
  e.obs = e.obs.filter((o) => o.x + o.w > -10);
  e.monedas = e.monedas.filter((m) => !m.tomada && m.x > -20);
  e.paso += 1;
  if (e.vidas <= 0 || e.paso >= PASOS_MAX) e.fin = true;
}
