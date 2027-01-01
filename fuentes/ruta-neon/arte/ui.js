// Persever Z · piezas de la interfaz: paneles, botones, barras, banderas e iconos. Medidas en 360×640.
import * as M from './marco.js';
import { rgb, mez32, TRAMA, rect, rectA, poligono, circulo, anillo, suave } from './marco.js';
import { texto, ancho } from './letras.js';

export const C = { tinta: rgb(12, 7, 28), noche: rgb(24, 13, 52), panel: rgb(34, 18, 70), morado: rgb(62, 34, 116), cian: rgb(64, 236, 240), azul: rgb(58, 130, 255), mag: rgb(255, 72, 196), oro: rgb(255, 214, 84), nar: rgb(255, 146, 46), blanco: rgb(250, 248, 255), gris: rgb(176, 166, 212), sombra: rgb(112, 98, 156), verde: rgb(116, 232, 110), rojo: rgb(255, 72, 84), plata: rgb(206, 214, 236), bronce: rgb(226, 142, 86) };
export const CROMO = [rgb(255, 255, 255), rgb(224, 246, 255), rgb(160, 226, 255), rgb(92, 178, 255), rgb(66, 104, 226), rgb(255, 214, 240), rgb(255, 132, 214), rgb(228, 50, 166)];
export const FUEGO = [rgb(255, 252, 214), rgb(255, 236, 130), rgb(255, 200, 70), rgb(255, 150, 46), rgb(240, 90, 50)];
export const HIELO = [rgb(255, 255, 255), rgb(206, 255, 255), rgb(110, 240, 246), rgb(40, 186, 226)];
export const FLOR = [rgb(255, 240, 252), rgb(255, 178, 232), rgb(255, 92, 200), rgb(222, 34, 156)];

// Panel con esquinas cortadas. f: relleno (o [arriba, abajo]), k: opacidad 0-32, b: borde, g: grosor, c: corte de esquina
export function panel(x, y, w, h, { f = C.noche, k = 26, b = null, g = 1, c = 5 } = {}) {
  const { S, W, H, px } = M, x0 = Math.round(x * S) + M.OX, y0 = Math.round(y * S) + M.OY, an = Math.round(w * S), al = Math.round(h * S), ce = Math.round(c * S), gr = b === null ? 0 : Math.max(1, Math.round(g * S)), dos = Array.isArray(f), q = 32 - k;
  for (let j = Math.max(0, -y0), jf = Math.min(al, H - y0); j < jf; j += 1) {
    const yy = y0 + j, co = Math.max(0, ce - j, ce - (al - 1 - j)), fila = yy * W, a = fila + Math.max(0, x0 + co), z = fila + Math.min(W, x0 + an - co); if (z <= a) continue; if (gr && (j < gr || j >= al - gr)) { px.fill(b, a, z); continue; }
    const m = gr ? gr + (co ? gr >> 1 : 0) : 0, i0 = Math.max(a, fila + x0 + co + m), i1 = Math.min(z, fila + x0 + an - co - m); if (gr) { px.fill(b, a, Math.max(a, i0)); px.fill(b, Math.max(i0, i1), z); } if (k <= 0 || i1 <= i0) continue;
    if (!dos) { if (k >= 32) px.fill(f, i0, i1); else { const rb = (f & 0xff00ff) * k, v = (f & 0xff00) * k; for (let i = i0; i < i1; i += 1) { const o = px[i]; px[i] = 0xff000000 | ((((o & 0xff00ff) * q + rb) >>> 5) & 0xff00ff) | ((((o & 0xff00) * q + v) >>> 5) & 0xff00); } } continue; }
    const t = (yy & 3) << 2, u = (j / al) * 17 - 0.5; if (k >= 32) { const n = Math.min(4, i1 - i0); for (let i = 0; i < n; i += 1) px[i0 + i] = u > TRAMA[t | ((i0 + i - fila) & 3)] ? f[1] : f[0]; for (let i = 4; i0 + i < i1; i *= 2) px.copyWithin(i0 + i, i0, i0 + Math.min(i, i1 - i0 - i)); } else for (let i = i0; i < i1; i += 1) px[i] = mez32(px[i], u > TRAMA[t | ((i - fila) & 3)] ? f[1] : f[0], k);
  }
}
export const velo = (k, c = C.tinta) => { if (k > 0) rectA(0, 0, M.W, M.H, c, Math.min(32, Math.round(k))); };
export const R = (x, y, w, h, c) => rect(x * M.S + M.OX, y * M.S + M.OY, Math.max(1, w * M.S), Math.max(1, h * M.S), c);
export const RA = (x, y, w, h, c, k) => rectA(x * M.S + M.OX, y * M.S + M.OY, w * M.S, h * M.S, c, k);
export const P = (l, c, k) => poligono(l.map((v, i) => v * M.S + (i & 1 ? M.OY : M.OX)), c, k);
export const O = (x, y, r, c, k) => circulo(x * M.S + M.OX, y * M.S + M.OY, r * M.S, c, k);
export const A = (x, y, r0, r1, a0, a1, c, k) => anillo(x * M.S + M.OX, y * M.S + M.OY, r0 * M.S, r1 * M.S, a0, a1, c, k);
export const L = (x0, y0, x1, y1, c, g = 1) => M.linea(x0 * M.S + M.OX, y0 * M.S + M.OY, x1 * M.S + M.OX, y1 * M.S + M.OY, c, Math.max(1, Math.round(g * M.S)));
export const brillo = (x, y, r, c, f) => M.luz(x * M.S + M.OX, y * M.S + M.OY, r * M.S, c, f);

// Marco que late alrededor de lo elegido
export function marco(x, y, w, h, c, t, corte = 6) { const u = 0.5 + 0.5 * Math.sin(t * 0.12); panel(x - 2, y - 2, w + 4, h + 4, { k: 0, b: mez32(c, C.blanco, Math.round(u * 14)), g: 2, c: corte + 1 }); }

// Botón: cuerpo con luz arriba y canto abajo
export function boton(x, y, w, h, t, { c = C.mag, sel = false, tam = 13, fase = 0, icono: ic = null, claro = C.blanco } = {}) {
  const hundido = sel ? 0 : 1; panel(x, y + h - 10, w, 13, { f: mez32(c, C.tinta, 20), k: 32, c: 5 }); panel(x, y + hundido, w, h, { f: [mez32(c, C.blanco, sel ? 7 : 3), mez32(c, C.tinta, 7)], k: 32, b: mez32(c, C.blanco, sel ? 22 : 12), c: 5 });
  R(x + 6, y + hundido + 2, w - 12, 1, mez32(c, C.blanco, 20)); const an = ic ? tam * 0.8 : 0; texto(t, x + w / 2 + an, y + hundido + (h - tam) / 2, { t: tam, g: 0.2, al: 'c', c: claro, so: mez32(c, C.tinta, 24), sf: 1.4 }); if (ic) icono(ic, x + w / 2 + an - ancho(t, { t: tam, g: 0.2 }) / 2 - tam * 1.1, y + hundido + h / 2, tam * 0.62, claro);
  if (sel) marco(x, y, w, h + 2, C.blanco, fase);
}
// Texto que nunca se sale de su lugar: si mide más de max, se achica
export function cabe(t, x, y, max, o) { const w = ancho(t, o); texto(t, x, y + (w > max ? (o.t - (o.t * max) / w) / 2 : 0), w > max ? { ...o, t: (o.t * max) / w } : o); }
// Barra con segmentos. v: 0 a 1
export function barra(x, y, w, h, v, c, n = 10, fondo = C.tinta) { const p = w / n; for (let k = 0; k < n; k += 1) { const on = v * n > k + 0.02, u = Math.min(1, v * n - k); R(x + k * p, y, p - 1.4, h, mez32(fondo, C.morado, 12)); if (on) { R(x + k * p, y, (p - 1.4) * Math.max(0.2, u), h, c); R(x + k * p, y, (p - 1.4) * Math.max(0.2, u), Math.max(0.7, h * 0.28), mez32(c, C.blanco, 15)); } } }

// ---------- iconos (centro en x, y; t: medio tamaño)
export function icono(k, x, y, t, c = C.blanco, c2 = C.tinta) {
  if (k === 'copa') { P([x - t * 0.62, y - t * 0.95, x + t * 0.62, y - t * 0.95, x + t * 0.5, y - t * 0.1, x + t * 0.16, y + t * 0.24, x - t * 0.16, y + t * 0.24, x - t * 0.5, y - t * 0.1], c); for (const s of [-1, 1]) A(x + s * t * 0.66, y - t * 0.55, t * 0.2, t * 0.36, 0, 6.3, c); P([x - t * 0.14, y + t * 0.2, x + t * 0.14, y + t * 0.2, x + t * 0.14, y + t * 0.6, x - t * 0.14, y + t * 0.6], c); R(x - t * 0.52, y + t * 0.58, t * 1.04, t * 0.34, c); R(x - t * 0.4, y - t * 0.8, t * 0.2, t * 0.6, mez32(c, C.blanco, 20)); }
  else if (k === 'rayo') P([x + t * 0.2, y - t, x - t * 0.6, y + t * 0.14, x - t * 0.06, y + t * 0.14, x - t * 0.24, y + t, x + t * 0.6, y - t * 0.2, x + t * 0.06, y - t * 0.2], c);
  else if (k === 'gas') { R(x - t * 0.7, y - t * 0.9, t * 0.95, t * 1.8, c); R(x - t * 0.52, y - t * 0.7, t * 0.6, t * 0.55, c2); L(x + t * 0.3, y - t * 0.2, x + t * 0.62, y, c, t * 0.16); L(x + t * 0.62, y - t * 0.6, x + t * 0.62, y + t * 0.6, c, t * 0.16); L(x + t * 0.3, y - t * 0.86, x + t * 0.66, y - t * 0.5, c, t * 0.16); }
  else if (k === 'llave') { L(x - t * 0.5, y + t * 0.6, x + t * 0.3, y - t * 0.3, c, t * 0.34); A(x + t * 0.42, y - t * 0.42, t * 0.2, t * 0.54, 1.3, 6.1, c); }
  else if (k === 'crono') { A(x, y + t * 0.1, t * 0.6, t * 0.84, 0, 6.3, c); R(x - t * 0.16, y - t, t * 0.32, t * 0.3, c); L(x, y + t * 0.1, x + t * 0.3, y - t * 0.28, c, t * 0.18); }
  else if (k === 'volante') { A(x, y, t * 0.7, t * 0.98, 0, 6.3, c); R(x - t * 0.8, y - t * 0.12, t * 1.6, t * 0.26, c); R(x - t * 0.13, y, t * 0.26, t * 0.8, c); O(x, y, t * 0.28, c); }
  else if (k === 'cuadros') { L(x - t * 0.7, y - t * 0.9, x - t * 0.7, y + t, c, t * 0.18); for (let j = 0; j < 4; j += 1) for (let i = 0; i < 5; i += 1) R(x - t * 0.6 + i * t * 0.3, y - t * 0.85 + j * t * 0.28 + Math.sin(i * 0.9) * t * 0.08, t * 0.3, t * 0.28, (i + j) % 2 ? c2 : c); }
  else if (k === 'corona') { P([x - t, y - t * 0.5, x - t * 0.45, y, x, y - t * 0.85, x + t * 0.45, y, x + t, y - t * 0.5, x + t * 0.75, y + t * 0.7, x - t * 0.75, y + t * 0.7], c); }
  else if (k === 'atras') P([x - t * 0.7, y, x + t * 0.3, y - t * 0.8, x + t * 0.3, y - t * 0.26, x + t * 0.8, y - t * 0.26, x + t * 0.8, y + t * 0.26, x + t * 0.3, y + t * 0.26, x + t * 0.3, y + t * 0.8], c);
  else if (k === 'sube') P([x, y - t * 0.8, x + t * 0.8, y + t * 0.5, x - t * 0.8, y + t * 0.5], c); else if (k === 'baja') P([x, y + t * 0.8, x + t * 0.8, y - t * 0.5, x - t * 0.8, y - t * 0.5], c);
  else if (k === 'pregunta') { A(x, y, t * 0.78, t, 0, 6.3, c); texto('?', x, y - t * 0.56, { t: t * 1.15, g: 0.22, al: 'c', c }); }
  else if (k === 'disco') O(x, y, t, c);
  else if (k === 'video') { R(x - t, y - t * 0.6, t * 1.25, t * 1.2, c); P([x + t * 0.36, y, x + t, y - t * 0.55, x + t, y + t * 0.55], c); }
  else if (k === 'nota') { O(x - t * 0.5, y + t * 0.6, t * 0.34, c); O(x + t * 0.5, y + t * 0.42, t * 0.34, c); R(x - t * 0.32, y - t * 0.8, t * 0.18, t * 1.4, c); R(x + t * 0.66, y - t * 0.95, t * 0.18, t * 1.36, c); P([x - t * 0.32, y - t * 0.8, x + t * 0.84, y - t * 0.98, x + t * 0.84, y - t * 0.62, x - t * 0.32, y - t * 0.44], c); }
  else if (k === 'candado') { A(x, y - t * 0.2, t * 0.36, t * 0.58, -1.6, 1.6, c); R(x - t * 0.58, y - t * 0.2, t * 0.22, t * 0.3, c); R(x + t * 0.36, y - t * 0.2, t * 0.22, t * 0.3, c); R(x - t * 0.76, y, t * 1.52, t * 0.98, c); O(x, y + t * 0.38, t * 0.18, c2); R(x - t * 0.08, y + t * 0.4, t * 0.16, t * 0.36, c2); }
  else if (k === 'caja') { R(x - t * 0.9, y - t * 0.1, t * 1.8, t * 0.95, c); P([x - t * 0.95, y - t * 0.16, x - t * 0.7, y - t * 0.8, x + t * 0.7, y - t * 0.8, x + t * 0.95, y - t * 0.16], c); R(x - t * 0.9, y - t * 0.14, t * 1.8, t * 0.12, c2); R(x - t * 0.2, y - t * 0.24, t * 0.4, t * 0.44, c2); }
  else if (k === 'engrane') { for (let q = 0; q < 8; q += 1) { const a = (q * Math.PI) / 4; O(x + Math.sin(a) * t * 0.76, y - Math.cos(a) * t * 0.76, t * 0.2, c); } O(x, y, t * 0.7, c); O(x, y, t * 0.28, c2); }
  else if (k === 'garaje') { P([x - t, y - t * 0.25, x, y - t * 0.95, x + t, y - t * 0.25, x + t, y + t * 0.9, x - t, y + t * 0.9], c); R(x - t * 0.66, y - t * 0.05, t * 1.32, t * 0.95, c2); for (let q = 0; q < 3; q += 1) R(x - t * 0.66, y + t * (0.08 + q * 0.28), t * 1.32, t * 0.1, c); }
  else if (k === 'lista') { for (let q = 0; q < 3; q += 1) { O(x - t * 0.7, y - t * 0.62 + q * t * 0.62, t * 0.17, c); R(x - t * 0.36, y - t * 0.72 + q * t * 0.62, t * 1.2, t * 0.2, c); } }
  else if (k === 'brocha') { P([x + t * 0.95, y - t * 0.95, x + t * 0.6, y - t, x - t * 0.24, y + t * 0.06, x + t * 0.06, y + t * 0.36], c); P([x - t * 0.32, y + t * 0.14, x, y + t * 0.44, x - t * 0.3, y + t * 0.86, x - t * 0.95, y + t * 0.95, x - t * 0.76, y + t * 0.4], c); }
  else if (k === 'bien') { L(x - t * 0.7, y, x - t * 0.16, y + t * 0.6, c, t * 0.32); L(x - t * 0.16, y + t * 0.6, x + t * 0.8, y - t * 0.62, c, t * 0.32); }
  else if (k === 'flama') { P([x - t * 0.06, y - t, x + t * 0.34, y - t * 0.38, x + t * 0.56, y - t * 0.66, x + t * 0.8, y + t * 0.24, x + t * 0.52, y + t * 0.84, x, y + t, x - t * 0.52, y + t * 0.84, x - t * 0.8, y + t * 0.24, x - t * 0.52, y - t * 0.3, x - t * 0.32, y + t * 0.02], c); P([x + t * 0.06, y - t * 0.1, x + t * 0.4, y + t * 0.44, x + t * 0.2, y + t * 0.8, x - t * 0.2, y + t * 0.8, x - t * 0.38, y + t * 0.42], c2); }
  else if (k === 'estrella') { const l = []; for (let q = 0; q < 10; q += 1) { const a = (q * Math.PI) / 5, r = q % 2 ? t * 0.44 : t; l.push(x + Math.sin(a) * r, y - Math.cos(a) * r); } P(l, c); }
}

// ---------- banderas chicas (w × h)
const F = { am: rgb(255, 210, 46), az: rgb(30, 74, 176), ce: rgb(116, 186, 240), ro: rgb(216, 40, 54), ve: rgb(0, 132, 72), bl: rgb(248, 248, 255), ne: rgb(24, 20, 34), na: rgb(255, 136, 40), oro: rgb(206, 150, 40) };
const HZ = (...l) => (x, y, w, h) => { const s = l.reduce((a, q) => a + (q[1] || 1), 0); let u = 0; for (const [c, k = 1] of l) { R(x, y + (h * u) / s, w, (h * k) / s + 0.4, F[c]); u += k; } }, VT = (...l) => (x, y, w, h) => l.forEach((c, i) => R(x + (w * i) / l.length, y, w / l.length + 0.4, h, F[c]));
const con = (f, g) => (x, y, w, h) => { f(x, y, w, h); g(x, y, w, h); }, punto = (c, r = 0.16) => (x, y, w, h) => O(x + w / 2, y + h / 2, h * r, F[c]);
const cruz = (c, a, d = 0) => (x, y, w, h) => { R(x + w * (d ? 0.36 : 0.5) - (h * a) / 2, y, h * a, h, F[c]); R(x, y + (h * (1 - a)) / 2, w, h * a, F[c]); }; // cruz recta; d: nórdica
const banda = (c, a, baja) => (x, y, w, h) => { const g = w * a, y0 = baja ? y : y + h, y1 = baja ? y + h : y; P([x, y0, x + g, y0, x + w, y1 + (baja ? -h * a : h * a), x + w, y1, x + w - g, y1, x, y0 + (baja ? h * a : -h * a)], F[c]); }; // franja diagonal
const lados = (c, q = 1) => (x, y, w, h) => { P([x, y, x + w * 0.42 * q, y + h / 2, x, y + h], F[c]); }, inglesa = (x, y, w, h) => { R(x, y, w, h, F.az); banda('bl', 0.16, 1)(x, y, w, h); banda('bl', 0.16)(x, y, w, h); cruz('bl', 0.36)(x, y, w, h); cruz('ro', 0.2)(x, y, w, h); };
const BANDERAS = {
  // Copa Leyenda
  USA: (x, y, w, h) => { for (let k = 0; k < 7; k += 1) R(x, y + (h * k) / 7, w, h / 7 + 0.3, k % 2 ? F.bl : F.ro); R(x, y, w * 0.44, h * 0.57, F.az); for (const [a, b] of [[0.1, 0.13], [0.32, 0.13], [0.21, 0.28], [0.1, 0.43], [0.32, 0.43]]) R(x + w * a - 0.35, y + h * b - 0.35, 0.8, 0.8, F.bl); },
  CAN: (x, y, w, h) => { R(x, y, w, h, F.bl); R(x, y, w * 0.26, h, F.ro); R(x + w * 0.74, y, w * 0.26, h, F.ro); P([x + w / 2, y + h * 0.16, x + w * 0.67, y + h * 0.5, x + w / 2, y + h * 0.72, x + w * 0.33, y + h * 0.5], F.ro); R(x + w / 2 - 0.35, y + h * 0.6, 0.8, h * 0.26, F.ro); },
  JAM: (x, y, w, h) => { R(x, y, w, h, F.ve); P([x, y, x + w * 0.45, y + h / 2, x, y + h], F.ne); P([x + w, y, x + w * 0.55, y + h / 2, x + w, y + h], F.ne); banda('am', 0.17, 1)(x, y, w, h); banda('am', 0.17)(x, y, w, h); },
  HTI: con(HZ(['az'], ['ro']), (x, y, w, h) => { R(x + w * 0.36, y + h * 0.32, w * 0.28, h * 0.36, F.bl); O(x + w / 2, y + h / 2, h * 0.09, F.ve); }), BHS: con(HZ(['ce'], ['am'], ['ce']), lados('ne')), TTO: (x, y, w, h) => { R(x, y, w, h, F.ro); banda('bl', 0.34, 1)(x, y, w, h); banda('ne', 0.22, 1)(x, y, w, h); },
  GUY: (x, y, w, h) => { R(x, y, w, h, F.ve); P([x, y, x + w, y + h / 2, x, y + h], F.bl); P([x, y + h * 0.08, x + w * 0.92, y + h / 2, x, y + h * 0.92], F.am); P([x, y, x + w * 0.5, y + h / 2, x, y + h], F.ne); P([x, y + h * 0.1, x + w * 0.42, y + h / 2, x, y + h * 0.9], F.ro); },
  BRB: con(VT('az', 'am', 'az'), (x, y, w, h) => { R(x + w / 2 - 0.4, y + h * 0.25, 0.9, h * 0.5, F.ne); R(x + w * 0.39, y + h * 0.42, w * 0.22, 0.9, F.ne); R(x + w * 0.39, y + h * 0.27, 0.8, h * 0.2, F.ne); R(x + w * 0.61 - 0.8, y + h * 0.27, 0.8, h * 0.2, F.ne); }),
  SUR: con(HZ(['ve', 2], ['bl'], ['ro', 4], ['bl'], ['ve', 2]), punto('am', 0.17)), LCA: (x, y, w, h) => { R(x, y, w, h, F.ce); P([x + w / 2, y + h * 0.1, x + w * 0.74, y + h * 0.88, x + w * 0.26, y + h * 0.88], F.ne); P([x + w / 2, y + h * 0.5, x + w * 0.74, y + h * 0.88, x + w * 0.26, y + h * 0.88], F.am); },
  ATG: (x, y, w, h) => { R(x, y, w, h, F.ro); P([x, y, x + w, y, x + w / 2, y + h], F.ne); P([x + w * 0.2, y + h * 0.4, x + w * 0.8, y + h * 0.4, x + w / 2, y + h], F.ce); P([x + w * 0.35, y + h * 0.7, x + w * 0.65, y + h * 0.7, x + w / 2, y + h], F.bl); O(x + w / 2, y + h * 0.3, h * 0.14, F.am); },
  GRD: (x, y, w, h) => { R(x, y, w, h, F.ro); const a = x + w * 0.1, b = y + h * 0.15, c = w * 0.8, d = h * 0.7; R(a, b, c, d, F.am); P([a, b, a + c / 2, b + d / 2, a, b + d], F.ve); P([a + c, b, a + c / 2, b + d / 2, a + c, b + d], F.ve); O(x + w / 2, y + h / 2, h * 0.17, F.ro); O(x + w / 2, y + h / 2, h * 0.08, F.am); },
  DMA: (x, y, w, h) => { R(x, y, w, h, F.ve); cruz('am', 0.34)(x, y, w, h); cruz('ne', 0.22)(x, y, w, h); cruz('bl', 0.1)(x, y, w, h); O(x + w / 2, y + h / 2, h * 0.27, F.ro); O(x + w / 2, y + h / 2, h * 0.11, F.ve); },
  VCT: (x, y, w, h) => { R(x, y, w * 0.26, h, F.az); R(x + w * 0.26, y, w * 0.48, h, F.am); R(x + w * 0.74, y, w * 0.26, h, F.ve); for (const [a, b] of [[0.41, 0.36], [0.59, 0.36], [0.5, 0.66]]) O(x + w * a, y + h * b, h * 0.13, F.ve); },
  KNA: (x, y, w, h) => { P([x, y, x + w, y, x, y + h], F.ve); P([x + w, y, x + w, y + h, x, y + h], F.ro); banda('am', 0.3)(x, y, w, h); banda('ne', 0.2)(x, y, w, h); O(x + w * 0.36, y + h * 0.64, 0.6, F.bl); O(x + w * 0.64, y + h * 0.36, 0.6, F.bl); },
  BLZ: (x, y, w, h) => { R(x, y, w, h, F.az); R(x, y, w, h * 0.12, F.ro); R(x, y + h * 0.88, w, h * 0.12, F.ro); O(x + w / 2, y + h / 2, h * 0.3, F.bl); O(x + w / 2, y + h / 2, h * 0.17, F.ve); },
  JPN: con(HZ(['bl']), punto('ro', 0.3)), ITA: VT('ve', 'bl', 'ro'), FRA: VT('az', 'bl', 'ro'), DEU: HZ(['ne'], ['ro'], ['am']), NLD: HZ(['ro'], ['bl'], ['az']), NGA: VT('ve', 'bl', 've'), ESP: con(HZ(['ro'], ['am', 2], ['ro']), (x, y, w, h) => R(x + w * 0.24, y + h * 0.36, w * 0.13, h * 0.28, F.oro)), IND: con(HZ(['na'], ['bl'], ['ve']), punto('az', 0.13)),
  FIN: con(HZ(['bl']), cruz('az', 0.26, 1)), GBR: inglesa, MAR: con(HZ(['ro']), (x, y, w, h) => { O(x + w / 2, y + h / 2, h * 0.24, F.ve); O(x + w / 2, y + h / 2, h * 0.11, F.ro); }),
  AUS: (x, y, w, h) => { R(x, y, w, h, F.az); inglesa(x, y, w / 2, h / 2); for (const [a, b, r] of [[0.25, 0.77, 0.12], [0.75, 0.2, 0.07], [0.88, 0.42, 0.07], [0.63, 0.46, 0.07], [0.75, 0.8, 0.08]]) O(x + w * a, y + h * b, h * r, F.bl); },
  KOR: (x, y, w, h) => { R(x, y, w, h, F.bl); O(x + w / 2, y + h / 2, h * 0.27, F.az); R(x + w / 2 - h * 0.27, y + h / 2 - h * 0.27, h * 0.54, h * 0.02, F.bl); for (let j = 0; j < h * 0.27; j += 0.3) { const m = Math.sqrt((h * 0.27) ** 2 - j * j); R(x + w / 2 - m, y + h / 2 - j - 0.3, m * 2, 0.35, F.ro); } for (const [a, b] of [[0.13, 0.16], [0.77, 0.16], [0.13, 0.7], [0.77, 0.7]]) R(x + w * a, y + h * b, w * 0.1, h * 0.14, F.ne); },
  // copa normal
  COL: HZ(['am', 2], ['az'], ['ro']), ECU: con(HZ(['am', 2], ['az'], ['ro']), punto('bl', 0.2)), VEN: HZ(['am'], ['az'], ['ro']), MEX: con(VT('ve', 'bl', 'ro'), punto('ve', 0.14)), PER: VT('ro', 'bl', 'ro'), GTM: con(VT('ce', 'bl', 'ce'), punto('ve', 0.14)), ARG: con(HZ(['ce'], ['bl'], ['ce']), punto('am', 0.15)),
  SLV: con(HZ(['az'], ['bl'], ['az']), punto('ve', 0.13)), NIC: con(HZ(['ce'], ['bl'], ['ce']), punto('az', 0.13)), HND: con(HZ(['ce'], ['bl'], ['ce']), (x, y, w, h) => { for (const [a, b] of [[0, 0], [-0.18, -0.09], [0.18, -0.09], [-0.18, 0.09], [0.18, 0.09]]) R(x + w * (0.5 + a) - 0.5, y + h * (0.5 + b) - 0.5, 1, 1, F.az); }), PRY: con(HZ(['ro'], ['bl'], ['az']), punto('ve', 0.12)), BOL: HZ(['ro'], ['am'], ['ve']), CRI: HZ(['az'], ['bl'], ['ro', 2], ['bl'], ['az']),
  CHL: (x, y, w, h) => { R(x, y, w, h / 2, F.bl); R(x, y + h / 2, w, h / 2, F.ro); R(x, y, w * 0.36, h / 2, F.az); O(x + w * 0.18, y + h * 0.25, h * 0.12, F.bl); },
  PRI: (x, y, w, h) => { for (let k = 0; k < 5; k += 1) R(x, y + (h * k) / 5, w, h / 5 + 0.3, k % 2 ? F.bl : F.ro); P([x, y, x + w * 0.5, y + h / 2, x, y + h], F.az); O(x + w * 0.16, y + h / 2, h * 0.12, F.bl); },
  CUB: (x, y, w, h) => { for (let k = 0; k < 5; k += 1) R(x, y + (h * k) / 5, w, h / 5 + 0.3, k % 2 ? F.bl : F.az); P([x, y, x + w * 0.5, y + h / 2, x, y + h], F.ro); O(x + w * 0.16, y + h / 2, h * 0.12, F.bl); },
  URY: (x, y, w, h) => { for (let k = 0; k < 5; k += 1) R(x, y + (h * k) / 5, w, h / 5 + 0.3, k % 2 ? F.ce : F.bl); R(x, y, w * 0.4, h * 0.56, F.bl); O(x + w * 0.2, y + h * 0.28, h * 0.2, F.am); },
  BRA: (x, y, w, h) => { R(x, y, w, h, F.ve); P([x + w / 2, y + h * 0.1, x + w * 0.92, y + h / 2, x + w / 2, y + h * 0.9, x + w * 0.08, y + h / 2], F.am); O(x + w / 2, y + h / 2, h * 0.22, F.az); },
  PAN: (x, y, w, h) => { R(x, y, w / 2, h / 2, F.bl); R(x + w / 2, y, w / 2, h / 2, F.ro); R(x, y + h / 2, w / 2, h / 2, F.az); R(x + w / 2, y + h / 2, w / 2, h / 2, F.bl); O(x + w / 4, y + h / 4, h * 0.12, F.az); O(x + w * 0.75, y + h * 0.75, h * 0.12, F.ro); },
  DOM: (x, y, w, h) => { R(x, y, w, h, F.bl); const a = w * 0.42, b = h * 0.4; R(x, y, a, b, F.az); R(x + w - a, y, a, b, F.ro); R(x, y + h - b, a, b, F.ro); R(x + w - a, y + h - b, a, b, F.az); },
};
export function bandera(pais, x, y, w = 15, h = 10) { R(x - 0.7, y - 0.7, w + 1.4, h + 1.4, C.tinta); if (BANDERAS[pais]) BANDERAS[pais](x, y, w, h); else { for (let j = 0; j < 2; j += 1) for (let i = 0; i < 3; i += 1) R(x + (w * i) / 3, y + (h * j) / 2, w / 3 + 0.3, h / 2 + 0.3, (i + j) % 2 ? C.mag : C.cian); } }

// Entrada con rebote (0 a 1) para que las cosas lleguen con gracia
export const entra = (t, desde = 0, dura = 18) => { const u = Math.max(0, Math.min(1, (t - desde) / dura)); return 1 - (1 - u) ** 3 * Math.cos(u * 4.2); };
export const aparece = (t, desde = 0, dura = 14) => suave((t - desde) / dura);
export { texto, ancho, mez32 };
