// Salto · pincel: forma sprites y texturas pixel por pixel, con luz, tramado y contorno. Solo navegador.
// Todo el arte del juego sale de aquí y de código propio: no hay imágenes que descargar.
export const TRAMA = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const trama = (x, y) => TRAMA[((y & 3) << 2) | (x & 3)];
const memo = new Map();
// '#rrggbb' → entero listo para ImageData (ABGR).
export function tinte(h) { let c = memo.get(h); if (c === undefined) { const n = parseInt(h.slice(1), 16); c = (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; memo.set(h, c); } return c; }
export const rampa = (t) => t.split(' ').map((h) => tinte(`#${h}`)); // de oscuro a claro
export const limite = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const suave = (t) => t * t * (3 - 2 * t);
export function mezcla(a, b, t) { const q = 1 - t; return (0xff000000 | (((a >> 16) & 255) * q + ((b >> 16) & 255) * t) << 16 | (((a >> 8) & 255) * q + ((b >> 8) & 255) * t) << 8 | ((a & 255) * q + (b & 255) * t)) >>> 0; }
export const luz = (c, f) => (0xff000000 | Math.min(255, ((c >> 16) & 255) * f) << 16 | Math.min(255, ((c >> 8) & 255) * f) << 8 | Math.min(255, (c & 255) * f)) >>> 0;
// Azar fijo (siempre igual): el dibujo no depende de la hora ni de Math.random.
export function azarFijo(s) { let a = (s | 0) || 1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const azarEn = (x, y = 0, s = 0) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 982451653); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// Ruido suave que se repite cada px (para láminas sin costura).
export function ruido(x, y, px, py, s = 0) {
  const i = Math.floor(x), j = Math.floor(y), u = suave(x - i), v = suave(y - j), m = (a, n) => ((a % n) + n) % n;
  const a = azarEn(m(i, px), m(j, py), s), b = azarEn(m(i + 1, px), m(j, py), s), c = azarEn(m(i, px), m(j + 1, py), s), d = azarEn(m(i + 1, px), m(j + 1, py), s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export const ola = (x, w, partes) => { let t = 0; for (const [n, a, f] of partes) t += a * Math.sin((x / w) * Math.PI * 2 * n + f); return t; }; // perfil que cierra sin costura

export class Lamina {
  constructor(w, h) { this.w = w; this.h = h; this.px = new Uint32Array(w * h); }
  p(x, y, c) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.px[y * this.w + x] = c; return this; }
  pw(x, y, c) { x = (((x | 0) % this.w) + this.w) % this.w; y |= 0; if (y >= 0 && y < this.h) this.px[y * this.w + x] = c; } // da la vuelta en x
  lee(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.px[y * this.w + x]; }
  r(x, y, w, h, c) { x = Math.round(x); y = Math.round(y); for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) this.p(x + i, y + j, c); return this; }
  rw(x, y, w, h, c) { x = Math.round(x); y = Math.round(y); for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) this.pw(x + i, y + j, c); return this; }
  l(x0, y0, x1, y1, c, g = 1) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let k = 0; k <= n; k += 1) this.r(x0 + ((x1 - x0) * k) / n - (g - 1) / 2, y0 + ((y1 - y0) * k) / n - (g - 1) / 2, g, g, c); return this; }
  // Color de una rampa según la luz (0 a 1), con tramado leve entre tonos.
  tono(R, v, x, y, d = 0.7) { const q = limite(v, 0, 0.999) * R.length, n = Math.floor(q); return R[Math.min(R.length - 1, n + (q - n > 1 - d * (1 - trama(x, y)) * 0.5 ? 1 : 0))]; }
  // Pinta una pieza dada por dentro(x, y) → luz (0 a 1) o -1 si queda fuera. borde: color de la línea que la separa de lo que tapa.
  pieza(x0, y0, x1, y1, dentro, R, { borde = 0, d = 0.7 } = {}) {
    x0 = Math.max(0, Math.floor(x0) - 1); y0 = Math.max(0, Math.floor(y0) - 1); x1 = Math.min(this.w - 1, Math.ceil(x1) + 1); y1 = Math.min(this.h - 1, Math.ceil(y1) + 1);
    if (borde) for (let y = y0; y <= y1; y += 1) for (let x = x0; x <= x1; x += 1) if (this.px[y * this.w + x] && dentro(x, y) < 0 && (dentro(x - 1, y) >= 0 || dentro(x + 1, y) >= 0 || dentro(x, y - 1) >= 0 || dentro(x, y + 1) >= 0)) this.px[y * this.w + x] = borde;
    for (let y = y0; y <= y1; y += 1) for (let x = x0; x <= x1; x += 1) { const v = dentro(x, y); if (v >= 0) this.px[y * this.w + x] = this.tono(R, v, x, y, d); }
    return this;
  }
  // Bola con volumen (luz de arriba a la izquierda).
  bola(cx, cy, rx, ry, R, o = {}) {
    const { lx = -0.5, ly = -0.75, base = 0.5, fuerza = 0.52, giro = 0 } = o, ca = Math.cos(giro), sa = Math.sin(giro);
    const f = (x, y) => { const a = x + 0.5 - cx, b = y + 0.5 - cy, u = (a * ca + b * sa) / rx, v = (b * ca - a * sa) / ry, q = u * u + v * v; if (q > 1) return -1; const nx = a / Math.max(rx, ry), ny = b / Math.max(rx, ry); return limite(base + fuerza * (nx * lx + ny * ly) * (0.7 + 0.5 * Math.sqrt(q)) + (1 - q) * 0.1); };
    const m = Math.max(rx, ry); return this.pieza(cx - m, cy - m, cx + m, cy + m, f, R, o);
  }
  // Hueso: cápsula de grosor variable (brazos, piernas, tallos).
  hueso(x0, y0, x1, y1, r0, r1, R, o = {}) {
    const { base = 0.52, fuerza = 0.42 } = o, dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy || 1;
    const f = (x, y) => { const px = x + 0.5 - x0, py = y + 0.5 - y0, t = limite((px * dx + py * dy) / L), a = px - dx * t, b = py - dy * t, r = r0 + (r1 - r0) * t, q = (a * a + b * b) / (r * r); if (q > 1) return -1; return limite(base + fuerza * ((-0.5 * a - 0.75 * b) / r)); };
    const m = Math.max(r0, r1); return this.pieza(Math.min(x0, x1) - m, Math.min(y0, y1) - m, Math.max(x0, x1) + m, Math.max(y0, y1) + m, f, R, o);
  }
  // Polígono con luz fija o por función(x, y).
  poli(pts, R, v = 0.5, o = {}) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    const f = (x, y) => { const px = x + 0.5, py = y + 0.5; let d = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i, i += 1) { const [ax, ay] = pts[i], [bx, by] = pts[j]; if (ay > py !== by > py && px < ((bx - ax) * (py - ay)) / (by - ay) + ax) d = !d; } return d ? (typeof v === 'function' ? limite(v(x, y)) : v) : -1; };
    return this.pieza(x0, y0, x1, y1, f, R, o);
  }
  // Contorno oscuro alrededor de todo lo pintado.
  contorno(c = tinte('#120a26')) {
    const s = this.px.slice(), w = this.w, h = this.h, hay = (x, y) => x >= 0 && y >= 0 && x < w && y < h && s[y * w + x];
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) if (!s[y * w + x] && (hay(x - 1, y) || hay(x + 1, y) || hay(x, y - 1) || hay(x, y + 1))) this.px[y * w + x] = c;
    return this;
  }
  // Filo de luz en el borde que mira a (dx, dy).
  filo(c, dx = 1, dy = -1, fuerza = 1) { const s = this.px.slice(), w = this.w; for (let y = 0; y < this.h; y += 1) for (let x = 0; x < w; x += 1) { const i = y * w + x; if (s[i] && !(x + dx >= 0 && x + dx < w && y + dy >= 0 && y + dy < this.h && s[(y + dy) * w + x + dx])) this.px[i] = mezcla(s[i], c, fuerza); } return this; }
  pega(o, x, y) { x |= 0; y |= 0; for (let j = 0; j < o.h; j += 1) for (let i = 0; i < o.w; i += 1) { const c = o.px[j * o.w + i]; if (c) this.p(x + i, y + j, c); } return this; }
  pegaW(o, x, y) { x |= 0; y |= 0; for (let j = 0; j < o.h; j += 1) for (let i = 0; i < o.w; i += 1) { const c = o.px[j * o.w + i]; if (c) this.pw(x + i, y + j, c); } return this; }
  letras(filas, x, y, colores) { filas.forEach((q, j) => { for (let i = 0; i < q.length; i += 1) if (q[i] !== '.' && q[i] !== ' ') this.p(x + i, y + j, colores[q[i]]); }); return this; }
  lienzo() { const l = document.createElement('canvas'); l.width = this.w; l.height = this.h; const g = l.getContext('2d'), d = g.createImageData(this.w, this.h); new Uint32Array(d.data.buffer).set(this.px); g.putImageData(d, 0, 0); return l; }
}
// Resplandor redondo, para sumar luz encima (globalCompositeOperation 'lighter').
export function halo(r, color, n = 5) {
  const c = tinte(color), l = document.createElement('canvas'); l.width = l.height = r * 2; const g = l.getContext('2d'), d = g.createImageData(r * 2, r * 2), px = new Uint32Array(d.data.buffer);
  for (let y = 0; y < r * 2; y += 1) for (let x = 0; x < r * 2; x += 1) { const q = 1 - Math.hypot(x + 0.5 - r, y + 0.5 - r) / r; if (q <= 0) continue; const v = q * q * n, k = Math.floor(v), a = Math.min(1, (k + (v - k > trama(x, y) ? 1 : 0)) / n); px[y * r * 2 + x] = ((c & 0xffffff) | (Math.round(a * 200) << 24)) >>> 0; }
  g.putImageData(d, 0, 0); return l;
}
