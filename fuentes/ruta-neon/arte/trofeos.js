// Persever Z · trofeos torneados: la copa de la celebración, el casco dorado del primer campeonato y la copa de la colección completa.
import * as M from './marco.js';
import { rgb, mez32, limite, TRAMA } from './marco.js';
import { C, brillo, R, O, P, L, texto } from './ui.js';

// ---------- copa torneada: cada fila es un círculo visto de lado; el metal refleja en franjas que se corren al girar
const ORO = [[64, 24, 30], [112, 50, 26], [168, 90, 28], [216, 140, 36], [248, 190, 60], [255, 222, 110], [255, 244, 180], [255, 255, 240]], PLATA = [[40, 36, 70], [74, 72, 112], [118, 120, 160], [162, 168, 202], [200, 206, 230], [226, 232, 246], [244, 248, 255], [255, 255, 255]];
const tonos = (l) => Uint32Array.from(l.map(([r, g, b]) => rgb(r, g, b))), T_ORO = tonos(ORO), T_PLATA = tonos(PLATA), T_BASE = tonos([[10, 6, 24], [20, 12, 42], [34, 20, 66], [52, 32, 96], [78, 50, 130], [110, 78, 168], [160, 126, 210], [210, 190, 240]]);
const PERFIL = [[0, 43], [3, 45], [6, 43], [10, 41], [24, 40], [38, 37], [50, 31], [60, 22], [68, 12], [73, 7], [80, 5.4], [84, 10], [88, 10], [92, 5.4], [98, 6], [103, 13], [107, 23], [110, 24]], radio = (y) => { for (let i = 1; i < PERFIL.length; i += 1) if (y <= PERFIL[i][0]) { const [a, r] = PERFIL[i - 1], [b, q] = PERFIL[i]; return r + ((q - r) * (y - a)) / (b - a); } return 0; };
const REFLEJO = (() => { const p = [[-1, 0.4], [-0.86, 1.6], [-0.62, 4.6], [-0.44, 6.9], [-0.3, 4.4], [-0.06, 3], [0.16, 2.3], [0.36, 3.4], [0.56, 5.6], [0.7, 3.6], [0.86, 1.4], [1, 0.2]]; return (u) => { for (let i = 1; i < p.length; i += 1) if (u <= p[i][0]) { const [a, x] = p[i - 1], [b, y] = p[i]; return x + ((y - x) * (u - a)) / (b - a); } return 0; }; })();
export function copa(cx, cy, k, giro, plata = false, real = false) { // (cx, cy): centro de la base, en 360×640; k: escala (1 = 150 de alto)
  const { W, H, S, px } = M, e = k * S, X = cx * S, y0 = cy * S - 142 * e, T = plata ? T_PLATA : T_ORO, tono = (x, y, v, R0 = T) => { x |= 0; y |= 0; if (x < 0 || x >= W || y < 0 || y >= H) return; const q = v + (TRAMA[((y & 3) << 2) | (x & 3)] - 7.5) / 15; px[y * W + x] = R0[q < 0 ? 0 : q > 7 ? 7 : q | 0]; };
  const asa = (f) => { const c = Math.cos(f), s = Math.sin(f), g = 5.2; for (let q = 0; q <= 60; q += 1) { const u = q / 60, r = 38 + 27 * Math.sin(u * Math.PI) ** 0.8 - u * 8, y = 11 + u * 40, x = r * c; for (let b = -g; b <= g; b += 0.7 / e) for (let a = -g; a <= g; a += 0.7 / e) if (a * a + b * b < g * g) tono(X + (x + a * (0.5 + 0.5 * Math.abs(s))) * e, y0 + (y + b) * e, 3.6 - a * 0.42 - b * 0.4 + (s < 0 ? -1.4 : 0.4)); } }; // tubo
  if (Math.sin(giro) < 0) asa(giro); else asa(giro + Math.PI);
  for (let y = 0; y < 110 * e; y += 1) { const v = y / e, r = radio(v), an = r * e, curva = (radio(v + 1) - radio(v - 1)) * 0.5; for (let x = Math.ceil(-an); x < an; x += 1) { const u = x / an; tono(X + x, y0 + y, REFLEJO(limite(u + Math.sin(giro * 2) * 0.05, -1, 1)) * (v < 74 ? 1 : 0.9) + (curva > 0 ? 0.9 : curva < -0.7 ? -0.9 : 0) - (v > 56 && v < 74 ? 0.8 : 0)); } }
  if (!real) for (let y = -7; y <= 7; y += 1 / e) { const d = 39 * Math.sqrt(1 - (y / 7) ** 2 || 0); for (let x = -d; x <= d; x += 1 / e) tono(X + x * e, y0 + (3 + y) * e, 1.2 + (x / 39 + 1) * 1.6 + (y > 0 ? 1.4 : 0)); } // boca
  for (let y = 0; y < 32 * e; y += 1) { const v = y / e, r = v < 4 ? 32 : v > 26 ? 37 : 31, an = r * e; for (let x = Math.ceil(-an); x < an; x += 1) tono(X + x, y0 + (110 * e) + y, REFLEJO(x / an) * 0.62 + (v < 1.5 || (v > 26 && v < 27.5) ? 2.4 : 0), T_BASE); } R(cx - 17 * k, cy - 24 * k, 34 * k, 12 * k, plata ? C.plata : C.oro); texto('1º', cx, cy - 22.6 * k, { t: 9 * k, g: 0.22, al: 'c', c: rgb(80, 34, 20) });
  if (Math.sin(giro) < 0) asa(giro + Math.PI); else asa(giro);
  const f = -Math.sin(giro), z = Math.cos(giro); if (z > 0.1) { const l = [], r = 13; for (let q = 0; q < 10; q += 1) { const a = (q * Math.PI) / 5, d = q % 2 ? r * 0.45 : r; l.push(X + (f * 30 + Math.sin(a) * d * z) * e, y0 + (28 - Math.cos(a) * d) * e); } M.poligono(l, rgb(255, 255, 236)); M.poligono(l.map((v, i) => v + (i % 2 ? 1 : 1) * S), plata ? rgb(120, 126, 170) : rgb(176, 96, 24), 14); }
}
export function destello(x, y, r, c = C.blanco) { L(x - r, y, x + r, y, c, 0.8); L(x, y - r, x, y + r, c, 0.8); O(x, y, r * 0.24, c); brillo(x, y, r * 1.3, rgb(255, 240, 190), 0.6); }
// Copa de la colección completa: la misma, más alta, con tapa, banda de gemas y estrella que gira arriba
const GEMAS = [C.rojo, C.cian, C.mag, C.verde, C.azul, C.nar];
export function copaReal(cx, cy, k, giro) {
  brillo(cx, cy - 90 * k, 120 * k, rgb(255, 180, 50), 0.6); copa(cx, cy, k, giro, false, true); const { W, H, S, px } = M, e = k * S, X = cx * S, y0 = cy * S - 142 * e, T = T_ORO;
  const pon = (x, y, v) => { x |= 0; y |= 0; if (x < 0 || x >= W || y < 0 || y >= H) return; const q = v + (TRAMA[((y & 3) << 2) | (x & 3)] - 7.5) / 15; px[y * W + x] = T[q < 0 ? 0 : q > 7 ? 7 : q | 0]; };
  for (let y = -30 * e; y < 6 * e; y += 1) { const v = y / e, r = v < -24 ? 5 : v > 1 ? 45 : 44 * Math.sqrt(Math.max(0, 1 - ((v - 2) / 27) ** 2)), an = r * e; for (let x = Math.ceil(-an); x < an; x += 1) pon(X + x, y0 + y, REFLEJO(limite(x / an + Math.sin(giro * 2) * 0.05, -1, 1)) + (v > 1 ? 1 : v < -20 ? 0.6 : 0.2)); }
  for (let q = 0; q < 12; q += 1) { const a = giro + (q * Math.PI) / 6, z = Math.cos(a); if (z < 0.08) continue; const x = cx + Math.sin(a) * 40.5 * k, y = cy - (142 - 15) * k; O(x, y, 3.6 * k * (0.5 + 0.5 * z), C.tinta); O(x, y, 2.9 * k * (0.5 + 0.5 * z), GEMAS[q % 6]); R(x - 1.2 * k, y - 1.6 * k, 1.4 * k, 1.2 * k, C.blanco); }
  const l = [], g = Math.cos(giro * 1.6), yy = cy - 184 * k; for (let q = 0; q < 10; q += 1) { const a = (q * Math.PI) / 5, d = (q % 2 ? 6 : 14) * k; l.push(X + Math.sin(a) * d * (0.25 + 0.75 * Math.abs(g)) * S, (yy - Math.cos(a) * d) * S); } M.poligono(l, g > 0 ? rgb(255, 250, 200) : rgb(255, 214, 90)); brillo(cx, yy, 26 * k, rgb(255, 230, 130), 0.8);
}

// Casco dorado: forma tallada con distancias, un dibujo por cada giro (24). Tonos: 1-8 oro, 9-13 visera, 14-17 franja
const CASCOS = new Map(), T_CASCO = Uint32Array.from([0, ...T_ORO, ...[[16, 12, 40], [34, 30, 84], [70, 80, 150], [140, 190, 236], [240, 252, 255]].map((q) => rgb(...q)), ...[[96, 10, 60], [180, 24, 100], [240, 60, 150], [255, 170, 214]].map((q) => rgb(...q))]);
const N_CASCO = 24, dElip = (x, y, z, cx, cy, cz, a, b, c) => { const p = (x - cx) / a, q = (y - cy) / b, r = (z - cz) / c, k = Math.sqrt(p * p + q * q + r * r); return (k - 1) * Math.min(a, b, c); };
const dCasco = (x, y, z) => { const a = dElip(x, y, z, 0, 0, -0.06, 0.88, 0.92, 1), b = dElip(x, y, z, 0, 0.44, 0.3, 0.66, 0.4, 0.78), h = Math.max(0, Math.min(1, 0.5 + (0.5 * (b - a)) / 0.22)); return Math.max(b * (1 - h) + a * h - 0.22 * h * (1 - h), y - 0.74); };
function hacerCasco(tam, i) {
  const n = Math.round(tam), s = M.sprite(n, n), an = (i / N_CASCO) * Math.PI * 2, co = Math.cos(an), si = Math.sin(an), e = 2.5 / n, inc = 0.16, ci = Math.cos(inc), sn = Math.sin(inc), d = (x, y, z) => { const Y = y * ci - z * sn, Z = y * sn + z * ci; return dCasco(x * co - Z * si, Y, x * si + Z * co); };
  for (let j = 0; j < n; j += 1) for (let q = 0; q < n; q += 1) {
    const x = (q - n / 2 + 0.5) * e, y = (j - n / 2 + 0.5) * e; let z = 1.5, k = 0; for (let m = 0; m < 26 && z > -1.5; m += 1) { k = d(x, y, z); if (k < 0.006) break; z -= k * 0.9; } if (k > 0.02) continue;
    const h = 0.012, nx = d(x + h, y, z) - d(x - h, y, z), ny = d(x, y + h, z) - d(x, y - h, z), nz = d(x, y, z + h) - d(x, y, z - h), l = Math.hypot(nx, ny, nz) || 1, u = nx / l, v = ny / l, w = nz / l, Y = y * ci - z * sn, Z0 = y * sn + z * ci, X = x * co - Z0 * si, Z = x * si + Z0 * co, t = (TRAMA[((j & 3) << 2) | (q & 3)] - 7.5) / 15, ref = 0.5 + 0.5 * Math.sin((v * 1.5 + u * 0.5) * 4.2 + 1.2), a = Math.abs(Math.atan2(X, Z));
    const vis = Y > -0.32 + a * 0.08 && Y < 0.2 - a * 0.05 && a < 1.32 && Z > -0.1, marco = Y > -0.4 + a * 0.08 && Y < 0.28 - a * 0.05 && a < 1.42 && Z > -0.2, base = 3.1 - u * 1.9 - v * 2.6 + w * 0.6 + ref * 1.5;
    s.d[j * n + q] = vis ? 9 + limite(Math.floor(1.2 - v * 1.6 - u * 1.4 + (Math.abs(x * 0.7 + y + 0.32) < 0.07 || Math.abs(x * 0.7 + y + 0.16) < 0.025 ? 2.2 : 0) + t), 0, 4) : marco ? 1 + limite(Math.floor(base * 0.5 + t), 0, 7) : Math.abs(X) < 0.15 && Y < 0 ? 14 + limite(Math.floor(base * 0.5 + t), 0, 3) : Y > 0.68 ? 1 + limite(Math.floor(1 + t), 0, 7) : a < 0.5 && Y > 0.38 && Y < 0.5 && Math.floor(X * 14 + 20) % 2 ? 1 : 1 + limite(Math.floor(base + t), 0, 7);
  }
  return s;
}
export function casco(cx, cy, k, giro) { // (cx, cy): centro; k: 1 = 100 de alto
  const { S } = M, tam = Math.round(100 * k * S), i = ((Math.round((giro / (Math.PI * 2)) * N_CASCO) % N_CASCO) + N_CASCO) % N_CASCO, c = `${tam}|${i}`; let s = CASCOS.get(c); if (!s) { s = hacerCasco(tam, i); if (CASCOS.size > 80) CASCOS.clear(); CASCOS.set(c, s); } M.pinta(s, cx * S - tam / 2, cy * S - tam / 2, tam, tam, T_CASCO);
}

// ---------- cajas de premio: madera, bronce, plata, oro, leyenda y mítica. abre: 0 cerrada, 1 abierta
const CAJA = [[[70, 34, 30], [124, 70, 46], [176, 112, 66], [222, 168, 104], C.nar], [[72, 32, 28], [136, 72, 44], [200, 120, 74], [246, 184, 130], C.nar], [[56, 56, 92], [116, 122, 164], [180, 188, 222], [240, 246, 255], C.cian], [[96, 48, 20], [190, 120, 30], [248, 190, 60], [255, 238, 150], C.oro], [[40, 14, 84], [104, 40, 176], [186, 80, 240], [244, 180, 255], C.mag],
  [[4, 44, 62], [10, 112, 126], [44, 206, 192], [255, 226, 130], rgb(120, 255, 226)]];
export const colorCaja = (n) => CAJA[n][4];
export function caja(cx, cy, k, n, t, abre = 0, tiembla = 0) { // (cx, cy): centro de la base; k: 1 = 90 de ancho
  const [a, b, d, e] = CAJA[n].slice(0, 4).map((q) => rgb(...q)), luzC = CAJA[n][4], x = cx + (tiembla ? Math.sin(t * 1.9) * tiembla * 2.4 : 0), w = 45 * k, h = 34 * k, p = 13 * k, y1 = cy, y0 = cy - h, sube = abre * 34 * k, gira = abre * 0.7;
  R(cx - w * 1.1, cy - 2, w * 2.2, 5 * k, rgb(8, 4, 20)); brillo(cx, y0, 74 * k, luzC, 0.25 + 0.14 * Math.sin(t * 0.09) + abre * 0.6);
  P([x - w, y0, x - w * 0.8, y0 - p, x + w * 0.8, y0 - p, x + w, y0], a); if (abre > 0) for (let q = 0; q < 7; q += 1) { const g = (q - 3) * 0.2, l = (90 + 26 * Math.sin(t * 0.1 + q * 2)) * k * abre; P([x + g * w - 3 * k, y0 - p * 0.5, x + g * w + 3 * k, y0 - p * 0.5, x + g * w * 3 + 11 * k, y0 - l, x + g * w * 3 - 11 * k, y0 - l], luzC, Math.round(6 * abre)); }
  P([x - w, y0, x + w, y0, x + w * 0.93, y1, x - w * 0.93, y1], b); P([x - w, y0, x - w * 0.4, y0, x - w * 0.5, y1, x - w * 0.93, y1], d); for (const s of [-1, 1]) P([x + s * w * 0.62 - 5 * k, y0, x + s * w * 0.62 + 5 * k, y0, x + s * w * 0.59 + 5 * k, y1, x + s * w * 0.59 - 5 * k, y1], e); R(x - w, y0, w * 2, 3 * k, e); R(x - w * 0.93, y1 - 3 * k, w * 1.86, 3 * k, a);
  if (n === 0) for (let q = 1; q < 3; q += 1) R(x - w * 0.95, y0 + (h * q) / 3, w * 1.9, 1.2 * k, a);
  const ty = y0 - sube, tx = x + gira * 10 * k, arco = 17 * k; for (let q = 0; q < arco * M.S; q += 1) { const v = q / (arco * M.S), an = w * (0.72 + 0.3 * Math.sqrt(1 - (1 - v) ** 2)); R(tx - an, ty - arco + q / M.S - abre * 6 * k * Math.sin(v * 3), an * 2, 1.2 / M.S + 0.3, v < 0.2 ? e : v < 0.62 ? d : b); } for (const s of [-1, 1]) P([tx + s * w * 0.62 - 5 * k, ty, tx + s * w * 0.62 + 5 * k, ty, tx + s * w * 0.52 + 4 * k, ty - arco, tx + s * w * 0.52 - 4 * k, ty - arco], e); R(tx - w * 1.03, ty - 3 * k, w * 2.06, 3.4 * k, a);
  if (abre < 0.5) { P([x - 8 * k, y0 - 5 * k, x + 8 * k, y0 - 5 * k, x + 8 * k, y0 + 7 * k, x, y0 + 12 * k, x - 8 * k, y0 + 7 * k], e); O(x, y0 + 2 * k, 2.6 * k, a); R(x - 1 * k, y0 + 2 * k, 2 * k, 5 * k, a); }
  if (n === 5) { // la mítica: herrajes de oro, una gema en la tapa que cambia de color y rayos que giran detrás de ella
    const gx = tx + gira * 4 * k, gy = ty - arco - 7 * k - abre * 6 * k, col = [C.cian, C.mag, C.oro, C.verde], u = (t * 0.012) % 4, i = Math.floor(u), luz = mez32(col[i], col[(i + 1) % 4], Math.round((u - i) * 32));
    for (let q = 0; q < 8; q += 1) { const g = (q * Math.PI) / 4 + t * 0.012, l = (q % 2 ? 17 : 24) * k; P([gx + Math.cos(g + 1.5) * 2 * k, gy + Math.sin(g + 1.5) * 2 * k, gx + Math.cos(g) * l, gy + Math.sin(g) * l, gx - Math.cos(g + 1.5) * 2 * k, gy - Math.sin(g + 1.5) * 2 * k], luz, 9); }
    brillo(gx, gy, 24 * k, luz, 0.6); P([gx - 9 * k, ty - arco + 1.5 * k, gx - 6 * k, gy + 3 * k, gx + 6 * k, gy + 3 * k, gx + 9 * k, ty - arco + 1.5 * k], e); P([gx - 9 * k, gy - 2 * k, gx - 5 * k, gy - 7 * k, gx + 5 * k, gy - 7 * k, gx + 9 * k, gy - 2 * k, gx, gy + 8 * k], luz); P([gx - 4 * k, gy - 2 * k, gx - 2 * k, gy - 6 * k, gx + 3 * k, gy - 6 * k, gx + 4 * k, gy - 2 * k, gx, gy + 5 * k], mez32(luz, C.blanco, 20));
  }
  if (n >= 4) for (let q = 0; q < (n === 5 ? 5 : 3); q += 1) { const g = (t * 0.02 + q / 3) % 1; destello(x - w + ((q * 53 + Math.floor(t * 0.02 + q / 3) * 37) % 90) * k, y0 - 8 * k + ((q * 31) % 30) * k, 7 * k * Math.sin(g * Math.PI)); }
}
// Moneda del juego: un neón (hexágono con luz)
export function neon(x, y, r, t = 0) { const l = [], m = []; for (let q = 0; q < 6; q += 1) { const a = (q * Math.PI) / 3; l.push(x + Math.sin(a) * r, y - Math.cos(a) * r); m.push(x + Math.sin(a) * r * 0.72, y - Math.cos(a) * r * 0.72); } brillo(x, y, r * 2.1, C.verde, 0.32 + 0.1 * Math.sin(t * 0.1)); P(l, rgb(150, 255, 130)); P(m, rgb(16, 74, 62)); const w = r * 0.32; L(x - w, y + w, x - w, y - w, rgb(210, 255, 190), r * 0.2); L(x - w, y - w, x + w, y + w, rgb(210, 255, 190), r * 0.2); L(x + w, y + w, x + w, y - w, rgb(210, 255, 190), r * 0.2); }
