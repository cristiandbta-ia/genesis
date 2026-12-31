// Persever Z · letras propias. Cada letra son trazos sobre una cuadrícula de 8×12 (esquinas en chaflán, estilo tablero de carreras).
// Una pluma cuadrada los recorre, así salen nítidas en cualquier tamaño y grosor; inclinadas, con borde, sombra y degradado por filas.
import { S, W, H, px, sprite, pinta, rect, OX, OY } from './marco.js';

const T = { A: '0c 02 20 60 82 8c/07 87', B: '00 0c 6c 8a 88 66 06/66 84 82 60 00', C: '82 60 20 02 0a 2c 6c 8a', D: '00 0c 5c 89 83 50 00', E: '80 00 0c 8c/06 66', F: '80 00 0c/06 66',
  G: '82 60 20 02 0a 2c 6c 8a 87 57', H: '00 0c/80 8c/06 86', I: '00 0c', J: '80 8a 6c 2c 0a 09', K: '00 0c/80 26 8c/06 26', L: '00 0c 8c', M: '0c 00 56 a0 ac', N: '0c 00 8c 80',
  O: '20 60 82 8a 6c 2c 0a 02 20', P: '0c 00 60 82 85 67 07', Q: '20 60 82 8a 6c 2c 0a 02 20/59 8c', R: '0c 00 60 82 84 66 06/46 8c', S: '82 60 20 02 04 26 66 88 8a 6c 2c 0a',
  T: '00 80/40 4c', U: '00 0a 2c 6c 8a 80', V: '00 06 4c 86 80', W: '00 0a 2c 56 8c aa a0', X: '00 02 8a 8c/80 82 0a 0c', Y: '00 03 46 83 80/46 4c', Z: '00 80 82 0a 0c 8c',
  0: '20 60 82 8a 6c 2c 0a 02 20', 1: '03 30 3c', 2: '02 20 60 82 84 0b 0c 8c', 3: '02 20 60 82 84 66 88 8a 6c 2c 0a/36 66', 4: '60 07 08 88/64 6c', 5: '80 00 05 65 87 8a 6c 2c 0a',
  6: '82 60 20 02 0a 2c 6c 8a 88 66 06', 7: '00 80 83 3c', 8: '20 60 82 84 66 26 04 02 20/26 08 0a 2c 6c 8a 88 66', 9: '0a 2c 6c 8a 82 60 20 02 04 26 86',
  '.': '0c 0c', ',': '0b 0e', ':': '03 03/0a 0a', '!': '00 07/0c 0c', '¡': '00 00/05 0c', '?': '02 20 60 82 84 47 48/4c 4c', '¿': '40 40/44 45 08 0a 2c 6c 8a', '-': '06 56', '+': '06 66/33 39',
  '/': '0c 70', '(': '20 02 0a 2c', ')': '00 22 2a 0c', '·': '06 06', '°': '00 40 44 04 00', 'º': '00 40 44 04 00/07 47', '×': '03 69/63 09', "'": '00 02', '=': '04 64/08 68', '%': '0c 80/00 20 22 02 00/6a 8a 8c 6c 6a', '#': '20 1c/60 5c/03 83/09 79' };
const ACENTO = { Á: 'A', É: 'E', Í: 'I', Ó: 'O', Ú: 'U', Ñ: 'N' };
const b36 = (c) => parseInt(c, 36);
const TRAZOS = {}; for (const k in T) TRAZOS[k] = T[k].split('/').map((l) => l.split(' ').map((p) => [b36(p[0]), b36(p[1])]));
// figuras llenas: flechas, estrella, triángulos
const FIGURA = {
  '▶': (x, y) => Math.abs(y - 6) < 6.2 - x * 0.78, '◀': (x, y) => Math.abs(y - 6) < 6.2 - (8 - x) * 0.78, '▲': (x, y) => y > 2 && Math.abs(x - 4) < (y - 1.5) * 0.5, '▼': (x, y) => y < 10.5 && Math.abs(x - 4) < (11 - y) * 0.5,
  '★': (x, y) => { const dx = x - 6, dy = y - 6.4, a = Math.atan2(dx, -dy), r = Math.hypot(dx, dy), k = Math.abs((((a / (Math.PI * 2)) * 5 + 10.5) % 1) - 0.5) * 2; return r < 2.6 + 3.8 * k * k; },
};
const ANCHOS = { '▶': 8, '◀': 8, '▲': 8, '▼': 8, '★': 12, ' ': 4 };

const CACHE = new Map();
// Letra como sprite: 1-16 = relleno según la fila (para degradados), 17 = borde, 18 = sombra
function glifo(ch, alto, pluma, inclina, borde, fondo) {
  const clave = `${ch}|${alto}|${pluma}|${inclina}|${borde}|${fondo}`; let s = CACHE.get(clave); if (s) return s;
  if (ch === '°' || ch === 'º') pluma = Math.max(1, Math.round(pluma * 0.62));
  const base = ACENTO[ch] || ch, tr = TRAZOS[base], fig = FIGURA[base], u = (alto - pluma) / 12, maxX = tr ? Math.max(...tr.flat().map((p) => p[0])) : ANCHOS[base] || 4;
  const an = tr ? Math.round(maxX * u) + pluma : Math.round((maxX * alto) / 12), sube = ACENTO[ch] ? Math.round(alto * 0.3) + 1 : 0, corre = Math.ceil(inclina * (alto + sube)), m = borde;
  const w = an + corre + m * 2 + fondo, h = alto + sube + m * 2 + fondo + (ch === ',' ? Math.ceil(u * 3) : 0); s = sprite(w, h); s.avance = an; s.sube = sube + m; s.m = m;
  const lleno = new Uint8Array(w * h), pon = (x, y) => { const yy = y + sube + m, xx = x + m + Math.round(inclina * (alto - y)); if (xx >= 0 && xx < w && yy >= 0 && yy < h) lleno[yy * w + xx] = 1; };
  const sello = (x, y, p = pluma) => { for (let j = 0; j < p; j += 1) for (let i = 0; i < p; i += 1) pon(x + i, y + j); };
  if (tr) for (const l of tr) for (let k = 0; k < l.length; k += 1) {
    const [ax, ay] = l[Math.max(0, k - 1)], [bx, by] = l[k], x0 = Math.round(ax * u), y0 = Math.round(ay * u), x1 = Math.round(bx * u), y1 = Math.round(by * u), n = Math.max(1, Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let q = 0; q <= n; q += 1) sello(Math.round(x0 + ((x1 - x0) * q) / n), Math.round(y0 + ((y1 - y0) * q) / n));
  }
  if (fig) for (let y = 0; y < alto; y += 1) for (let x = 0; x < an; x += 1) if (fig(((x + 0.5) * 12) / alto, ((y + 0.5) * 12) / alto)) pon(x, y);
  if (ch === 'Ñ') { const p = Math.max(1, Math.round(pluma * 0.8)); for (let x = Math.round(an * 0.12); x < an * 0.88 - p; x += 1) sello(x, -sube + Math.round((x > an * 0.5 ? 0.6 : 0) * p), p); }
  else if (sube) { const p = Math.max(1, Math.round(pluma * 0.85)), n = Math.round(alto * 0.16), cx = Math.round(an / 2 - p / 2); for (let q = 0; q <= n; q += 1) sello(cx - Math.round(n / 2) + n - q + 0, -sube + Math.round((q * (sube - p - 1)) / Math.max(1, n)), p); }
  const D = s.d;
  if (fondo) for (let f = 1; f <= fondo; f += 1) for (let y = 0; y < h - f; y += 1) for (let x = 0; x < w - f; x += 1) if (lleno[y * w + x]) D[(y + f) * w + x + f] = 18;
  if (m) { for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { if (lleno[y * w + x] || (fondo && D[y * w + x] === 18)) for (let j = -m; j <= m; j += 1) for (let i = -m; i <= m; i += 1) { const yy = y + j, xx = x + i; if (yy >= 0 && yy < h && xx >= 0 && xx < w && Math.abs(i) + Math.abs(j) <= m + (m >> 1) && !D[yy * w + xx]) D[yy * w + xx] = 17; } } }
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) if (lleno[y * w + x]) D[y * w + x] = 1 + Math.max(0, Math.min(15, Math.floor(((y - sube - m) * 16) / alto)));
  if (CACHE.size > 3000) CACHE.clear(); CACHE.set(clave, s); return s;
}

const pal = new Uint32Array(20);
// Ancho de un texto en unidades de 360
export function ancho(t, o = {}) {
  const alto = Math.max(5, Math.round((o.t || 9) * S)), pluma = Math.max(1, Math.round(alto * (o.g || 0.19))), e = Math.max(1, Math.round((o.e === undefined ? alto * 0.17 : o.e * S)));
  let x = 0; for (const ch of t) { const g = ch === ' ' ? null : glifo(ch, alto, pluma, 0, 0, 0); x += (g ? (o.tab && ch >= '0' && ch <= '9' ? glifo('0', alto, pluma, 0, 0, 0).avance : g.avance) : Math.round(alto * 0.42)) + e; }
  return (x - e) / S;
}
// Escribe en (x, y) = esquina de arriba de las mayúsculas (unidades de 360). Opciones: t alto · g grosor · c color o lista de colores (degradado de arriba abajo)
// b borde (color) · bg grosor del borde · so sombra (color) · sf profundidad · i inclinación · al 'i' | 'c' | 'd' · e espacio · tab números de ancho fijo · yMax
export function texto(t, x, y, o = {}) {
  t = String(t); const alto = Math.max(5, Math.round((o.t || 9) * S)), pluma = Math.max(1, Math.round(alto * (o.g || 0.19))), e = Math.max(1, Math.round((o.e === undefined ? alto * 0.17 : o.e * S)));
  const inc = o.i || 0, borde = o.b !== undefined ? Math.max(1, Math.round((o.bg || 1) * S)) : 0, fondo = o.so !== undefined ? Math.max(1, Math.round((o.sf || 1) * S)) : 0;
  const w = ancho(t, o); let X = Math.round((o.al === 'c' ? x - w / 2 : o.al === 'd' ? x - w : x) * S) + OX; const Y = Math.round(y * S) + OY;
  if (Array.isArray(o.c)) for (let k = 0; k < 16; k += 1) pal[k + 1] = o.c[Math.min(o.c.length - 1, Math.floor((k * o.c.length) / 16))]; else pal.fill(o.c === undefined ? 0xffffffff : o.c, 1, 17);
  pal[17] = o.b || 0; pal[18] = o.so || 0;
  for (const ch of t) {
    if (ch === ' ') { X += Math.round(alto * 0.42) + e; continue; }
    const g = glifo(ch, alto, pluma, inc, borde, fondo); let av = g.avance, dx = 0;
    if (o.tab && ch >= '0' && ch <= '9') { const cero = glifo('0', alto, pluma, 0, 0, 0).avance; dx = Math.round((cero - av) / 2); av = cero; }
    pinta(g, X + dx - g.m, Y - g.sube, g.w, g.h, pal, o.yMax === undefined ? H : o.yMax * S); X += av + e;
  }
  return w;
}
// Trazos de una palabra (para el letrero de neón de la portada): lista de líneas en unidades de la cuadrícula, con su desplazamiento
export function trazosDe(t, espacio = 3) {
  const l = []; let x = 0;
  for (const ch of t) {
    if (FIGURA[ch]) { const F = { '▶': [[0, 1], [8, 6], [0, 11], [0, 1], [2, 4], [2, 8]], '▲': [[0, 10], [4, 2], [8, 10], [0, 10], [3, 8], [5, 8]] }[ch]; if (F) l.push(F.map(([a, b]) => [a + x, b])); x += 8 + espacio; continue; }
    const tr = TRAZOS[ACENTO[ch] || ch]; if (!tr) { x += 5; continue; } const mx = Math.max(...tr.flat().map((p) => p[0])); for (const q of tr) l.push(q.map(([a, b]) => [a + x, b]));
    if (ch === 'Ñ') l.push([[x + 1, -3.4], [x + 7, -3.4]]); else if (ACENTO[ch]) l.push([[x + mx / 2 + 1.6, -4.6], [x + mx / 2 - 0.4, -2.8]]); x += mx + espacio;
  }
  l.ancho = x - espacio; return l;
}
