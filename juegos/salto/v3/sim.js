// Salto · corredor, versión 3: igual que la 2, pero la partida ya no se corta a los 90 s; solo termina cuando chocas.
// Toca para saltar; en el aire, una vez más para el doble salto.
// Novedades de la v2: filas de monedas que dibujan el salto correcto (y el doble salto ante dos cajas; por el suelo
// bajo las aves), y escudos que se recogen en el aire, se acumulan hasta 3 y te salvan de un golpe cada uno.
import { azar } from '../../motor.js';
export const ID = 'salto', VERSION = 3, ACCIONES = [1];
export const ANCHO = 360, ALTO = 640, PASOS_POR_SEGUNDO = 60, PASOS_MAX = 60 * 60 * 20; // tope de seguridad del servidor: 20 min
export const SUELO = 540, JX = 64, JW = 28, JH = 40, MAX_ESCUDOS = 3;
const SUBE = -11.6, SUBE2 = -9.4, GRAVEDAD = 0.55, DOBLE_EN = 16;

// Trayectoria del corredor después de saltar (y del doble salto al paso DOBLE_EN): [paso, y]. Misma física que avanzar().
function trayecto(doble) {
  let y = SUELO, vy = SUBE; const pts = [[0, SUELO]];
  for (let k = 1; k < 200; k += 1) { if (doble && k === DOBLE_EN) vy = SUBE2; vy += GRAVEDAD; y += vy; if (y >= SUELO) { pts.push([k, SUELO]); break; } pts.push([k, y]); }
  return pts;
}
export const SALTO = trayecto(false), DOBLE = trayecto(true);

export function crear(semilla) {
  return { r: azar(semilla), paso: 0, y: SUELO, vy: 0, saltos: 0, puntos: 0, vidas: 1, escudos: 0, intocable: 0, obs: [], monedas: [], dist: 0, proximo: 300, fin: false, ultimo: null };
}

const choca = (ax, ay, aw, ah, bx, by, bw, bh) => ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;

// Monedas guía (+1): dibujan el salto que pasa el obstáculo. Empiezan en el suelo donde conviene tocar.
// Dos cajas juntas: la fila marca el doble salto. Ave: fila por el suelo (no saltes). Salen casi siempre al inicio.
function guia(e, nuevos, vel) {
  if (e.paso > 900 && e.r() >= 0.7) return;
  const a = nuevos[0], b = nuevos[nuevos.length - 1];
  for (const o of nuevos) o.guiada = true;
  if (a.tipo === 'ave') { for (let k = -1; k <= 3; k += 1) e.monedas.push({ x: a.x + k * 22, y: SUELO - 20, valor: 1, guia: 'suelo' }); return; }
  const t = nuevos.length > 1 ? DOBLE : SALTO;
  const centro = (a.x + b.x + b.w) / 2, mitad = t[t.length - 1][0] / 2;
  // Dónde conviene tocar (para las pruebas): el centro del corredor en ese momento.
  a.saltaX = centro - vel * mitad; if (t === DOBLE) a.dobleX = centro + vel * (DOBLE_EN - mitad);
  for (const [k, y] of t) {
    const doble = t === DOBLE && k === DOBLE_EN;
    if ((k % 5 !== 0 && !doble) || (t === DOBLE && Math.abs(k - DOBLE_EN) < 3 && !doble)) continue;
    if (k !== 0 && k === t[t.length - 1][0]) continue;
    // Donde está el centro del corredor k pasos después de tocar, si el obstáculo queda a la mitad del salto.
    e.monedas.push({ x: centro + vel * (k - mitad), y: y - JH / 2, valor: 1, guia: k === 0 ? 'salta' : doble ? 'doble' : 'aire' });
  }
}

export function avanzar(e, a) {
  if (e.fin) return;
  e.ultimo = null;
  if (a === 1) {
    if (e.y >= SUELO) { e.vy = SUBE; e.saltos = 1; e.ultimo = 'salto'; }
    else if (e.saltos === 1) { e.vy = SUBE2; e.saltos = 2; e.ultimo = 'doble'; }
  }
  e.vy += GRAVEDAD; e.y += e.vy;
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
    guia(e, nuevos, vel);
    // Escudo en el aire, entre este obstáculo y el siguiente (si aún no tienes 3).
    if (e.escudos < MAX_ESCUDOS && e.paso > 600 && e.r() < 0.12) e.monedas.push({ x: ultimo.x + ultimo.w + 150, y: SUELO - 95, escudo: true });
    e.proximo = 200 + Math.floor(e.r() * 180) + vel * 22 + (ultimo.x - x);
  }
  for (const o of e.obs) { o.x -= vel; if (o.saltaX !== undefined) { o.saltaX -= vel; if (o.dobleX !== undefined) o.dobleX -= vel; } }
  for (const m of e.monedas) m.x -= vel;

  // Caja del jugador con 3 px de margen para que se sienta justo.
  const px = JX + 3, py = e.y - JH + 3, pw = JW - 6, ph = JH - 6;
  if (e.intocable > 0) e.intocable -= 1;
  for (const o of e.obs) {
    if (!o.roto && e.intocable === 0 && choca(px, py, pw, ph, o.x, SUELO - o.alto - o.h, o.w, o.h)) {
      if (e.escudos > 0) { e.escudos -= 1; o.roto = true; e.intocable = 30; e.ultimo = 'salvado'; }
      else { e.vidas -= 1; e.ultimo = 'golpe'; break; }
    }
    if (!o.pasado && o.x + o.w < JX) { o.pasado = true; if (!o.roto) e.puntos += 1; }
  }
  for (const m of e.monedas) {
    if (m.tomada || !choca(JX, e.y - JH, JW, JH, m.x - 9, m.y - 9, 18, 18)) continue;
    m.tomada = true;
    if (m.escudo) { e.escudos = Math.min(MAX_ESCUDOS, e.escudos + 1); e.ultimo = 'escudo'; }
    else { e.puntos += m.valor || 3; e.ultimo = 'moneda'; }
  }
  e.obs = e.obs.filter((o) => o.x + o.w > -10);
  e.monedas = e.monedas.filter((m) => !m.tomada && m.x > -20);
  e.paso += 1;
  if (e.vidas <= 0 || e.paso >= PASOS_MAX) e.fin = true;
}
