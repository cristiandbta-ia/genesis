// Ruta Neón · portada, menú principal, elección de pista, garaje, cómo se juega y presentación de cada carrera.
// zonas(e) dice dónde se puede tocar: son los mismos rectángulos que se dibujan aquí.
import * as M from './marco.js';
import { rgb, mez32, mod, limite, suave, TRAMA, luz } from './marco.js';
import * as B from './almacen.js';
import { ambiente, escena, paletaActual, COLOR, COLOR2, libreaDe, listaDe, capasDe } from './escena.js';
import { fondo } from './cielos.js';
import { ZONAS } from './escenarios.js';
import { paletaAuto } from './autos.js';
import { trazosDe } from './letras.js';
import { C, CROMO, FUEGO, HIELO, FLOR, panel, boton, marco, barra, icono, bandera, brillo, velo, R, RA, P, O, L, texto, ancho, entra, aparece } from './ui.js';
import { dibujaTrazo } from './tablero.js';
import { MAPAS, AUTOS, COLORES, PILOTOS, CAMPEONATO, largoMapa } from '../datos.js';
import { TOCA, SEGUIR, ATRAS, JUGADOR, PREVIA_PASOS } from '../sim.js';

export const CABECEO = 11, ANCHO_GARAJE = () => Math.round(104 * M.S);
const PAL = new Uint32Array(64);

// ---------- dónde se toca
const Z_MENU = [[30, 424, 300, 58], [30, 490, 300, 58], [30, 556, 300, 44]], Z_PISTA = [0, 1, 2].map((k) => [14, 64 + k * 172, 332, 162]), Z_ATRAS = [8, 8, 64, 40], Z_AUTO = [0, 1, 2].map((k) => [14 + k * 113, 404, 106, 66]), Z_PINTURA = Array.from({ length: COLORES }, (_, k) => [18 + k * 54.8, 482, 50, 44]), Z_LISTO = [60, 540, 240, 52], Z_TODO = [0, 0, 360, 640];
const zona = ([x, y, w, h], accion, tecla) => ({ x, y, w, h, accion, tecla });
export function zonas(e) {
  if (e.fase === 'menu') return Z_MENU.map((z, k) => zona(z, TOCA + k)); if (e.fase === 'ayuda') return [zona(Z_TODO, ATRAS, 'Escape')];
  if (e.fase === 'pista') return [zona(Z_ATRAS, ATRAS, 'Escape'), ...Z_PISTA.map((z, k) => zona(z, TOCA + k))]; if (e.fase === 'auto') return [zona(Z_ATRAS, ATRAS, 'Escape'), ...Z_AUTO.map((z, k) => zona(z, TOCA + k)), ...Z_PINTURA.map((z, k) => zona(z, TOCA + 3 + k)), zona(Z_LISTO, TOCA + 9)];
  return e.fase === 'cuenta' || e.fase === 'carrera' ? null : [zona(Z_TODO, SEGUIR)];
}

// ---------- el malecón de la portada: cielo, mar, barda, piso mojado, palmeras y el auto estacionado de tres cuartos
const HOR = 296, ORILLA = 338, PISO = 350;
function mar(t) { // refleja el cielo, con olas y el camino de luz del sol
  const { W, S, px } = M, h0 = Math.round(HOR * S), h1 = Math.round(ORILLA * S), A = rgb(26, 26, 92), A2 = rgb(18, 16, 72), D = rgb(255, 226, 190);
  for (let y = h0; y < h1; y += 1) { const d = y - h0, u = d / (h1 - h0), ym = Math.max(0, h0 - 2 - Math.round(d * 2.1)), v = Math.imul(y * 7919 + Math.floor(t * 0.05 + y * 0.6), 0x27d4eb2d) >>> 0, corre = Math.round(Math.sin(t * 0.05 + d * 0.9) * (1 + u * 4) * S), fm = ym * W, f = y * W, c = v & 4 ? A : A2, k = 9 + Math.round(u * 8); for (let x = 0; x < W; x += 1) { const xs = x + corre; px[f + x] = mez32(px[fm + (xs < 0 ? 0 : xs >= W ? W - 1 : xs)], c, k); }
    const an = (16 + 60 * u) * S; for (let q = 0; q < 5; q += 1) { const r = Math.imul(v + q * 977, 0x9e3779b1) >>> 0, x = Math.round(W / 2 + (((r >>> 6) & 1023) / 1023 - 0.5) * 2 * an), l = 2 + ((r >>> 20) % Math.round(3 + 9 * u * S)); if (x > 0 && x + l < W) for (let i = 0; i < l; i += 1) px[f + x + i] = mez32(px[f + x + i], D, 18); } }
}
let PISO_B = null, pisoFila = 0; M.alCambiar(() => { PISO_B = null; }); // el piso ya pintado: cada cuadro se rehace una parte y lo demás se copia
function filasPiso(desde, hasta, y0) {
  const { W, S, px } = M, hor = Math.round(HOR * S), n = ambiente(MAPAS[0], horaPortada).H.amb, c0 = rgb(58 * n[0] | 0, 48 * n[1] | 0, 92 * n[2] | 0), c1 = rgb(76 * n[0] | 0, 62 * n[1] | 0, 112 * n[2] | 0), ra = rgb(214 * n[0] | 0, 204 * n[1] | 0, 238 * n[2] | 0);
  for (let y = desde; y < hasta; y += 1) {
    const z = 26000 / (y - hor), f = (y - y0) * W, tr = (y & 3) << 2, d = y - y0, ym = Math.max(0, hor - Math.round(d * 0.8) - 8 * S | 0), v = Math.imul(Math.floor(z * 0.6) ^ 0x51f3, 0x27d4eb2d) >>> 0, corre = ((v >> 6) & 7) - 3, refl = Math.max(0, 11 - Math.round(d / (13 * S))), fila = Math.floor(z / 46) & 1, paso = 1 / (((y - hor) / (300 * S)) * S), raya = z < 250 && z > 62; let u = (-W / 2) * paso;
    for (let x = 0; x < W; x += 1, u += paso) { const k = ((Math.floor(u / 58 + 100) + fila) & 1) * 6 + ((v >> (x & 7)) & 1) * 2; let c = TRAMA[tr | (x & 3)] < k ? c1 : c0; if (raya) { const m = (u + 3075) % 150; if (m < 5 || m > 145) c = ra; } if (refl) { const xs = x + corre; c = mez32(c, px[ym * W + (xs < 0 ? 0 : xs >= W ? W - 1 : xs)], refl); } PISO_B[f + x] = c; }
  }
}
function piso(t, cx, cy, luzC) { // explanada mojada con cajones pintados y el brillo del neón
  const { W, H, S, px } = M, y0 = Math.round(PISO * S), mg = rgb(255, 60, 190), n = Math.ceil((H - y0) / 12); if (!PISO_B || PISO_B.length !== (H - y0) * W) { PISO_B = new Uint32Array((H - y0) * W); filasPiso(y0, H, y0); } else { filasPiso(y0 + pisoFila, Math.min(H, y0 + pisoFila + n), y0); pisoFila = y0 + pisoFila + n >= H ? 0 : pisoFila + n; } px.set(PISO_B, y0 * W);
  luz(cx * S, cy * S, 150 * S, luzC, 0.5 + 0.06 * Math.sin(t * 0.06)); luz(cx * S, (cy + 4) * S, 100 * S, mg, 0.26);
  // barda del malecón con tubo de neón
  R(0, ORILLA - 3, 360, PISO - ORILLA + 4, rgb(64, 40, 96)); R(0, ORILLA - 3, 360, 1.4, rgb(196, 150, 214)); R(0, ORILLA + 2, 360, 1, rgb(40, 24, 70)); for (let k = 0; k < 13; k += 1) R(k * 30 + 6, ORILLA, 18, 9, rgb(48, 28, 78)); R(0, PISO, 360, 1.2, rgb(90, 240, 246)); for (let k = 0; k < 9; k += 1) brillo(k * 45, PISO, 26, C.cian, 0.24);
}
function dibujaCosa(tipo, v, x, yb, alto, esp, t, k = 0) { const S = M.S, h = alto * S, s = B.cosaLista(tipo, v, h, esp); if (!s) return; const w = (h * s.w) / s.h, x0 = x * S - (s.ax * w) / s.w; M.pinta(s, x0, yb * S - h, w, h, paletaActual(), M.H, false, k ? Math.sin(t * 0.03 + x) * h * 0.012 : 0); if (tipo === 'farol') { const lx = x0 + (s.luzX * w) / s.w, ly = yb * S - h + (s.luzY * h) / s.h; M.cono(lx, ly, yb * S, alto * 0.24 * S, rgb(255, 200, 110), 0.34); luz(lx, ly, alto * 0.12 * S, rgb(255, 210, 130), 0.9); } }
let horaPortada = 0.6; const horaDe = (t) => 0.62 + 0.1 * Math.sin(t * 0.0012);
// Auto de exhibición: el dibujo más cercano de la vuelta completa, con luces delanteras encendidas
function lucesDelanteras(s) { if (s.ld) return s.ld; const g = []; for (let y = 0, i = 0; y < s.h; y += 1) for (let x = 0; x < s.w; x += 1, i += 1) if (s.d[i] === 48 || s.d[i] === 49) { const q = g.find((v) => Math.abs(v[0] / v[2] - x) < s.w * 0.07 + 2); if (q) { q[0] += x; q[1] += y; q[2] += 1; } else g.push([x, y, 1]); } s.ld = g.filter((q) => q[2] > 3).map((q) => [q[0] / q[2], q[1] / q[2]]); return s.ld; }
export function exhibe(id, color, grados, cx, cy, t, { ancho: an = ANCHO_GARAJE(), cab = CABECEO, amb = [0.86, 0.8, 1], luces = true, salto = 0 } = {}) {
  let s = B.vuelta(id, grados, an, cab); if (!s) { const i = Math.round(mod(grados, 360) / 15) % 24, j = { k: `V|${id}|${an}|${i}|${cab}`, t: 'auto', id, g: i * 15, a: an, c: cab }; s = B.hacer(j); B.enSincronia(true); B.pedir([j]); B.enSincronia(false); }
  const S = M.S, x = Math.round(cx * S - s.ax), y = Math.round((cy - salto) * S - s.ay), pal = paletaAuto(COLOR[color], COLOR2[color], { amb, luces: 0.8, freno: false }, PAL); const a = s.w * 0.46, yy = cy * S; for (let j = -7 * S; j < 9 * S; j += 1) { const q = 1 - (j / (9 * S)) ** 2; if (q > 0) { const d = a * Math.sqrt(q); M.rectA(cx * S - d + (s.w / 2 - s.ax), yy + j - 3 * S, d * 2, 1, 0xff18060c, 21); } }
  M.pinta(s, x, y, s.w, s.h, pal); if (luces) { const q = an / 104; for (const [lx, ly] of lucesDelanteras(s)) { luz(x + lx, y + ly, 25 * q, rgb(255, 240, 190), 0.92); luz(x + lx, y + ly, 9 * q, rgb(255, 255, 240), 1); M.rectA(x + lx - 32 * q, y + ly - 0.5 * S, 64 * q, Math.max(1, S), 0xffe0f4ff, 9); } }
  return s;
}
export const pedirPortada = () => { B.pedir([{ k: `C|nubes|${M.S}`, t: 'capa', n: 'nubes', S: M.S }, { k: `C|ciudad|${M.S}`, t: 'capa', n: 'ciudad', S: M.S }], true); B.pedirPista([{ tipo: 'palmera', v: 0 }, { tipo: 'palmera', v: 1 }, { tipo: 'palmera', v: 2 }, { tipo: 'farol', v: 0 }, { tipo: 'farol', v: 0, esp: true }], [], true); };

// Letrero: RUTA en cromo y NEÓN en tubo de luz que titila al encender
const TUBO = trazosDe('NEÓN', 3.4);
function tubo(x, y, u, on) { const l = (g, c) => { for (const q of TUBO) for (let k = 1; k < q.length; k += 1) { const [ax, ay] = q[k - 1], [bx, by] = q[k], inc = 0.16; L(x + ax * u + (12 - ay) * inc * u, y + ay * u, x + bx * u + (12 - by) * inc * u, y + by * u, c, g); } }; l(9.4, C.tinta); if (!on) { l(5.4, rgb(96, 34, 92)); l(2, rgb(150, 70, 140)); return; } for (const q of TUBO) for (let k = 1; k < q.length; k += 1) { const [ax, ay] = q[k - 1], [bx, by] = q[k]; brillo(x + ((ax + bx) / 2) * u + 4, y + ((ay + by) / 2) * u, 24, C.mag, 0.34); } l(6.2, rgb(226, 24, 156)); l(4, rgb(255, 96, 206)); l(1.7, rgb(255, 236, 250)); }
export function letrero(t, y = 52, k = 1) {
  const e = entra(t, 4, 22), on = t > 74 || (t > 34 && [1, 0, 0, 1, 0, 1, 1, 0, 1, 1][Math.floor((t - 34) / 4) % 10]), falla = t > 200 && mod(t, 610) < 9 && Math.floor(t / 3) % 2; const u = 4.55 * k, w = TUBO.ancho * u, x = 180 - w / 2 - 4;
  for (let q = 0; q < 4; q += 1) { const a = aparece(t, 10 + q * 3, 20); R(180 - 176 * a, y + 14 + q * 7, 62 * a - q * 7, 2.6 - q * 0.4, [C.cian, C.azul, C.mag, C.nar][q]); R(180 + (114 + q * 7) * a, y + 14 + q * 7, 62 * a - q * 7, 2.6 - q * 0.4, [C.cian, C.azul, C.mag, C.nar][q]); }
  texto('RUTA', 180 - (1 - e) * 330, y - 8, { t: 50 * k, g: 0.23, i: 0.2, al: 'c', c: CROMO, b: C.tinta, bg: 3, so: rgb(46, 60, 190), sf: 4 }); tubo(x, y + 60 * k, u, on && !falla);
  if (t > 60) texto('CAMPEONATO LATINO · 30 PILOTOS · 3 PISTAS', 180, y + 128 * k, { t: 7, g: 0.18, al: 'c', c: C.blanco, b: C.tinta, bg: 1.6 });
}
const T0 = { id: 'neon', color: 1 };
function malecon(t, auto = T0) {
  horaPortada = horaDe(t); const am = ambiente(MAPAS[0], horaPortada), S = M.S, Z = ZONAS.puente; fondo({ H: am.H, horiz: HOR * S, corre: M.W * 0.06 + Math.sin(t * 0.002) * 6 * S, t, pal: paletaActual(), za: Z, zb: Z, mz: 0, nuevo: am.nuevo }); mar(t); piso(t, 182, 392, mez32(rgb(COLOR[auto.color][0], COLOR[auto.color][1], COLOR[auto.color][2]), C.cian, 12));
  dibujaCosa('farol', 0, 72, PISO + 6, 176, false, t); dibujaCosa('farol', 0, 288, PISO + 6, 176, true, t); dibujaCosa('palmera', 1, 34, PISO + 16, 236, false, t, 1); dibujaCosa('palmera', 0, 328, PISO + 18, 250, false, t, 1); dibujaCosa('palmera', 2, -6, PISO + 60, 330, false, t, 1); dibujaCosa('palmera', 1, 372, PISO + 66, 320, false, t, 1);
  exhibe(auto.id, auto.color, 214, 180, 398, t, { salto: Math.floor(t / 5) % 2 ? 0.4 : 0 });
}
export function portada(t) { malecon(t); letrero(t); if (t > 80) { const u = 0.5 + 0.5 * Math.sin(t * 0.07); texto('UN JUEGO DE GENESIS', 180, 616, { t: 7, g: 0.18, al: 'c', c: mez32(C.gris, C.blanco, Math.round(u * 32)), b: C.tinta, bg: 1.4 }); } }

// ---------- menú principal
const OPCIONES = [['CAMPEONATO', '3 CARRERAS · SUMA PUNTOS · LEVANTA LA COPA', 'copa', C.mag], ['CARRERA RÁPIDA', 'ELIGE LA PISTA Y TU AUTO', 'cuadros', C.azul], ['CÓMO SE JUEGA', null, 'pregunta', rgb(128, 72, 220)]];
let tFondo = 400;
function menuPrincipal(e, t) {
  malecon(tFondo + t); letrero(400 + tFondo + t); OPCIONES.forEach(([n, sub, ic, c], k) => { const [x0, y, w, h] = Z_MENU[k], x = x0 + (1 - entra(t, 2 + k * 5, 18)) * 380, sel = e.foco === k; boton(x, y, w, h - 4, '', { c, sel, fase: t }); O(x + 32, y + h / 2 - 2, h * 0.34, mez32(c, C.tinta, 18)); icono(ic, x + 32, y + h / 2 - 2, h * 0.23, sel ? C.oro : C.blanco, mez32(c, C.tinta, 18)); texto(n, x + 60, y + (sub ? h / 2 - 17 : h / 2 - 8), { t: k === 2 ? 13 : 16, g: 0.21, c: C.blanco, so: mez32(c, C.tinta, 24), sf: 1.4 }); if (sub) texto(sub, x + 60, y + h / 2 + 7, { t: 6.4, g: 0.17, c: mez32(c, C.blanco, 25) }); P([x + w - 24, y + h / 2 - 9, x + w - 14 + (sel ? Math.sin(t * 0.15) * 2 : 0), y + h / 2 - 2, x + w - 24, y + h / 2 + 5], sel ? C.oro : C.blanco); });
}
const titulo = (t, tx, sub) => { RA(0, 0, 360, 54, C.tinta, 22); R(0, 54, 360, 1.4, C.mag); R(0, 56.4, 360, 0.8, C.cian); texto(tx, 194 + (1 - entra(t, 0, 16)) * 200, 14, { t: 17, g: 0.21, i: 0.16, al: 'c', c: CROMO, b: C.tinta, bg: 1.6 }); if (sub) texto(sub, 194, 39, { t: 6.6, g: 0.17, al: 'c', c: C.gris }); boton(12, 11, 44, 30, '', { c: C.morado }); icono('atras', 34, 26, 9, C.blanco); };

// ---------- elegir pista: postales vivas de cada una
const POSTAL = [null, null, null], VISTA = [[4300, 0.22, 2300, 226], [16300, 0.78, 1600, 192], [7100, 0.12, 1300, 226]], PH = 118; let turno = 0; // [dónde está la cámara, hora, cuánto avanza antes de volver, desde qué altura se recorta]
function postal(k, t) { // pinta la pista y se queda con una franja
  const m = MAPAS[k], [d, h, corre, PY] = VISTA[k], { S } = M, w0 = t * 2.4, ida = mod(w0, corre * 2), av = ida < corre ? ida : corre * 2 - ida; M.recortar(Math.round((PY + PH) * S) + 60); const autos = []; for (let q = 0; q < 5; q += 1) { const l = libreaDe(q * 3 + k); autos.push({ z: 420 + q * 620 + Math.sin(t * 0.01 + q) * 90, lat: ((q * 2) % 3 - 1) * 560, id: l.id, c: l.c, vel: 20 }); }
  escena({ m, dist: d + av, x: 0, hora: h, t, autos, mio: false, vel: 10, calidad: 1, sube: 300 }); M.recortar(); const w = Math.round(332 * S), hh = Math.round(PH * S), x0 = Math.round(14 * S), y0 = Math.round(PY * S), p = POSTAL[k] && POSTAL[k].length === w * hh ? POSTAL[k] : new Uint32Array(w * hh); for (let y = 0; y < hh; y += 1) p.set(M.px.subarray((y0 + y) * M.W + x0, (y0 + y) * M.W + x0 + w), y * w); POSTAL[k] = p;
}
export const recalcular = () => { POSTAL.fill(null); pidioPostales = false; };
// lo que se ve en cada postal se pide primero
const pedirPostales = () => { for (const k of [2, 1, 0]) B.pedirPista(listaDe(MAPAS[k]).filter((q) => q.w > VISTA[k][0] - 100 && q.w < VISTA[k][0] + 5200), capasDe(MAPAS[k]), true); }; let pidioPostales = false;
function elegirPista(e, t) {
  if (!pidioPostales) { pidioPostales = true; pedirPostales(); } if (B.pendientes() > 0 && Math.floor(t) % 40 === 39) POSTAL.fill(null);
  if (t < 2) turno = 0; const v = Math.floor(t); if (POSTAL.some((p) => !p)) { for (let k = 0; k < 3; k += 1) if (!POSTAL[k]) postal(k, t); } else if (v - turno >= 2) { turno = v; postal((v >> 1) % 4 === 3 ? (v >> 3) % 3 : e.foco, t); }
  for (let y = 0; y < M.H; y += 1) M.px.fill(mez32(rgb(20, 10, 46), rgb(58, 22, 92), Math.min(32, Math.round((y / M.H) * 32 + (TRAMA[(y & 3) << 2] - 7) / 16))), y * M.W, (y + 1) * M.W); for (let k = 0; k < 14; k += 1) L(k * 40 - 90 + mod(t * 0.3, 40), 640, k * 40 + 60 + mod(t * 0.3, 40), 56, rgb(66, 30, 108), 1);
  const S = M.S; MAPAS.forEach((m, k) => {
    const [x0, y, w, h] = Z_PISTA[k], x = x0 + (1 - entra(t, 2 + k * 5, 18)) * 370, sel = e.foco === k, c = [C.nar, C.verde, C.mag][k]; panel(x, y, w, h, { f: C.noche, k: 32, b: sel ? c : C.sombra, g: 1.6, c: 6 }); const p = POSTAL[k], pw = Math.round(332 * S), px0 = Math.round(x * S), g = Math.round(2 * S), ph = Math.round(PH * S); if (p) for (let j = 0; j < ph - g; j += 1) { const yy = Math.round(y * S) + g + j, co = Math.max(0, Math.round(6 * S) - j - g); const a = Math.max(0, px0 + g + co), b = Math.min(M.W, px0 + pw - g - co); if (b > a) M.px.set(p.subarray(j * pw + (a - px0), j * pw + (b - px0)), yy * M.W + a); }
    R(x + 2, y + PH, w - 4, 1.4, c); texto(m.nombre, x + 14, y + PH + 7, { t: 19, g: 0.22, i: 0.16, c: sel ? [C.blanco, C.blanco, mez32(c, C.blanco, 12), c] : C.blanco, b: C.tinta, bg: 1.6 }); texto(m.lema, x + 15, y + PH + 32, { t: 6.4, g: 0.17, c: C.gris }); for (let q = 0; q < 3; q += 1) icono('estrella', x + 196 + q * 17, y + PH + 14, 7, q < m.nivel ? C.oro : C.morado); texto(['FÁCIL', 'MEDIA', 'DIFÍCIL'][m.nivel - 1], x + 214, y + PH + 28, { t: 6.4, g: 0.17, al: 'c', c: C.gris }); dibujaTrazo(m, x + w - 66, y + h - 64, 52, { g: 2.4, c: sel ? C.blanco : C.gris, borde: C.tinta }); if (sel) marco(x, y, w, h, c, t);
  }); titulo(t, 'ELIGE LA PISTA', '5 VUELTAS · 30 AUTOS'); texto('TOCA UNA PISTA', 180, 598, { t: 9, g: 0.19, al: 'c', c: C.blanco });
}

// ---------- garaje: el auto gira en su plataforma
function garaje(e, t) {
  const { W, H, S, px } = M, a = AUTOS[e.auto], c = COLOR[e.color], neon = rgb(c[0], c[1], c[2]), piso0 = Math.round(236 * S); for (let y = 0; y < H; y += 1) { const u = y < piso0 ? y / piso0 : (y - piso0) / (H - piso0), a0 = y < piso0 ? rgb(16, 9, 40) : rgb(46, 26, 84), a1 = y < piso0 ? rgb(44, 22, 86) : rgb(12, 7, 30), tr = (y & 3) << 2, k = u * 17 - 0.5; const f = y * W; for (let x = 0; x < 4; x += 1) px[f + x] = k > TRAMA[tr | x] ? a1 : a0; for (let n = 4; n < W; n *= 2) px.copyWithin(f + n, f, f + Math.min(n, W - n)); }
  for (let k = 0; k < 7; k += 1) { const x = 30 + k * 50; R(x, 60, 1, 176, rgb(60, 34, 108)); } for (const [x, y, w, q] of [[24, 84, 90, C.cian], [246, 84, 90, C.mag], [24, 96, 60, C.mag], [276, 96, 60, C.cian]]) { brillo(x + w / 2, y, 60, q, 0.24); R(x, y, w, 2.4, q); R(x, y + 0.8, w, 0.8, C.blanco); }
  for (const s of [-1, 1]) { P([180 + s * 96, 56, 180 + s * 112, 56, 180 + s * 60 + 46, 262, 180 + s * 60 - 60, 262], C.blanco, 2); } R(0, 236, 360, 1, rgb(110, 70, 170)); for (let k = -8; k <= 8; k += 1) L(180 + k * 26, 237, 180 + k * 92, 400, rgb(62, 36, 108), 1); for (const y of [246, 262, 286, 322, 372]) R(0, y, 360, 1, rgb(62, 36, 108));
  // plataforma
  const cy = 262; for (let j = -1; j <= 1; j += 2); for (const [r, q, dy] of [[134, C.tinta, 12], [130, rgb(40, 22, 78), 9], [130, neon, 6], [128, rgb(64, 38, 112), 3], [120, rgb(48, 28, 90), 3]]) for (let y = -30; y <= 30; y += 1 / S) { const d = r * Math.sqrt(Math.max(0, 1 - (y / (r * 0.23)) ** 2)); if (Math.abs(y) < r * 0.23) R(180 - d, cy + dy + y, d * 2, 1 / S, q); } brillo(180, cy + 8, 150, neon, 0.34); for (let k = 0; k < 16; k += 1) { const an = (k / 16) * Math.PI * 2 + t * 0.01; if (Math.sin(an) > -0.2) { const x = 180 + Math.cos(an) * 126, y = cy + 6 + Math.sin(an) * 28; brillo(x, y, 7, C.blanco, 0.8); } }
  B.pedirVuelta(a.id, ANCHO_GARAJE(), CABECEO); exhibe(a.id, e.color, t * 0.75 + 205, 180, cy + 8, t, { amb: [1, 0.96, 1.08] });
  texto(a.nombre, 180, 304, { t: 25, g: 0.23, i: 0.18, al: 'c', c: CROMO, b: C.tinta, bg: 2, so: mez32(neon, C.tinta, 12), sf: 2 }); texto(a.lema, 180, 336, { t: 7.4, g: 0.18, al: 'c', c: mez32(neon, C.blanco, 16) }); ['VELOCIDAD', 'ACELERACIÓN', 'MANEJO'].forEach((n, k) => { const y = 353 + k * 15; texto(n, 124, y, { t: 7, g: 0.17, al: 'd', c: C.gris }); barra(134, y - 0.5, 166, 8, a.barras[k] / 10, [C.nar, C.mag, C.cian][k], 10); });
  AUTOS.forEach((q, k) => { const [x, y, w, h] = Z_AUTO[k], sel = e.auto === k; panel(x, y, w, h, { f: [sel ? rgb(74, 40, 130) : C.panel, C.noche], k: 32, b: sel ? C.cian : C.sombra, g: 1.4, c: 5 }); const s = B.auto(q.id, 0, 46 * S), pal = paletaAuto(COLOR[sel ? e.color : q.color], COLOR2[sel ? e.color : q.color], { amb: sel ? [1, 1, 1.05] : [0.7, 0.66, 0.84] }, PAL); M.pinta(s.s, (x + w / 2) * S - (s.s.w * s.e) / 2, (y + 45) * S - s.s.ay * s.e, s.s.w * s.e, s.s.h * s.e, pal); texto(q.nombre, x + w / 2, y + 52, { t: 7.6, g: 0.19, al: 'c', c: sel ? C.blanco : C.gris }); if (sel) marco(x, y, w, h, C.cian, t, 5); });
  Z_PINTURA.forEach(([x, y, w, h], k) => { const q = COLOR[k], cc = rgb(q[0], q[1], q[2]), sel = e.color === k; panel(x + 3, y + 3, w - 6, h - 8, { f: [mez32(cc, C.blanco, 8), mez32(cc, C.tinta, 9)], k: 32, b: sel ? C.blanco : C.tinta, g: 1.8, c: 7 }); R(x + 12, y + 8, w - 26, 2, mez32(cc, C.blanco, 22)); if (sel) marco(x + 3, y + 3, w - 6, h - 8, C.blanco, t, 7); });
  boton(...Z_LISTO.slice(0, 3), 46, e.modo === 0 ? '¡AL CAMPEONATO!' : '¡A CORRER!', { c: C.nar, tam: 16, icono: 'cuadros', sel: true, fase: t }); titulo(t, 'ELIGE TU AUTO', e.modo === 0 ? 'CORRES LAS 3 CON EL MISMO' : `PISTA: ${MAPAS[e.mapa].nombre}`);
}

// ---------- cómo se juega
const AYUDA = [['volante', 'CONDUCE', 'MUEVE LA PALANCA PARA GIRAR. EN LAS CURVAS', 'EL AUTO SE VA HACIA AFUERA: COMPENSA.', C.cian], ['rayo', 'NITRO', 'SE CARGA AL REBASAR, MÁS SI PASAS AL RAS.', 'TÓCALO JUSTO EN EL ¡YA! Y SALES VOLANDO.', C.nar], ['sube', 'REBUFO', 'PÉGATE DETRÁS DE OTRO AUTO: TE JALA', 'Y GANAS IMPULSO PARA REBASARLO.', C.azul], ['gas', 'GASOLINA Y PITS', 'EL TANQUE NO ALCANZA PARA LAS 5 VUELTAS.', 'TOCA LA LÍNEA NARANJA Y ENTRAS A PITS.', C.oro], ['llave', 'CHOQUES', 'TIENES 3 VIDAS. CON CADA GOLPE CORRES MENOS.', 'EN PITS TE REPARAN AL INSTANTE.', C.rojo], ['copa', 'CAMPEONATO', '3 CARRERAS CON PUNTOS POR LUGAR: 1.º = 100.', 'QUEDA PRIMERO EN LA GENERAL Y ALZA LA COPA.', C.mag]];
let FOTO_AYUDA = null; M.alCambiar(() => { FOTO_AYUDA = null; });
function ayuda(e, t) { if (t < 2 || !FOTO_AYUDA) { malecon(tFondo + 300 + t); velo(23); FOTO_AYUDA = M.px.slice(); } else M.px.set(FOTO_AYUDA); titulo(t, 'CÓMO SE JUEGA'); AYUDA.forEach(([ic, n, a, b, c], k) => { const y = 68 + k * 78, x = 14 + (1 - entra(t, k * 4, 16)) * 370; panel(x, y, 332, 71, { f: [C.panel, C.noche], k: 30, b: mez32(c, C.tinta, 8), g: 1.4, c: 6 }); O(x + 36, y + 35, 24, mez32(c, C.tinta, 22)); icono(ic, x + 36, y + 35, 14, c, mez32(c, C.tinta, 22)); texto(n, x + 72, y + 13, { t: 12.5, g: 0.21, c }); texto(a, x + 72, y + 35, { t: 6.6, g: 0.17, c: C.blanco }); texto(b, x + 72, y + 49, { t: 6.6, g: 0.17, c: C.blanco }); }); boton(100, 552, 160, 42, '¡ENTENDIDO!', { c: C.mag, tam: 14, sel: true, fase: t }); }

// ---------- presentación de la carrera: vuelo sobre la pista
export function previa(e, t) {
  const m = MAPAS[e.mapa], autos = [], L0 = largoMapa(m), d = [1200, 5200, 3600][e.mapa] + t * 34; for (let q = 0; q < 7; q += 1) { const l = libreaDe(q * 4 + 1); autos.push({ z: 500 + q * 480 - t * 0.6, lat: ((q * 2) % 3 - 1) * 560, id: l.id, c: l.c, vel: 20, giro: 0 }); } escena({ m, dist: mod(d, L0), x: Math.sin(t * 0.02) * 260, camX: Math.sin(t * 0.02) * 260, hora: [0.12, 0.5, 0.1][e.mapa], t, autos, mio: false, vel: 30, sube: 900, nitro: 0.2 });
  RA(0, 0, 360, 176, C.tinta, 13); RA(0, 424, 360, 216, C.tinta, 17); const u = entra(t, 0, 20), v = entra(t, 8, 20), c = [C.nar, C.verde, C.mag][e.mapa]; R(0, 176, 360 * aparece(t, 4, 20), 2, c); R(360 - 360 * aparece(t, 4, 20), 422, 360, 2, c);
  texto(e.modo === 0 ? `CAMPEONATO · CARRERA ${e.ronda + 1} DE ${CAMPEONATO.length}` : 'CARRERA RÁPIDA', 180 - (1 - u) * 300, 44, { t: 11, g: 0.2, al: 'c', c: C.oro, b: C.tinta, bg: 1.6 }); const g = m.nombre.length > 6 ? 45 : 60; texto(m.nombre, 180 + (1 - u) * 340, 68 + (60 - g) / 2, { t: g, g: 0.23, i: 0.18, al: 'c', c: CROMO, b: C.tinta, bg: 3, so: mez32(c, C.tinta, 6), sf: 4 }); texto(m.lema, 180 - (1 - u) * 300, 148, { t: 9, g: 0.19, al: 'c', c: C.blanco, b: C.tinta, bg: 1.6 });
  const x = 14 + (1 - v) * 360; panel(x, 436, 128, 132, { f: C.noche, k: 28, b: c, g: 1.4, c: 7 }); dibujaTrazo(m, x + 17, 455, 94, { g: 3.4, c: C.blanco, hasta: aparece(t, 14, 50) }); const f = [['cuadros', `${m.vueltas} VUELTAS`, C.blanco], ['volante', '30 AUTOS · SALES ÚLTIMO', C.cian], ['gas', 'PITS TRAS LA CURVA 3', C.nar]]; f.forEach(([ic, tx, q], k) => { const y = 448 + k * 23, xx = 154 + (1 - entra(t, 12 + k * 5, 18)) * 360; icono(ic, xx + 8, y + 5, 7.5, q); texto(tx, xx + 22, y + 1, { t: 8.2, g: 0.18, c: C.blanco, b: C.tinta, bg: 1.4 }); });
  const y = 520, xx = 154 + (1 - entra(t, 30, 18)) * 360; if (e.modo === 0 && e.ronda > 0) { const p = e.ordenG.indexOf(JUGADOR) + 1, l = e.ordenG[0]; panel(xx, y, 192, 48, { f: C.panel, k: 29, b: C.mag, g: 1.4, c: 5 }); texto(`VAS ${p}º CON ${e.gral[JUGADOR]} PTS`, xx + 10, y + 9, { t: 9.4, g: 0.2, c: C.blanco }); if (l === JUGADOR) { icono('corona', xx + 17, y + 34, 6, C.oro); texto('¡DEFIENDE EL LIDERATO!', xx + 30, y + 30, { t: 7.4, g: 0.18, c: C.oro }); } else { bandera(PILOTOS[l].pais, xx + 10, y + 29, 13, 9); texto(`LÍDER ${PILOTOS[l].nombre} ${e.gral[l]}`, xx + 29, y + 30, { t: 7.4, g: 0.18, c: C.oro }); } }
  else { panel(xx, y, 192, 48, { f: C.panel, k: 29, b: C.sombra, g: 1.4, c: 5 }); texto('DIFICULTAD', xx + 10, y + 10, { t: 7, g: 0.17, c: C.gris }); for (let q = 0; q < 3; q += 1) icono('estrella', xx + 18 + q * 20, y + 32, 8, q < m.nivel ? C.oro : C.morado); texto(['FÁCIL', 'MEDIA', 'DIFÍCIL'][m.nivel - 1], xx + 182, y + 26, { t: 11, g: 0.2, al: 'd', c: C.blanco }); }
  if (t > 45) { const k = 0.5 + 0.5 * Math.sin(t * 0.14); texto('TOCA PARA ARRANCAR', 180, 590, { t: 12, g: 0.2, al: 'c', c: mez32(C.gris, C.blanco, Math.round(k * 32)), b: C.tinta, bg: 1.6 }); } R(60, 612, 240, 3, C.tinta); R(60, 612, 240 * Math.min(1, t / PREVIA_PASOS), 3, c);
}
export function menus(e, t) { if (e.fase === 'menu') menuPrincipal(e, t); else if (e.fase === 'pista') elegirPista(e, t); else if (e.fase === 'auto') garaje(e, t); else ayuda(e, t); }
export { listaDe, capasDe, FUEGO, HIELO, FLOR, ancho, limite, suave };
