// Persever Z · cielo y horizonte: degradado tramado que cambia con la hora, sol o luna, nubes, estrellas y capas de ciudad, sierra o mar.
import * as M from './marco.js';
import { TRAMA, azarFijo, mod, limite, rgb, luz, circulo } from './marco.js';
import { K, NIEBLAS } from './colores.js';
import { pincel, cosa } from './cosas.js';
import { HACER2, CUMBRE, viaLactea, erupcion, farolillos, fuegos } from './horizontes.js';

// ---------- capas del horizonte: tiras de casi 3 pantallas que se repiten sin costura
const CAPAS = {}; let SC = 1.5; // finura con que se dibujan las tiras (el hilo aparte no conoce la de la pantalla)
M.alCambiar(() => { cieloBuf = null; estrellas = null; });
export const fino = () => SC;
export function tira(alto) { // pincel que da la vuelta por la derecha
  const S = SC, w = Math.round(960 * S), h = Math.round(alto * S), L = pincel(w, h), d = L.d, r0 = L.r;
  L.r = (x, y, an, al, c) => { x = Math.round(x); an = Math.round(an); if (x + an > w) { r0(x, y, w - x, al, c); r0(0, y, x + an - w, al, c); } else if (x < 0) { r0(x + w, y, -x, al, c); r0(0, y, x + an, al, c); } else r0(x, y, an, al, c); };
  L.p = (x, y, c) => { x = mod(Math.round(x), w); y = Math.round(y); if (y >= 0 && y < h) d[y * w + x] = c; };
  L.pega = (s, x, y, an, al, f = null) => { for (let j = 0; j < al; j += 1) for (let i = 0; i < an; i += 1) { const c = s.d[Math.floor((j * s.h) / al) * s.w + Math.floor((i * s.w) / an)]; if (c) L.p(x + i, y + j, f ? f(c) : c); } };
  return L;
}
function ciudad(L, r, { min, max, ancho, prob, base = [K.torreA, K.torreB, K.torreC], neon = 0.3, hueco = 0 }) {
  const S = SC, v = Math.max(1, Math.round(1.3 * S)), sep = Math.max(3, Math.round(3.4 * S));
  for (let x = 0; x < L.w;) {
    const w = Math.round((ancho * (0.6 + r() * 0.9)) * S), h = Math.round((min + (max - min) * r() ** 1.6) * S), t = base[Math.floor(r() * base.length)], y = L.h - h, sd = Math.max(2, w >> 2);
    L.r(x, y, w, h, t + 1); L.r(x, y, Math.max(1, S), h, t + 2); L.r(x + w - sd, y, sd, h, t); L.r(x, y, w, Math.max(1, S), t + 3);
    const k = Math.floor(r() * 5); if (k === 0) L.r(x + w * 0.4, y - 12 * S, Math.max(1, S), 12 * S, t + 2); if (k === 1) { L.r(x + w * 0.2, y - 6 * S, w * 0.5, 6 * S, t + 1); L.r(x + w * 0.2, y - 6 * S, w * 0.5, 1, t + 3); } if (k === 2) for (let q = 0; q < 8 * S; q += 1) L.r(x + w * 0.2 + q * 0.4, y - q, w * 0.55 - q * 0.8, 1, t + 1);
    if (k === 0) L.r(x + w * 0.4 - 1, y - 13 * S, Math.max(2, 2 * S), Math.max(1, S), K.rojo + 1);
    for (let j = y + sep; j < L.h - sep; j += sep) for (let i = x + sep * 0.7; i < x + w - sd - v; i += sep) { const q = r(); if (q < prob) L.r(i, j, v, v, q < prob * 0.24 ? K.ventanaF + 1 : K.ventana + Math.floor(r() * 3)); }
    if (r() < neon) { const n = [K.magenta, K.cian, K.ambar, K.violeta][Math.floor(r() * 4)]; L.r(x, y + S, w - sd, Math.max(1, S), n + 1); if (r() < 0.5) L.r(x + w * 0.3, y + 6 * S, Math.max(2, 3 * S), Math.min(h - 10, 22 * S), n + 1); }
    x += w + Math.round(r() * hueco * S);
  }
}
export function ruido(r, n) { const a = Array.from({ length: n }, () => r()); return (x) => { const q = mod(x, 1) * n, i = Math.floor(q), u = q - i, s = u * u * (3 - 2 * u); return a[i % n] * (1 - s) + a[(i + 1) % n] * s; }; }
export function monte(L, r, base, amp, c, n, tonos, picos = 6) { // sierra con caras de luz y sombra
  const S = SC, f1 = ruido(r, picos), f2 = ruido(r, picos * 3), f3 = ruido(r, picos * 9), alt = (x) => (base + amp * (f1(x / L.w) * 0.68 + f2(x / L.w) * 0.24 + f3(x / L.w) * 0.08)) * S;
  for (let x = 0; x < L.w; x += 1) { const h = alt(x), pend = alt(x + 3 * S) - alt(x - 3 * S), y0 = L.h - h; for (let y = Math.max(0, Math.round(y0)); y < L.h; y += 1) { const q = (y - y0) / h, m = (f3((x + (y - y0) * 0.6) / L.w) - 0.5) * 1.6, t = tonos * (0.62 + pend * 0.045 / S - q * 0.42) + m; L.p(x, y, c + Math.max(0, Math.min(n - 1, Math.round(t + (TRAMA[((y & 3) << 2) | (x & 3)] - 7.5) / 20)))); } }
  return alt;
}
const HACER = {
  ciudad() { const L = tira(74), r = azarFijo(17); ciudad(L, r, { min: 10, max: 66, ancho: 15, prob: 0.3, hueco: 5 }); return L.s; },
  metro() { const L = tira(120), r = azarFijo(29); ciudad(L, r, { min: 24, max: 112, ancho: 20, prob: 0.42, hueco: 2 }); return L.s; },
  metro2() { const L = tira(150), r = azarFijo(43); ciudad(L, r, { min: 22, max: 134, ancho: 30, prob: 0.5, neon: 0.55, hueco: 26 }); return L.s; },
  hoteles() { const L = tira(78), r = azarFijo(61), S = SC; for (let x = 0; x < L.w - 20;) { const s = cosa('hotel', Math.floor(r() * 4), 60 * S), h = (34 + r() * 34) * S, w = (h * s.w) / s.h; L.pega(s, x, L.h - h, w, h); x += w * 0.86 + r() * 16 * S; } for (let x = 0; x < L.w; x += (16 + r() * 34) * S) { const s = cosa('palmera', Math.floor(r() * 4), 40 * S), h = (24 + r() * 18) * S; L.pega(s, x, L.h - h, (h * s.w) / s.h, h, (c) => (c >= K.palma && c < K.palma + 6 ? K.palma + Math.max(0, c - K.palma - 1) : c)); } return L.s; },
  cabo() { const L = tira(52), r = azarFijo(83), S = SC; for (let x = 0; x < L.w * 0.42; x += 1) { const u = x / (L.w * 0.42), h = (8 + 26 * Math.sin(u * Math.PI) ** 0.7 + 4 * Math.sin(u * 21)) * S; for (let y = L.h - h; y < L.h; y += 1) L.p(x, y, K.pino + Math.max(0, Math.min(4, Math.round(3 - ((y - L.h + h) / h) * 3 + Math.sin(x * 0.3) * 0.5)))); } for (let k = 0; k < 40; k += 1) { const x = r() * L.w * 0.38, y = L.h - (3 + r() * 15) * S; L.r(x, y, 3 * S, 3 * S, K.blanco + 2); L.r(x, y, S, S, K.ventana + 1); } const fx = L.w * 0.3; L.r(fx, L.h - 50 * S, 5 * S, 24 * S, K.blanco + 3); L.r(fx, L.h - 44 * S, 5 * S, 4 * S, K.rojo + 1); L.r(fx, L.h - 34 * S, 5 * S, 4 * S, K.rojo + 1); L.r(fx - S, L.h - 52 * S, 7 * S, 3 * S, K.farol + 2); for (const [x, h] of [[0.55, 22], [0.66, 15], [0.8, 26], [0.92, 13]]) { const s = cosa('velero', 0, h * S); L.pega(s, x * L.w, L.h - h * S, (h * S * s.w) / s.h, h * S); } return L.s; },
  gruas() { const L = tira(92), r = azarFijo(101), S = SC; for (let x = 0; x < L.w; x += (40 + r() * 60) * S) { const s = cosa('contenedores', Math.floor(r() * 9), 20 * S), h = (12 + r() * 12) * S; L.pega(s, x, L.h - h, (h * s.w) / s.h, h); } for (let k = 0; k < 7; k += 1) { const s = cosa('grua', 0, 80 * S), h = (50 + r() * 38) * S; L.pega(s, ((k + r() * 0.6) * L.w) / 7, L.h - h, (h * s.w) / s.h, h); } const bx = L.w * 0.4; L.r(bx, L.h - 20 * S, 150 * S, 20 * S, K.azulS + 1); L.r(bx, L.h - 20 * S, 150 * S, 3 * S, K.rojo + 1); L.r(bx + 116 * S, L.h - 46 * S, 26 * S, 26 * S, K.blanco + 2); for (let k = 0; k < 12; k += 1) for (let j = 0; j < 1 + Math.floor(r() * 3); j += 1) L.r(bx + (6 + k * 9) * S, L.h - (28 + j * 8) * S, 8 * S, 7 * S, [K.teja, K.azul, K.amarillo, K.turquesa, K.naranja][Math.floor(r() * 5)] + 2); return L.s; },
  loma() { // barrio que sube por la loma: casitas de colores apiladas
    const L = tira(104), r = azarFijo(127), S = SC, f = ruido(r, 5), alt = (x) => (26 + 66 * f(x / L.w)) * S, cs = [K.rosa, K.amarillo, K.turquesa, K.naranja, K.azul, K.verde, K.lila, K.blanco];
    for (let x = 0; x < L.w; x += 1) for (let y = L.h - alt(x) * 0.96; y < L.h; y += 1) L.p(x, y, K.pino + 1);
    for (let y0 = 96; y0 > 2; y0 -= 6) for (let x = r() * 8 * S; x < L.w; x += (9 + r() * 5) * S) { if (y0 * S > alt(x + 5 * S) - 6 * S) continue; const c = cs[Math.floor(r() * 8)], w = (8 + r() * 4) * S, h = (8 + r() * 4) * S, y = L.h - y0 * S - h * 0.4; L.r(x, y, w, h + 4 * S, c + 1); L.r(x, y, w * 0.72, h + 4 * S, c + 2); L.r(x, y, w, Math.max(1, S), c + 3); if (r() < 0.3) L.r(x - S * 0.5, y - S, w + S, S * 1.6, K.teja + 2); L.r(x + 1.6 * S, y + 3 * S, 2 * S, 2.2 * S, r() < 0.55 ? K.ventana + 1 : K.apagada); if (w > 10 * S) L.r(x + 5 * S, y + 3 * S, 1.8 * S, 2.2 * S, r() < 0.5 ? K.ventana + 2 : K.apagada); }
    const cx = L.w * 0.52; L.r(cx - 6 * S, L.h - alt(cx) - 14 * S, 12 * S, 18 * S, K.amarillo + 2); L.r(cx - 7 * S, L.h - alt(cx) - 30 * S, 5 * S, 22 * S, K.amarillo + 3); L.r(cx + 2 * S, L.h - alt(cx) - 30 * S, 5 * S, 22 * S, K.amarillo + 1); return L.s;
  },
  volcan() {
    const L = tira(150), r = azarFijo(149), S = SC; monte(L, r, 22, 34, K.torreB, 4, 3.4, 9);
    const cx = L.w * 0.36, alto = 138 * S, an = 232 * S; for (let x = -an; x <= an; x += 1) { const u = Math.abs(x) / an, h = alto * (1 - u) ** 1.55 * (1 - 0.1 * Math.max(0, 1 - (u * 16) ** 2)); for (let y = L.h - h; y < L.h; y += 1) { const q = (L.h - y) / alto, nieve = q > 0.52 + 0.09 * Math.sin(x * 0.13 / S + 1) + 0.05 * Math.sin(x * 0.41 / S), t = (x < 0 ? 0.72 : 0.36) + 0.12 * Math.sin((x * 0.09 + q * 9) / 1.2) + (TRAMA[((y & 3) << 2) | (x & 3)] - 7.5) / 60; L.p(cx + x, y, nieve ? K.nieve + Math.max(0, Math.min(2, Math.floor(t * 3))) : K.torreB + 1 + Math.max(0, Math.min(2, Math.floor(t * 3)))); } }
    monte(L, r, 6, 34, K.pino, 5, 3, 11); return L.s;
  },
  pinos() { const L = tira(66), r = azarFijo(163), S = SC; for (const [b, t] of [[0, 0], [1, 1]]) for (let x = 0; x < L.w; x += (6 + r() * 5) * S) { const h = (26 + r() * (b ? 18 : 36)) * S, w = h * 0.34; for (let y = 0; y < h; y += 1) { const an = (w * (y / h) * (0.7 + 0.3 * ((y / (5 * S)) % 1))); L.r(x - an / 2, L.h - h + y, an, 1, K.pino + t); L.r(x - an / 2, L.h - h + y, Math.max(1, an * 0.3), 1, K.pino + t + 1); } } return L.s; },
  lomas() { const L = tira(50), r = azarFijo(181); monte(L, r, 8, 38, K.palma, 5, 3.4, 5); for (let k = 0; k < 90; k += 1) { const x = r() * L.w, y = L.h - r() * 22 * SC; if (L.lee(x, y)) L.r(x, y, 3 * SC, 2 * SC, K.pino + 1); } return L.s; },
  mesas() { const L = tira(84), r = azarFijo(199); mesetas(L, r, 9, 30, 76, 0); return L.s; },
  mesas2() { const L = tira(70), r = azarFijo(211); mesetas(L, r, 11, 16, 62, 0.4); return L.s; },
};
function mesetas(L, r, n, min, max, hueco) {
  const S = SC; for (let y = L.h - 12 * S; y < L.h; y += 1) L.r(0, y, L.w, 1, K.rocaR + 2);
  for (let k = 0; k < n; k += 1) { const w = (50 + r() * 90) * S * (1 - hueco * 0.4), h = (min + (max - min) * r()) * S, x = ((k + r() * 0.5) * L.w) / n, f = ruido(r, 14); for (let i = 0; i < w; i += 1) { const u = i / w, bo = Math.min(1, u * 9, (1 - u) * 9), hh = h * (0.36 + 0.64 * bo) * (0.94 + 0.06 * f(u)); for (let y = 0; y < hh; y += 1) { const q = y / h, estr = Math.sin(q * 26 + f(u * 2) * 3) * 0.5, t = 3.8 - u * 2.6 + estr - (q < 0.06 ? -0.9 : 0) - q * 0.4 + (f(u) - 0.5) * 1.6; L.p(x + i, L.h - hh + y, K.rocaR + Math.max(0, Math.min(5, Math.round(t + (TRAMA[((y & 3) << 2) | (i & 3)] - 7.5) / 22)))); } } }
}
export function hacerCapa(n, S) { SC = S; return n === 'nubes' ? hacerNubes() : (HACER[n] || HACER2[n])(); }
export const recibirCapa = (n, S, r) => { CAPAS[`${n}|${S}`] = r; };
const capa = (n) => CAPAS[`${n}|${M.S}`];

// Pinta una tira corrida `off` pixeles con la base en la fila yb. umbral: 16 = entera; menos = se disuelve por trama.
function pintaTira(s, off, yb, pal, o, umbral = 16) {
  if (!s) return; // aún no está lista
  const { W, px } = M, y0 = Math.round(yb - s.h), B = px, d = s.d, sw = s.w; off = mod(Math.round(off), sw); const hasta = Math.min(M.H, y0 + s.h);
  for (let y = Math.max(0, y0); y < hasta; y += 1) {
    const f = (y - y0) * sw; let x = 0, u = off;
    if (umbral >= 16) for (let i = y * W; x < W; x += 1, i += 1) { const c = d[f + u]; if (c) B[i] = pal[o + c]; u += 1; if (u === sw) u = 0; }
    else { const t = (y & 3) << 2; for (let i = y * W; x < W; x += 1, i += 1) { const c = d[f + u]; if (c && TRAMA[t | (x & 3)] < umbral) B[i] = pal[o + c]; u += 1; if (u === sw) u = 0; } }
  }
}

// ---------- degradado del cielo: se rehace por partes en cada cuadro (la hora cambia despacio)
let cieloBuf = null, filaLista = 0, estrellas = null;
export const ALTO_CIELO = () => Math.round(400 * M.S);
function filasCielo(H, horiz, desde, hasta) {
  const { W } = M, n = H.cielo.length - 1, SUB = 9, p = [0, 0, 0, 0];
  for (let y = desde; y < hasta; y += 1) {
    const t = Math.min(0.99999, y / horiz) ** 1.12 * n * SUB, b = Math.floor(t), fr = t - b, col = (q) => { const i = Math.min(n - 1, Math.floor(q / SUB)), u = q / SUB - i, a = H.cielo[i], z = H.cielo[i + 1]; return rgb((a[0] + (z[0] - a[0]) * u) | 0, (a[1] + (z[1] - a[1]) * u) | 0, (a[2] + (z[2] - a[2]) * u) | 0); }, c0 = col(b), c1 = col(Math.min(n * SUB, b + 1));
    for (let x = 0; x < 4; x += 1) p[x] = fr * 16 > TRAMA[((y & 3) << 2) | x] ? c1 : c0;
    const o = y * W; cieloBuf[o] = p[0]; cieloBuf[o + 1] = p[1]; cieloBuf[o + 2] = p[2]; cieloBuf[o + 3] = p[3]; for (let k = 4; k < W; k *= 2) cieloBuf.copyWithin(o + k, o, o + Math.min(k, W - k));
  }
}
function hacerNubes() {
  const S = SC, r = azarFijo(77); return [[40, 9, 0.5], [66, 7, 1]].map(([al, n, e]) => {
    const L = tira(al), d = L.d; for (let k = 0; k < n; k += 1) { const cx = ((k + r() * 0.7) * L.w) / n, cy = (0.55 + r() * 0.2) * L.h, an = (34 + r() * 60) * S * e; for (let q = 0; q < 16; q += 1) { const u = (r() - 0.5) * 2, rad = (4 + r() * 9) * S * e * (1 - Math.abs(u) * 0.6), x0 = cx + u * an, y0 = cy - (1 - Math.abs(u)) * 7 * S * e * r(); for (let y = -rad; y <= rad * 0.62; y += 1) for (let x = -rad * 1.7; x <= rad * 1.7; x += 1) if ((x / 1.7) ** 2 + y * y < rad * rad) L.p(x0 + x, y0 + y, 1); } }
    // luz: el borde de abajo (o el de arriba de día) toma los tonos claros
    const base = d.slice(); for (let x = 0; x < L.w; x += 1) { let prof = 0; for (let y = L.h - 1; y >= 0; y -= 1) { const i = y * L.w + x; if (!base[i]) { prof = 0; continue; } prof += 1; const t = prof / (7 * S * e) + (TRAMA[((y & 3) << 2) | (x & 3)] - 7.5) / 26; d[i] = t < 0.35 ? 4 : t < 0.9 ? 3 : t < 1.9 ? 2 : 1; } } return L.s;
  });
}
const palN = new Uint32Array(8);

// Fondo completo hasta la fila del horizonte. o: { H (hora), horiz (fila), corre (px que gira la vista), t (tiempo en pasos), pal (paleta del mundo), za, zb, mz (mezcla entre escenarios 0-1) }
export function fondo(o) {
  const { W, S, px } = M, { H, horiz, corre, t, pal } = o, alto = ALTO_CIELO(), base = Math.round(300 * S);
  if (!cieloBuf || cieloBuf.length !== W * alto) { cieloBuf = new Uint32Array(W * alto); filasCielo(H, base, 0, alto); filaLista = 0; }
  else if (o.nuevo) filasCielo(H, base, 0, alto); else { const n = Math.ceil(alto / 14); filasCielo(H, base, filaLista, Math.min(alto, filaLista + n)); filaLista = filaLista + n >= alto ? 0 : filaLista + n; }
  const sube = Math.round(horiz - base), hasta = Math.min(M.H, Math.ceil(horiz) + 2);
  if (sube >= 0) { for (let y = 0; y < sube; y += 1) px.set(cieloBuf.subarray(0, W), y * W); px.set(cieloBuf.subarray(0, (hasta - sube) * W), sube * W); } else px.set(cieloBuf.subarray(-sube * W, (hasta - sube) * W), 0);
  // estrellas
  if (H.astros > 0.03) {
    if (!estrellas) { const r = azarFijo(5); estrellas = Array.from({ length: 90 }, () => [r() * W * 1.6, r() ** 1.4 * 235 * S, r(), r()]); }
    for (const [x, y, b, f] of estrellas) { if (b > H.astros) continue; const q = Math.floor(mod(x - corre * 0.9, W * 1.6)), yy = Math.floor(y + sube * 0.4), br = 0.55 + 0.45 * Math.sin(t * 0.05 + f * 40); if (q < W - 2 && yy > 1) { const c = br > 0.8 ? 0xfffff0ff : br > 0.4 ? 0xffd8b4c8 : 0xff9c7a90; px[yy * W + q] = c; if (f > 0.9 && br > 0.7) { px[yy * W + q + 1] = 0xffb48ca4; px[yy * W + q - 1] = 0xffb48ca4; px[(yy + 1) * W + q] = 0xffb48ca4; px[(yy - 1) * W + q] = 0xffb48ca4; } } }
  }
  if (H.via > 0.04) viaLactea(H.via, corre, horiz);
  // sol o luna
  const s = H.sol, sx = Math.round(W * 0.56 - corre), sy = horiz - s.y * S, R = s.r * S;
  if (sx > -R * 3 && sx < W + R * 3 && sy - R < horiz) {
    const [a, b, c] = s.c; if (!s.luna || H.astros > 0.2 || !H.lluvia) luz(sx, sy, R * (s.luna ? 3.2 : 2.7), rgb(b[0] | 0, b[1] | 0, b[2] | 0), s.luna ? 0.3 : 0.5 - H.amb[1] * 0.16, hasta);
    for (let y = Math.max(0, Math.ceil(sy - R)); y < Math.min(hasta, sy + R); y += 1) {
      const u = (y - sy + R) / (2 * R); if (!s.luna && u > 0.5 && s.y < 80) { const f = (u - 0.5) * 2, q = mod(y - sy + t * 0.12 * S, 9 * S) / (9 * S); if (q < 0.12 + f * 0.42) continue; }
      const dx = Math.sqrt(Math.max(0, R * R - (y - sy) * (y - sy))), v = u < 0.5 ? u * 2 : u * 2 - 1, p = u < 0.5 ? a : b, z = u < 0.5 ? b : c, col = rgb((p[0] + (z[0] - p[0]) * v) | 0, (p[1] + (z[1] - p[1]) * v) | 0, (p[2] + (z[2] - p[2]) * v) | 0), x0 = Math.max(0, Math.round(sx - dx)), x1 = Math.min(W, Math.round(sx + dx)); if (x1 > x0) px.fill(col, y * W + x0, y * W + x1);
    }
    if (s.luna) for (const [ox, oy, r] of [[-0.35, -0.2, 0.24], [0.3, 0.16, 0.17], [-0.05, 0.42, 0.14], [0.2, -0.45, 0.1]]) circulo(sx + ox * R, sy + oy * R, r * R, rgb(c[0] | 0, c[1] | 0, c[2] | 0), 20);
  }
  // nubes
  const nubes = capa('nubes'); H.nubes.forEach((c, i) => { palN[i + 1] = rgb(c[0] | 0, c[1] | 0, c[2] | 0); });
  if (nubes) { pintaTira(nubes[0], corre * 0.95 + t * 0.04 * S + 200, horiz - 78 * S, palN, 0); pintaTira(nubes[1], corre + t * 0.09 * S, horiz - 128 * S, palN, 0); }
  if (H.farolillos > 0.04) farolillos(H.farolillos, t, corre, horiz); if (o.fuegos > 0) fuegos(o.fuegos, t, corre, horiz);
  // capas del horizonte; entre un escenario y otro, lo viejo se hunde detrás de la tierra y lo nuevo va saliendo
  const mz = o.mz, hunde = (n, k, c, nv) => { const s = n && capa(n); if (s && k > 0.01) { const u = k * k * (3 - 2 * k); pintaTira(s, c, horiz + S + (1 - u) * s.h, pal, nv * 256); } };
  const A = o.za, Z = o.zb, l = corre * 1.08 + 90 * S, c = corre * 1.3, ka = limite(1 - mz * 2, 0, 1), kb = limite(mz * 2 - 1, 0, 1), mar = A.mar || Z.mar;
  if (A.lejos === Z.lejos) hunde(A.lejos, 1, l, mar ? 8 : 9); else { hunde(A.lejos, limite(1.6 - mz * 2, 0, 1), l, 9); hunde(Z.lejos, limite(mz * 2 - 0.4, 0, 1), l, 9); }
  if (A.lejos === 'erupcion') { const s = capa('erupcion'); if (s) { let x = mod(CUMBRE.x * s.w - Math.round(l), s.w); if (x > W + 120 * S) x -= s.w; erupcion(x, horiz + S - CUMBRE.alto * S, t, 1); } }
  if (A.cerca === Z.cerca) hunde(A.cerca, 1, c, 4); else { hunde(A.cerca, ka, c, 4); hunde(Z.cerca, kb, c, 4); }
}
export { NIEBLAS };
