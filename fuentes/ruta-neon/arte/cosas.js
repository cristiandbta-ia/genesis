// Persever Z · cosas del escenario, dibujadas por código como pixel art (números de la paleta maestra). Cada una se dibuja una vez en grande
// y se reduce a varios tamaños votando colores, para que de lejos se vea nítida y no parpadee.
import { sprite, reducir, azarFijo, TRAMA } from './marco.js';
import { K, PESOS } from './colores.js';
import { letrasEn, VOLTEO } from './rotulos.js';
import { MAS } from './cosas2.js';

// ---------- pincel sobre números de color
export function pincel(w, h) {
  w = Math.round(w); h = Math.round(h); const s = sprite(w, h), d = s.d;
  const L = { s, w, h, d,
    p(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < w && y >= 0 && y < h) d[y * w + x] = c; },
    lee(x, y) { return x >= 0 && x < w && y >= 0 && y < h ? d[(y | 0) * w + (x | 0)] : 0; },
    r(x, y, an, al, c) { const x0 = Math.max(0, Math.round(x)), y0 = Math.max(0, Math.round(y)), x1 = Math.min(w, Math.round(x + an)), y1 = Math.min(h, Math.round(y + al)); for (let j = y0; j < y1; j += 1) d.fill(c, j * w + x0, Math.max(j * w + x0, j * w + x1)); },
    l(x0, y0, x1, y1, c, g = 1) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let k = 0; k <= n; k += 1) { const x = x0 + ((x1 - x0) * k) / n, y = y0 + ((y1 - y0) * k) / n; if (g <= 1) L.p(x, y, c); else L.r(x - g / 2, y - g / 2, g, g, c); } },
    t(l, c) { let y0 = 1e9, y1 = -1e9; const n = l.length / 2; for (let i = 0; i < n; i += 1) { y0 = Math.min(y0, l[i * 2 + 1]); y1 = Math.max(y1, l[i * 2 + 1]); } for (let y = Math.max(0, Math.ceil(y0 - 0.5)); y <= Math.min(h - 1, Math.floor(y1 - 0.5)); y += 1) { const yc = y + 0.5, q = []; for (let i = 0, j = n - 1; i < n; j = i, i += 1) { const a = l[i * 2 + 1], b = l[j * 2 + 1]; if ((a <= yc) !== (b <= yc)) q.push(l[i * 2] + ((yc - a) / (b - a)) * (l[j * 2] - l[i * 2])); } q.sort((a, b) => a - b); for (let i = 0; i + 1 < q.length; i += 2) { const a = Math.max(0, Math.round(q[i])), b = Math.min(w, Math.round(q[i + 1])); if (b > a) d.fill(c, y * w + a, y * w + b); } } },
    e(cx, cy, rx, ry, c) { for (let y = Math.max(0, Math.ceil(cy - ry)); y <= Math.min(h - 1, cy + ry); y += 1) { const k = Math.sqrt(Math.max(0, 1 - ((y - cy) / ry) ** 2)) * rx, a = Math.max(0, Math.round(cx - k)), b = Math.min(w, Math.round(cx + k)); if (b > a) d.fill(c, y * w + a, y * w + b); } },
    // bola sombreada con una rampa de n tonos (luz arriba a la izquierda), tramada
    bola(cx, cy, rx, ry, c, n, luz = 0) { for (let y = Math.max(0, Math.floor(cy - ry)); y <= Math.min(h - 1, cy + ry); y += 1) for (let x = Math.max(0, Math.floor(cx - rx)); x <= Math.min(w - 1, cx + rx); x += 1) { const u = (x - cx) / rx, v = (y - cy) / ry, q = u * u + v * v; if (q > 1) continue; const z = Math.sqrt(1 - q), t = 0.3 + 0.5 * (-0.45 * u - 0.72 * v + 0.5 * z) + luz; d[y * w + x] = c + Math.max(0, Math.min(n - 1, Math.floor(t * n + (TRAMA[((y & 3) << 2) | (x & 3)] - 7.5) / 18))); } },
    // degradado vertical u horizontal entre dos tonos, tramado
    grad(x, y, an, al, c0, c1, h2 = false) { const x0 = Math.max(0, Math.round(x)), y0 = Math.max(0, Math.round(y)), x1 = Math.min(w, Math.round(x + an)), y1 = Math.min(h, Math.round(y + al)); for (let j = y0; j < y1; j += 1) for (let i = x0; i < x1; i += 1) { const t = h2 ? (i - x) / an : (j - y) / al; d[j * w + i] = c0 + Math.round((c1 - c0) * t + (TRAMA[((j & 3) << 2) | (i & 3)] - 7.5) / 17); } },
    // degradado de arriba abajo entre dos colores cualquiera, tramado
    dos(x, y, an, al, a, b) { const x0 = Math.max(0, Math.round(x)), y0 = Math.max(0, Math.round(y)), x1 = Math.min(w, Math.round(x + an)), y1 = Math.min(h, Math.round(y + al)); for (let j = y0; j < y1; j += 1) for (let i = x0; i < x1; i += 1) d[j * w + i] = ((j - y) / al) * 17 - 0.5 > TRAMA[((j & 3) << 2) | (i & 3)] ? b : a; },
    texto(t, x, y, alto, c, o = {}) { letrasEn(L, t, x, y, alto, c, o); },
    contorno(c) { const v = d.slice(); for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { const q = y * w + x; if (!v[q] && ((x > 0 && v[q - 1]) || (x < w - 1 && v[q + 1]) || (y > 0 && v[q - w]) || (y < h - 1 && v[q + w]))) d[q] = c; } },
  };
  return L;
}

// ---------- naturaleza
function palmera(v) {
  const r = azarFijo(v * 97 + 11), w = 330, h = 400, L = pincel(w, h), inc = (v % 2 ? 1 : -1) * (26 + r() * 22), bx = w / 2 - inc * 0.55, cx = bx + inc, cy = 118;
  for (let y = h - 1; y > cy; y -= 1) { // tronco curvo con anillos
    const t = (h - y) / (h - cy), x = bx + inc * t * t, g = 8.5 - 4.2 * t + (t < 0.05 ? (0.05 - t) * 90 : 0), an = Math.floor(y / 7 + Math.sin(y * 0.4) * 0.4) % 2;
    for (let q = -g; q <= g; q += 1) { const u = q / g; L.p(x + q, y, K.tronco + Math.max(0, Math.min(4, Math.round(2.4 - u * 1.9 - an * 0.8 + (r() - 0.5) * 0.5)))); }
  }
  // hojas: nervio curvo que cae y hojitas a los dos lados; las de atrás más oscuras
  const hoja = (ang, largo, cae, tono) => {
    const a = (ang * Math.PI) / 180, ex = Math.cos(a) * largo, ey = Math.sin(a) * largo * 0.62; let px = cx, py = cy;
    for (let i = 0; i <= 46; i += 1) {
      const t = i / 46, x = cx + ex * t, y = cy + ey * t + cae * largo * t * t - Math.sin(t * Math.PI) * largo * 0.1, dx = x - px, dy = y - py, m = Math.hypot(dx, dy) || 1; px = x; py = y; if (!i) continue;
      const ln = largo * 0.27 * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.1)) ** 0.7 * (0.9 + r() * 0.2), nx = -dy / m, ny = dx / m;
      for (const s of [-1, 1]) { const bajo = ny * s > 0, lx = nx * s * ln * 0.62 + (dx / m) * ln * 0.75, ly = ny * s * ln * 0.62 + (dy / m) * ln * 0.75 + ln * (bajo ? 0.5 : 0.22), c = K.palma + Math.max(0, Math.min(5, tono + (bajo ? -1 : 1) + (i % 5 === 0 ? -1 : 0) + (t > 0.7 && !bajo ? 1 : 0))); L.l(x, y, x + lx * 0.6, y + ly * 0.6, c, 2.6); L.l(x + lx * 0.6, y + ly * 0.6, x + lx, y + ly, c, 1.4); }
    }
    px = cx; py = cy; for (let i = 1; i <= 30; i += 1) { const t = i / 30, x = cx + ex * t, y = cy + ey * t + cae * largo * t * t - Math.sin(t * Math.PI) * largo * 0.1; L.l(px, py, x, y, K.palma + Math.min(5, tono + 2), t < 0.5 ? 2 : 1); px = x; py = y; }
  };
  for (const [a, l, c, t] of [[-168, 118, 0.62, 0], [-12, 120, 0.6, 0], [-128, 92, 0.3, 1], [-54, 94, 0.32, 1], [170, 128, 0.42, 1], [10, 126, 0.44, 1], [-148, 128, 0.42, 2], [-32, 130, 0.4, 2], [-100, 84, 0.1, 2], [-76, 88, 0.14, 3], [148, 96, 0.5, 2], [34, 98, 0.5, 2]]) hoja(a + (r() - 0.5) * 12, l * (0.92 + r() * 0.16), c, t);
  for (const [x, y] of [[-7, 8], [5, 10], [-1, 14]]) L.bola(cx + x, cy + y, 7, 7, K.tronco + 1, 3);
  L.s.ax = bx; return L.s;
}
function pino(v) {
  const r = azarFijo(v * 31 + 5), w = 190, h = 360, L = pincel(w, h), cx = w / 2; L.grad(cx - 7, h - 60, 14, 60, K.tronco + 3, K.tronco, true);
  const n = 9; for (let k = 0; k < n; k += 1) {
    const t = k / (n - 1), y0 = h - 44 - t * (h - 70), an = (w * 0.47) * (1 - t * 0.86) * (0.92 + r() * 0.14), al = 62 - t * 26;
    for (let x = -an; x <= an; x += 1) { const u = Math.abs(x) / an, techo = y0 - al * (1 - u ** 0.8), piso = y0 + 6 * Math.sin(x * 0.55 + k) + 9 * (1 - u) - u * 4 + r() * 5; for (let y = techo; y < piso; y += 1) { const q = (y - techo) / (piso - techo), c = 3.5 - q * 3 - (x / an) * 0.9 + (r() - 0.5) * 1.1; L.p(cx + x, y, K.pino + Math.max(0, Math.min(4, Math.round(c)))); } }
  }
  if (v % 3 === 2) for (let y = 0; y < h * 0.55; y += 1) for (let x = 0; x < w; x += 1) if (L.lee(x, y) >= K.pino + 3 && !(L.lee(x, y - 2) >= K.pino + 3) && r() < 0.8) L.p(x, y, K.nieve + 1 + (r() < 0.6 ? 1 : 0));
  L.contorno(K.pino); return L.s;
}
function saguaro(v) {
  const L = pincel(170, 300), cx = 85, brazo = (x, y0, y1, g) => { for (let y = y0; y < y1; y += 1) for (let q = -g; q <= g; q += 1) { if (y < y0 + g && Math.hypot(q, y - y0 - g) > g) continue; const u = q / g, c = 2.6 - u * 1.7 - (Math.abs(((q + 40) % 5) - 2) < 1 ? 0.9 : 0); L.p(x + q, y, K.cactus + Math.max(0, Math.min(4, Math.round(c)))); } };
  const codo = (x0, x1, y, g) => { for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x += 1) for (let q = -g; q <= g; q += 1) L.p(x, y + q, K.cactus + Math.max(0, Math.min(4, Math.round(2.8 - (q / g) * 2)))); };
  codo(cx, 32, 178, 12); brazo(32, v % 2 ? 84 : 104, 190, 12); codo(cx, 142, 142, 11); brazo(142, v % 2 ? 72 : 52, 153, 11); brazo(cx, 6, 300, 20); L.contorno(K.cactus); for (const [x, y] of [[cx - 6, 5], [cx + 5, 6], [32, v % 2 ? 83 : 103]]) L.bola(x, y, 5, 4, K.flor, 2); return L.s;
}
function agave() {
  const r = azarFijo(3), L = pincel(200, 130), cx = 100, cy = 124; const hojas = []; for (let k = 0; k < 17; k += 1) hojas.push(-172 + k * 10.2 + (r() - 0.5) * 5); hojas.sort((a, b) => Math.abs(Math.abs(a + 90) - 90) - Math.abs(Math.abs(b + 90) - 90)); hojas.reverse();
  hojas.sort((a, b) => Math.abs(b + 90) - Math.abs(a + 90)); hojas.reverse();
  for (const g of hojas) { const a = (g * Math.PI) / 180, l = 74 + r() * 26 + (Math.abs(g + 90) < 40 ? 14 : 0), ex = cx + Math.cos(a) * l, ey = cy + Math.sin(a) * l * 1.05, nx = -Math.sin(a) * 9, ny = Math.cos(a) * 9, mx = cx + Math.cos(a) * l * 0.45, my = cy + Math.sin(a) * l * 0.45; L.t([cx, cy, mx + nx, my + ny, ex, ey], K.agave + 1); L.t([cx, cy, mx - nx, my - ny, ex, ey], K.agave + 3); L.l(cx, cy, ex, ey, K.agave + 2, 2); L.l(ex, ey, cx + Math.cos(a) * (l + 5), cy + Math.sin(a) * (l + 5) * 1.05, K.tronco, 2); }
  L.contorno(K.agave); return L.s;
}
function arbusto(v) { const r = azarFijo(v * 7 + 3), L = pincel(170, 96), base = v % 2 ? K.palma + 1 : K.pino; for (let k = 0; k < 26; k += 1) { const x = 24 + r() * 122, y = 84 - r() * 46 * (1 - Math.abs(x - 85) / 100); L.bola(x, y, 15 + r() * 10, 13 + r() * 9, base, 5, (y < 56 ? 0.08 : -0.12)); } for (let k = 0; k < 30; k += 1) { const x = 20 + r() * 130, y = 36 + r() * 50; if (L.lee(x, y)) L.r(x, y, 3, 3, v % 2 ? K.flor + Math.floor(r() * 3) : base + 4); } L.r(0, 92, 170, 4, 0); L.contorno(base); return L.s; }
function roca(v) {
  const r = azarFijo(v * 13 + 9), L = pincel(180, 120), c = v % 2 ? K.rocaR : K.roca, n = v % 2 ? 6 : 5, p = []; for (let k = 0; k <= 10; k += 1) { const a = Math.PI - (k / 10) * Math.PI; p.push([90 + Math.cos(a) * (76 + r() * 12), 118 - Math.sin(a) * (74 + r() * 34)]); }
  L.t(p.flat(), c + 1); for (let k = 0; k < 10; k += 1) { const [x0, y0] = p[k], [x1, y1] = p[k + 1], t = 0.86 - k * 0.075; L.t([x0, y0, x1, y1, 90, 119], c + Math.max(0, Math.min(n - 1, Math.round(t * n - 0.5 + (r() - 0.5))))); }
  for (let k = 0; k < 160; k += 1) { const x = r() * 180, y = 20 + r() * 98, q = L.lee(x, y); if (q > c) L.r(x, y, 2 + r() * 4, 1.5, q - 1); } L.contorno(c); return L.s;
}

// ---------- calle
function farol(v) { // poste alto con brazo curvo hacia la derecha (se espeja del otro lado)
  const L = pincel(190, 400), x = 30, g = 6; L.r(x - 9, 384, 18, 16, K.metal + 1); L.r(x - 9, 384, 5, 16, K.metal + 3); L.grad(x - g / 2, 44, g, 344, K.metal + 4, K.metal + 1, true);
  let px = x, py = 48; for (let k = 1; k <= 24; k += 1) { const a = (k / 24) * Math.PI * 0.5, nx = x + Math.sin(a) * 30 + (k / 24) * 78, ny = 48 - (1 - Math.cos(a)) * 34 - Math.sin(a) * 6; L.l(px, py, nx, ny, K.metal + 2, 5); L.l(px, py - 1.5, nx, ny - 1.5, K.metal + 4, 1.5); px = nx; py = ny; }
  L.t([px - 6, py - 5, px + 46, py - 1, px + 50, py + 7, px - 2, py + 7], K.metal + 2); L.r(px + 2, py + 5, 44, 5, K.farol + 2); L.r(px + 2, py + 8, 44, 2, K.farol + 1); L.l(px - 4, py - 5, px + 44, py - 1, K.metal + 4, 2);
  if (v % 2) { L.r(x + 3, 150, 34, 60, K.magenta + 1); L.r(x + 3, 150, 34, 60, v % 4 === 1 ? K.magenta : K.cian); L.r(x + 6, 154, 28, 52, K.panel); L.t([x + 20, 160, x + 31, 180, x + 20, 200, x + 9, 180], v % 4 === 1 ? K.magenta + 1 : K.cian + 1); L.r(x + 2, 148, 38, 3, K.metal + 4); }
  L.contorno(K.tinta); L.s.ax = x; L.s.luzX = px + 24; L.s.luzY = py + 8; return L.s;
}
function letreroCurva(dir) { const L = pincel(150, 150); L.r(70, 84, 10, 66, K.metal + 2); L.r(70, 84, 3, 66, K.metal + 4); L.r(4, 4, 142, 84, K.tinta); L.r(8, 8, 134, 76, K.oro + 1); L.r(8, 8, 134, 5, K.oro + 2); L.r(8, 78, 134, 6, K.oro); for (const k of [-1, 1]) { const x = 75 + k * 30, s = dir; L.t([x - s * 16, 18, x + s * 4, 18, x + s * 22, 46, x + s * 4, 74, x - s * 16, 74, x + s * 2, 46], K.tinta); } return L.s; }
function letreroPits() { const L = pincel(210, 200); for (const x of [36, 164]) { L.r(x, 130, 10, 70, K.metal + 2); L.r(x, 130, 3, 70, K.metal + 4); } L.r(2, 2, 206, 134, K.blancoL + 1); L.r(8, 8, 194, 122, K.ambar + 1); L.r(8, 8, 194, 6, K.ambar + 2); L.r(8, 120, 194, 10, K.ambar); L.texto('PITS', 105, 20, 58, K.tinta, { al: 'c', g: 0.25 }); L.r(40, 95, 96, 15, K.tinta); L.t([128, 80, 172, 102, 128, 124], K.tinta); L.contorno(K.tinta); return L.s; }
function senalVerde(t1, t2) { const L = pincel(250, 124); L.r(0, 0, 250, 124, K.blancoL + 1); L.r(4, 4, 242, 116, K.letrero + 1); L.r(4, 4, 242, 5, K.letrero + 2); L.r(4, 110, 242, 10, K.letrero); L.texto(t1, 125, 16, 32, K.blancoL + 1, { al: 'c', g: 0.17 }); L.texto(t2, 125, 66, 26, K.oro + 2, { al: 'c', g: 0.16 }); return L.s; }

// ---------- anuncios (marcas inventadas)
const ANUNCIOS = [
  (L) => { L.dos(0, 0, 300, 150, K.magenta, K.panel + 1); for (let y = 0; y < 13; y += 1) { L.r(0, y, 300, 1, [K.ambar + 1, K.oro + 1, K.lima + 1, K.cian + 1, K.violeta + 1][Math.floor(y / 2.6)]); L.r(0, 149 - y, 300, 1, [K.ambar + 1, K.oro + 1, K.lima + 1, K.cian + 1, K.violeta + 1][Math.floor(y / 2.6)]); } L.bola(66, 82, 52, 40, K.oro, 3); L.e(66, 70, 40, 20, K.lima); for (let k = 0; k < 6; k += 1) L.bola(36 + k * 12, 64 + (k % 2) * 5, 8, 7, k % 2 ? K.rojo : K.lima, 2); L.t([14, 84, 118, 84, 104, 118, 28, 118], K.oro + 1); L.t([14, 84, 118, 84, 114, 92, 18, 92], K.oro + 2); L.texto('TACOS', 208, 28, 34, K.oro + 2, { al: 'c', g: 0.21, i: 0.15 }); L.texto('EL TURBO', 208, 80, 24, K.blancoL + 1, { al: 'c', g: 0.2, i: 0.15 }); L.texto('ABIERTO 24 H', 208, 118, 13, K.cian + 1, { al: 'c', g: 0.16 }); },
  (L) => { L.dos(0, 0, 300, 75, K.azulS, K.azulS + 1); L.dos(0, 75, 300, 75, K.azulS + 1, K.azulS + 2); L.bola(236, 74, 50, 50, K.oro, 3); L.r(224, 14, 24, 18, K.rojo + 1); L.t([222, 32, 250, 32, 262, 62, 262, 140, 210, 140, 210, 62], K.rojo); L.t([226, 36, 236, 36, 226, 64, 220, 132, 214, 132, 214, 64], K.rojo + 2); L.r(210, 80, 52, 30, K.blancoL + 1); L.texto('NC', 236, 86, 18, K.rojo + 1, { al: 'c', g: 0.24 }); L.texto('NEÓN', 100, 32, 40, K.blancoL + 1, { al: 'c', g: 0.2, i: 0.2 }); L.texto('COLA', 100, 86, 40, K.oro + 1, { al: 'c', g: 0.2, i: 0.2 }); },
  (L) => { L.dos(0, 0, 300, 150, K.panel, K.violeta); for (let k = 0; k < 5; k += 1) for (let a = -0.9; a < 0.9; a += 0.01) L.r(60 + Math.cos(a) * (22 + k * 15), 76 + Math.sin(a) * (22 + k * 15), 4, 4, k % 2 ? K.cian + 1 : K.magenta + 1); L.bola(50, 76, 15, 15, K.cian, 3); L.texto('97.7', 214, 26, 46, K.blancoL + 1, { al: 'c', g: 0.19 }); L.texto('RADIO RUTA', 214, 92, 20, K.cian + 2, { al: 'c', g: 0.19 }); },
  (L) => { L.r(0, 0, 300, 150, K.panel); L.dos(0, 84, 300, 66, K.panel, K.magenta); L.bola(150, 58, 40, 40, K.magenta, 3); for (let k = 0; k < 5; k += 1) L.r(100, 62 + k * 8, 100, 2 + k, K.panel); L.t([0, 104, 60, 60, 96, 86, 130, 52, 176, 100, 214, 66, 300, 110, 300, 118, 0, 118], K.torreC + 1); L.texto('SALÓN', 150, 14, 24, K.cian + 2, { al: 'c', g: 0.18 }); L.texto('GENESIS', 150, 88, 42, K.blancoL + 1, { al: 'c', g: 0.22 }); },
  (L) => { L.dos(0, 0, 300, 150, K.oro + 1, K.ambar + 1); L.bola(66, 76, 56, 56, K.metal, 3); L.e(66, 76, 36, 36, K.metal + 4); L.e(66, 76, 30, 30, K.metal + 2); for (let k = 0; k < 5; k += 1) { const a = k * 1.2566; L.l(66, 76, 66 + Math.cos(a) * 30, 76 + Math.sin(a) * 30, K.metal + 5, 8); } L.e(66, 76, 9, 9, K.metal + 1); L.texto('LLANTAS', 208, 30, 30, K.tinta, { al: 'c', g: 0.22, i: 0.12 }); L.texto('DON BETO', 208, 74, 26, K.rojo, { al: 'c', g: 0.22, i: 0.12 }); L.texto('RUEDA CON CONFIANZA', 208, 116, 11, K.tinta, { al: 'c', g: 0.16 }); },
  (L) => { L.dos(0, 0, 300, 75, K.torreB, K.torreB + 1); L.dos(0, 75, 300, 75, K.torreB + 1, K.torreB + 2); L.e(236, 58, 38, 38, K.oro + 2); L.e(220, 50, 34, 34, K.torreB + 1); for (const [x, y] of [[176, 26], [200, 100], [270, 116], [150, 60]]) L.r(x, y, 4, 4, K.blancoL + 1); L.texto('HOTEL', 96, 30, 34, K.magenta + 2, { al: 'c', g: 0.18 }); L.texto('LUNA', 96, 80, 44, K.cian + 1, { al: 'c', g: 0.2 }); },
  (L) => { L.dos(0, 0, 300, 110, K.arena + 3, K.arena + 2); L.t([0, 116, 70, 52, 120, 92, 170, 40, 240, 100, 300, 74, 300, 150, 0, 150], K.pino + 1); L.t([150, 58, 170, 40, 192, 60, 176, 66, 166, 58], K.nieve + 2); L.bola(66, 92, 38, 34, K.blanco + 1, 3); L.r(96, 80, 18, 26, K.blanco + 2); L.r(98, 86, 9, 14, K.arena + 2); L.e(66, 66, 36, 9, K.tronco); for (const x of [52, 66, 80]) L.l(x, 52, x + 5, 34, K.blanco + 3, 3); L.texto('CAFÉ', 210, 18, 32, K.tronco, { al: 'c', g: 0.2 }); L.texto('LA CUMBRE', 208, 104, 24, K.blancoL + 1, { al: 'c', g: 0.2 }); },
];
export const N_ANUNCIOS = ANUNCIOS.length;
function espectacular(v) {
  const L = pincel(330, 300), P = pincel(300, 150); ANUNCIOS[v % ANUNCIOS.length](P);
  for (const x of [70, 250]) { L.grad(x - 7, 168, 14, 132, K.metal + 4, K.metal + 1, true); L.r(x - 11, 292, 22, 8, K.metal + 1); } L.l(70, 200, 250, 286, K.metal + 1, 4); L.l(250, 200, 70, 286, K.metal + 1, 4);
  L.r(6, 8, 318, 168, K.tinta); L.r(9, 11, 312, 162, K.metal + 3); L.r(9, 11, 312, 3, K.metal + 5); L.r(13, 15, 304, 154, K.tinta); for (let y = 0; y < 150; y += 1) L.d.set(P.d.subarray(y * 300, (y + 1) * 300), (y + 17) * 330 + 15);
  for (const x of [50, 128, 206, 284]) { L.l(x, 8, x, 1, K.metal + 2, 3); L.r(x - 9, 0, 18, 5, K.farol + 2); } L.r(0, 176, 330, 5, K.metal + 2); return L.s;
}

// ---------- edificios: fachada de frente y un costado en perspectiva (del lado de la ruta)
function ventanas(L, x, y, w, h, cw, ch, prob, r, fria = 0.25) { for (let j = y; j + ch * 0.7 < y + h; j += ch) for (let i = x; i + cw * 0.6 < x + w; i += cw) { const q = r(); const c = q < prob * fria ? K.ventanaF + (r() < 0.5 ? 1 : 0) : q < prob ? K.ventana + Math.floor(r() * 3) : K.apagada; L.r(i, j, cw * 0.62, ch * 0.62, c); } }
function rascacielos(v) {
  const r = azarFijo(v * 71 + 17), w = 250, h = 620, L = pincel(w, h), t = [K.torreA, K.torreB, K.torreC][v % 3], c0 = 44, fw = 170, top = 60 + Math.floor(r() * 90), sd = 40;
  L.t([c0 + fw, top, c0 + fw + sd, top - 14, c0 + fw + sd, h, c0 + fw, h], t); L.grad(c0, top, fw, h - top, t + 2, t + 1); L.r(c0, top, 4, h - top, t + 3); L.t([c0, top, c0 + sd, top - 14, c0 + fw + sd, top - 14, c0 + fw, top], t + 3);
  const tipo = v % 4, cw = tipo === 1 ? 34 : 17, ch = tipo === 2 ? 26 : 19;
  if (tipo === 3) for (let y = top + 16; y < h - 30; y += 16) { L.r(c0 + 8, y, fw - 14, 8, r() < 0.55 ? K.ventana + Math.floor(r() * 2) : K.apagada); } else ventanas(L, c0 + 12, top + 18, fw - 18, h - top - 60, cw, ch, 0.5, r);
  for (let y = top + 18; y < h - 30; y += ch) for (let x = 0; x < 3; x += 1) if (r() < 0.45) { const px = c0 + fw + 5 + x * 12; L.r(px, y - (px - c0 - fw) * 0.3, 6, 9, K.ventana + (r() < 0.6 ? 0 : 1)); }
  if (tipo !== 2) { const a = c0 + 40, b = 90; L.grad(a, top - 40, b, 40, t + 2, t + 1); L.t([a + b, top - 40, a + b + 20, top - 47, a + b + 20, top - 8, a + b, top], t); ventanas(L, a + 8, top - 32, b - 12, 30, 17, 16, 0.6, r); }
  L.r(c0 + 82, top - 56 - 38, 4, 60, K.metal + 2); L.r(c0 + 80, top - 98, 8, 6, K.rojo + 1); const n = [K.magenta, K.cian, K.ambar, K.violeta][v % 4]; L.r(c0, top + 6, fw, 3, n + 1); L.r(c0 + fw, top + 5, sd, 3, n);
  if (v % 2) { const y0 = top + 70, ln = ['HOTEL', 'CLUB', 'CINE', 'RADIO', 'BAR'][Math.floor(v / 2) % 5]; L.r(c0 + fw - 6, y0 - 8, 48, ln.length * 40 + 14, K.tinta); L.r(c0 + fw - 3, y0 - 5, 42, ln.length * 40 + 8, n); L.r(c0 + fw, y0 - 2, 36, ln.length * 40 + 2, K.panel); [...ln].forEach((q, k) => L.texto(q, c0 + fw + 18, y0 + 5 + k * 40, 28, n + 2, { al: 'c', g: 0.2 })); }
  L.r(c0, h - 34, fw, 34, t); L.r(c0 + 14, h - 28, fw - 28, 22, K.ventana + 1); for (let x = c0 + 14; x < c0 + fw - 14; x += 24) L.r(x, h - 28, 4, 22, t + 1); L.r(c0 + 6, h - 40, fw - 12, 7, n); L.s.ax = w / 2; return L.s;
}
function hotel(v) { // hotel del malecón: esquinas redondas, franjas de neón y balcones
  const r = azarFijo(v * 53 + 3), w = 340, h = 420, L = pincel(w, h), c = [K.rosa, K.turquesa, K.amarillo, K.lila][v % 4], n = [K.cian, K.magenta, K.magenta, K.cian][v % 4], x0 = 26, fw = 250, top = 90, sd = 46;
  L.t([x0 + fw, top + 14, x0 + fw + sd, top + 2, x0 + fw + sd, h, x0 + fw, h], c); L.r(x0, top + 14, fw, h - top - 14, c + 2); L.t([x0, top + 16, x0 + 16, top, x0 + fw - 4, top, x0 + fw, top + 14, x0 + fw, top + 18, x0, top + 18], c + 2); L.r(x0 + 14, top, fw - 18, 4, c + 3); L.t([x0 + 14, top, x0 + 60, top - 12, x0 + fw + sd - 6, top - 12, x0 + fw + sd, top + 2, x0 + fw, top + 14, x0 + fw - 4, top], c + 1);
  const cx = x0 + fw / 2; L.r(cx - 36, top - 52, 72, h - top + 20, c + 3); L.r(cx - 36, top - 52, 6, h - top, c + 2); L.t([cx + 36, top - 52, cx + 50, top - 57, cx + 50, top - 6, cx + 36, top], c); L.r(cx - 12, top - 76, 24, 26, c + 2); L.r(cx - 3, top - 90, 6, 16, K.metal + 4);
  for (const x of [cx - 28, cx + 25]) L.r(x, top - 48, 3, h - top + 4, n + 1);
  for (let k = 0; k < 5; k += 1) { const y = top + 34 + k * 54; for (const [x, an] of [[x0 + 14, 66], [cx + 48, 66]]) { L.r(x, y, an, 28, c + 1); L.r(x + 3, y + 2, an / 2 - 5, 24, r() < 0.55 ? K.ventana + 1 : K.apagada); L.r(x + an / 2 + 1, y + 2, an / 2 - 5, 24, r() < 0.5 ? K.ventana + 2 : K.apagada); L.r(x - 3, y + 27, an + 6, 4, K.blanco + 3); L.r(x - 3, y + 31, an + 6, 3, c + 1); } L.r(x0, y + 42, cx - 40 - x0, 3, n + (k % 2)); L.r(cx + 40, y + 42, x0 + fw - cx - 40, 3, n + (k % 2)); for (const q of [6, 26]) L.r(x0 + fw + q, y + 2 - q * 0.24, 13, 24, r() < 0.5 ? K.ventana : K.apagada); }
  const t = ['LUNA', 'MAR', 'SOL', 'BRISA'][v % 4]; [...t].forEach((q, k) => L.texto(q, cx, top - 36 + k * 44, 30, n + 2, { al: 'c', g: 0.2 })); L.r(x0 - 6, h - 58, fw + 12, 9, K.blanco + 3); L.r(x0 - 6, h - 49, fw + 12, 4, n + 1); for (let x = x0 + 8; x < x0 + fw - 20; x += 40) L.r(x, h - 42, 28, 42, K.ventana + 1); L.contorno(K.tinta); return L.s;
}
function casa(v) { // casas de barrio: colores vivos, balcón, macetas, tinaco y antena
  const r = azarFijo(v * 41 + 7), w = 260, h = 260, L = pincel(w, h), cs = [K.rosa, K.amarillo, K.turquesa, K.naranja, K.azul, K.verde, K.lila], c = cs[v % 7], m = cs[(v * 3 + 2) % 7], x0 = 18, fw = 178, sd = 44, alto = v % 3 === 0 ? 1 : 2, top = alto === 2 ? 56 : 132;
  L.t([x0 + fw, top, x0 + fw + sd, top - 10, x0 + fw + sd, h, x0 + fw, h], c); L.r(x0, top, fw, h - top, c + 2); L.r(x0, top, fw, 3, c + 3); L.r(x0, h - 30, fw, 30, m + 1); L.r(x0, h - 31, fw, 2, K.blanco + 3); L.t([x0 + fw, h - 30, x0 + fw + sd, h - 33, x0 + fw + sd, h, x0 + fw, h], m);
  if (v % 2) { L.t([x0 - 8, top + 6, x0 + 10, top - 26, x0 + fw + sd - 12, top - 34, x0 + fw + sd + 8, top - 6, x0 + fw + 6, top + 6], K.teja + 2); for (let k = 0; k < 14; k += 1) L.l(x0 + 6 + k * 14, top - 24, x0 - 2 + k * 15, top + 5, K.teja + (k % 2 ? 1 : 3), 3); L.r(x0 - 8, top + 4, fw + 14, 4, K.teja); }
  else { L.r(x0 - 4, top - 8, fw + 8, 10, c + 3); L.r(x0 + 30, top - 48, 40, 40, K.tinta); L.bola(x0 + 50, top - 26, 20, 22, K.metal, 3); L.r(x0 + 30, top - 47, 40, 5, K.metal + 2); L.r(x0 + 34, top - 10, 32, 3, K.metal + 1); L.l(x0 + 140, top - 8, x0 + 140, top - 52, K.metal + 3, 2); L.l(x0 + 124, top - 46, x0 + 156, top - 50, K.metal + 3, 2); L.l(x0 + 128, top - 38, x0 + 152, top - 41, K.metal + 3, 2); }
  const vent = (x, y, luz) => { L.r(x - 4, y - 4, 44, 48, K.blanco + 3); L.r(x, y, 36, 40, luz ? K.ventana + 1 : K.apagada); L.r(x + 16, y, 4, 40, m + 1); L.r(x, y + 18, 36, 3, m + 1); if (luz) L.r(x + 2, y + 2, 12, 6, K.ventana + 2); };
  for (let p = 0; p < alto; p += 1) { const y = top + 20 + p * 98; if (p === alto - 1) { L.r(x0 + 68, y + 4, 44, h - y - 4, K.blanco + 3); L.r(x0 + 72, y + 8, 36, h - y - 8, m); L.r(x0 + 75, y + 12, 30, 22, m + 2); L.r(x0 + 98, y + 52, 4, 5, K.oro + 1); vent(x0 + 14, y + 12, r() < 0.6); vent(x0 + 130, y + 12, r() < 0.6); } else { vent(x0 + 14, y + 4, r() < 0.6); vent(x0 + 72, y + 4, r() < 0.6); vent(x0 + 130, y + 4, r() < 0.6); L.r(x0 + 4, y + 50, fw - 8, 4, K.tinta); for (let x = x0 + 6; x < x0 + fw - 6; x += 8) L.r(x, y + 34, 2, 18, K.tinta); L.r(x0 + 4, y + 33, fw - 8, 3, K.metal + 3); for (let k = 0; k < 5; k += 1) { const x = x0 + 16 + k * 36; L.r(x, y + 26, 12, 9, K.teja + 2); L.bola(x + 6, y + 20, 10, 8, K.palma + 1, 5); L.r(x + 2, y + 15, 3, 3, K.flor + (k % 3)); L.r(x + 8, y + 18, 3, 3, K.flor + ((k + 1) % 3)); } } L.r(x0 + fw + 12, y + 8, 20, 32, r() < 0.5 ? K.ventana : K.apagada); }
  L.contorno(K.tinta); L.s.ax = w / 2; return L.s;
}
function cabana() { const L = pincel(240, 190), x0 = 26, fw = 150; L.t([x0 + fw, 86, x0 + fw + 44, 78, x0 + fw + 44, 190, x0 + fw, 190], K.tronco); for (let k = 0; k < 9; k += 1) { const y = 86 + k * 12; L.grad(x0, y, fw, 12, K.tronco + 4, K.tronco + 1); L.r(x0 + fw, y - 1, 44, 2, K.tronco + 1); } L.t([x0 - 14, 92, x0 + 40, 28, x0 + fw + 34, 20, x0 + fw + 58, 80, x0 + fw + 8, 92], K.teja + 1); for (let k = 0; k < 5; k += 1) L.l(x0 - 6 + k * 9, 84 - k * 12, x0 + fw + 10 + k * 5, 84 - k * 13, K.teja + (k % 2 ? 2 : 0), 4); L.r(x0 + 128, 6, 22, 34, K.roca + 2); L.r(x0 + 128, 6, 22, 5, K.roca + 3); for (const x of [x0 + 14, x0 + 102]) { L.r(x, 116, 34, 32, K.tronco); L.r(x + 3, 119, 28, 26, K.ventana + 1); L.r(x + 15, 119, 3, 26, K.tronco); } L.r(x0 + 58, 112, 34, 78, K.tronco); L.r(x0 + 62, 116, 26, 74, K.teja); L.contorno(K.tinta); return L.s; }
function palapa(v) { // techo de palma con mesa y banderines
  const r = azarFijo(v + 19), L = pincel(250, 200); for (const x of [46, 122, 200]) L.grad(x - 4, 80, 8, 120, K.tronco + 4, K.tronco + 1, true); L.r(40, 150, 166, 10, K.tronco + 3); L.r(40, 158, 166, 4, K.tronco); L.r(60, 162, 8, 38, K.tronco + 1); L.r(180, 162, 8, 38, K.tronco + 1);
  L.t([124, 8, 8, 92, 24, 104, 226, 104, 242, 92], K.arena + 1); for (let k = 0; k < 190; k += 1) { const t = r(), x = 125 + (r() - 0.5) * 224 * t, y = 14 + t * 84; L.l(x, y, x + (x - 125) * 0.14, y + 13, K.arena + Math.floor(r() * 4), 2); } for (let x = 10; x < 240; x += 6) L.l(x, 98, x + (r() - 0.5) * 4, 108 + r() * 9, K.arena + (x % 12 ? 0 : 2), 3);
  for (let k = 0; k < 8; k += 1) L.t([44 + k * 20, 116, 60 + k * 20, 116, 52 + k * 20, 130], K.ropa + (k * 3 + v) % 9); for (let k = 0; k < 4; k += 1) { L.r(70 + k * 30, 134, 9, 16, K.ropa + ((k * 2 + v) % 9)); L.r(72 + k * 30, 130, 5, 5, K.piel + 2); } L.contorno(K.tinta); return L.s;
}
function sombrilla(v) { const L = pincel(150, 150), a = K.ropa + [0, 1, 2, 8][v % 4], b = K.ropa + 4; L.l(75, 36, 70, 150, K.metal + 4, 4); for (let k = 0; k < 6; k += 1) { const x0 = 8 + k * 22.4, x1 = x0 + 22.4; L.t([75, 8, x0, 60, x0 + 11, 66, x1, 60], k % 2 ? a : b); } L.e(75, 9, 4, 4, K.metal + 5); L.r(84, 136, 58, 9, a); L.r(84, 136, 58, 3, b); L.t([88, 136, 104, 112, 112, 112, 100, 136], a); L.r(16, 128, 26, 18, K.rojo + 1); L.r(16, 124, 26, 5, K.blanco + 3); return L.s; }
function salvavidas() { const L = pincel(170, 230); for (const [a, b] of [[40, 24], [128, 146]]) { L.l(a, 120, b, 230, K.tronco + 3, 7); } L.l(40, 160, 130, 220, K.tronco + 2, 5); L.l(130, 160, 40, 220, K.tronco + 2, 5); L.r(22, 116, 126, 9, K.tronco + 4); L.r(36, 52, 98, 64, K.naranja + 2); L.r(36, 52, 98, 4, K.naranja + 3); for (let x = 36; x < 134; x += 12) L.r(x, 52, 2, 64, K.naranja + 1); L.r(56, 64, 58, 30, K.ventana + 1); L.t([22, 54, 44, 26, 126, 26, 148, 54], K.rojo + 1); L.t([22, 54, 44, 26, 60, 26, 44, 54], K.rojo + 2); L.l(134, 26, 134, 0, K.metal + 4, 3); L.t([134, 2, 166, 10, 134, 18], K.oro + 1); L.contorno(K.tinta); return L.s; }
function contenedores(v) {
  const r = azarFijo(v * 23 + 1), n = 1 + (v % 3), w = 340, al = 84, h = al * n + 8, L = pincel(w, h), cs = [K.teja, K.azul, K.amarillo, K.turquesa, K.verde, K.naranja];
  for (let k = 0; k < n; k += 1) { const c = cs[Math.floor(r() * 6)], y = h - al * (k + 1), x = 6 + Math.floor(r() * 26), an = 240, sd = 56; L.t([x + an, y, x + an + sd, y - 8, x + an + sd, y + al - 5, x + an, y + al], c); L.t([x, y, x + sd, y - 8, x + an + sd, y - 8, x + an, y], c + 3); L.r(x, y, an, al, c + 2); for (let q = 0; q < 15; q += 1) { L.r(x + 8 + q * 15.4, y + 9, 5, al - 18, c + 1); L.r(x + 13 + q * 15.4, y + 9, 2, al - 18, c + 3); } L.r(x, y, an, 5, c + 3); L.r(x, y + al - 5, an, 5, c); L.r(x, y, 5, al, c + 1); L.texto(['RUTA', 'SOL', 'NC', 'MAR'][Math.floor(r() * 4)], x + 126, y + 28, 26, K.blancoL + 1, { al: 'c', g: 0.2 }); for (const q of [14, 36]) L.l(x + an + q, y + 2 - q * 0.14, x + an + q, y + al - 4, c + 1, 2); }
  L.contorno(K.tinta); return L.s;
}
function grua() { const L = pincel(420, 560), c = K.ambar; for (const x of [90, 200]) { L.grad(x - 8, 130, 16, 430, c + 2, c, true); } for (let y = 150; y < 540; y += 78) { L.l(90, y, 200, y + 78, K.metal + 2, 5); L.l(200, y, 90, y + 78, K.metal + 1, 5); } L.r(76, 118, 140, 18, c + 1); L.r(76, 118, 140, 4, c + 2); L.r(6, 84, 408, 18, c + 1); L.r(6, 84, 408, 4, c + 2); for (let x = 6; x < 410; x += 20) L.l(x, 84, x + 20, 102, K.tinta, 2); L.l(146, 20, 20, 84, K.metal + 3, 3); L.l(146, 20, 400, 84, K.metal + 3, 3); L.l(140, 20, 124, 118, c + 1, 8); L.l(152, 20, 168, 118, c + 1, 8); L.r(196, 100, 44, 34, K.blanco + 2); L.r(202, 106, 32, 18, K.ventana + 1); L.l(346, 102, 346, 210, K.tinta, 2); L.l(376, 102, 376, 210, K.tinta, 2); L.r(316, 210, 90, 42, K.teja + 2); for (let x = 320; x < 402; x += 10) L.r(x, 214, 3, 34, K.teja + 1); L.r(142, 10, 8, 8, K.rojo + 1); L.contorno(K.tinta); L.s.ax = 145; return L.s; }

// ---------- carrera: gradas con público, talleres, mecánicos, llantas apiladas, banderas
function gradas(v) {
  const r = azarFijo(v * 11 + 2), w = 420, h = 230, L = pincel(w, h); L.r(0, 40, w, 190, K.concreto + 1);
  for (let f = 0; f < 8; f += 1) { const y = 58 + f * 19; L.r(0, y + 12, w, 7, K.concreto + (f % 2 ? 2 : 3)); for (let x = 5 + (f % 2) * 5; x < w - 8; x += 11) { if (r() < 0.06) continue; const c = K.ropa + Math.floor(r() * 10); L.r(x, y + 4, 9, 9, c); L.r(x + 2, y - 2, 5, 6, K.piel + Math.floor(r() * 3)); if (r() < 0.24) { L.r(x - 1, y - 5, 2, 9, K.piel + 1); L.r(x + 8, y - 5, 2, 9, K.piel + 1); } if (r() < 0.05) L.r(x + 8, y - 12, 12, 8, K.ropa + Math.floor(r() * 9)); } }
  L.r(0, 210, w, 20, K.magenta); L.r(0, 210, w, 3, K.magenta + 2); L.texto('¡DALE! PERSEVER Z ¡DALE! PERSEVER Z', w / 2, 214, 12, K.blancoL + 1, { al: 'c', g: 0.2 }); L.t([0, 34, 0, 20, w, 6, w, 22], K.azulS + 1); L.t([0, 20, w, 6, w, 10, 0, 24], K.azulS + 2); for (const x of [14, w / 2, w - 18]) L.r(x, 24, 6, 190, K.metal + 4); for (let k = 0; k < 5; k += 1) { const x = 20 + k * 94, y = 12 - k * 3; L.l(x, y + 8, x, y - 12 + 4, K.metal + 5, 2); L.t([x, y - 8, x + 20, y - 3, x, y + 2], K.ropa + (k * 2) % 9); } return L.s;
}
function taller(v) { const L = pincel(300, 210), c = [K.rojo, K.cian, K.oro, K.violeta, K.lima][v % 5], c1 = c + 1; L.r(0, 26, 300, 184, K.concreto + 1); L.r(0, 26, 300, 5, K.concreto + 3); L.t([0, 26, 26, 8, 300, 8, 300, 26], K.concreto + 2); L.r(10, 34, 280, 34, K.panel); L.r(10, 34, 280, 3, c1); L.r(10, 65, 280, 3, c1); L.texto(['TURBO', 'RAYO', 'TROPEL', 'CENTELLA', 'CÓNDOR'][v % 5], 150, 41, 20, c1, { al: 'c', g: 0.22, i: 0.15 }); L.r(30, 80, 240, 130, K.tinta); L.r(36, 86, 228, 6, K.farol + 2); L.grad(36, 92, 228, 118, K.torreA + 2, K.torreA); L.r(46, 112, 58, 66, K.rojo); L.r(46, 112, 58, 5, K.rojo + 2); for (let k = 0; k < 4; k += 1) L.r(50, 122 + k * 14, 50, 2, K.tinta); for (let k = 0; k < 3; k += 1) { L.e(214, 194 - k * 22, 20, 12, K.metal); L.e(214, 192 - k * 22, 12, 6, K.metal + 2); } L.l(150, 92, 150, 120, K.metal + 3, 2); L.r(140, 120, 20, 10, K.metal + 4); for (let x = 30; x < 270; x += 24) L.t([x, 72, x + 12, 72, x + 6, 80, x - 6, 80], x % 48 === 30 ? K.oro + 1 : K.tinta); return L.s; }
function mecanico(v, pose) { const L = pincel(70, 130), c = K.ropa + [0, 1, 2, 5][v % 4]; L.r(22, 84, 11, 42, K.ropa + 9); L.r(37, 84, 11, 42, K.ropa + 9); L.r(20, 124, 14, 6, K.tinta); L.r(36, 124, 14, 6, K.tinta); L.r(18, 44, 34, 44, c); L.r(18, 44, 6, 44, K.ropa + 4); L.r(18, 66, 34, 4, K.ropa + 9); L.bola(35, 28, 15, 16, c, 1); L.r(24, 26, 22, 9, K.apagada); L.r(24, 26, 8, 3, K.blancoL + 1); if (pose) { L.l(20, 50, 4, 74, c, 8); L.l(50, 50, 64, 36, c, 8); L.r(56, 22, 14, 14, K.metal + 1); } else { L.l(20, 50, 6, 32, c, 8); L.l(50, 50, 66, 70, c, 8); L.r(0, 18, 12, 14, K.metal + 1); } L.contorno(K.tinta); return L.s; }
function llantas() { const L = pincel(180, 100); for (let f = 0; f < 3; f += 1) for (let k = 0; k < 4 - (f === 2 ? 1 : 0); k += 1) { const x = 26 + k * 42 + (f === 2 ? 20 : 0), y = 84 - f * 30, b = (k + f) % 2 ? K.rojo + 1 : K.blancoL + 1; L.e(x, y, 22, 15, K.tinta); L.e(x, y - 3, 21, 12, K.metal); L.r(x - 21, y - 3, 42, 7, b); L.e(x, y - 6, 20, 9, K.metal + 1); L.e(x, y - 6, 10, 4, K.tinta); } return L.s; }
function bandera(v) { const L = pincel(90, 220), c = [[K.ropa, K.ropa + 4], [K.oro + 1, K.azulS + 1], [K.magenta + 1, K.panel], [K.cian + 1, K.panel]][v % 4]; L.r(8, 0, 5, 220, K.metal + 4); for (let y = 0; y < 96; y += 1) for (let x = 0; x < 70 - y * 0.16; x += 1) L.p(13 + x, 6 + y + Math.sin(x * 0.11 + v) * 5, (v % 4 < 2 ? Math.floor(y / 32) % 2 : (Math.floor(x / 12) + Math.floor(y / 12)) % 2) ? c[1] : c[0]); return L.s; }
function velero() { const L = pincel(110, 130); L.t([10, 104, 100, 104, 84, 124, 24, 124], K.blanco + 3); L.t([10, 104, 100, 104, 96, 110, 14, 110], K.rojo + 1); L.l(54, 104, 54, 6, K.tronco + 3, 3); L.t([57, 8, 57, 98, 98, 98], K.blanco + 3); L.t([57, 8, 57, 98, 70, 98], K.blanco + 2); L.t([50, 20, 50, 98, 16, 98], K.naranja + 2); return L.s; }
function cerca() { const L = pincel(240, 90); for (const x of [10, 90, 170, 226]) { L.grad(x, 10, 12, 80, K.tronco + 4, K.tronco + 1, true); L.r(x, 8, 12, 4, K.tronco + 4); } for (const y of [26, 54]) { L.grad(0, y, 240, 11, K.tronco + 4, K.tronco + 1); } L.contorno(K.tinta); return L.s; }
function poste() { const L = pincel(200, 420); L.grad(94, 20, 12, 400, K.tronco + 3, K.tronco, true); L.r(20, 44, 160, 9, K.tronco + 2); L.r(20, 44, 160, 3, K.tronco + 4); L.r(40, 84, 120, 8, K.tronco + 2); for (const x of [26, 60, 134, 168]) L.r(x, 34, 7, 11, K.cian); for (const x of [46, 146]) L.r(x, 74, 7, 11, K.cian); L.bola(122, 116, 16, 24, K.metal + 1, 4); L.contorno(K.tinta); return L.s; }
function molino() { const L = pincel(200, 420), cx = 100; for (const [a, b] of [[86, 52], [114, 148]]) L.l(a, 110, b, 420, K.metal + 3, 6); for (let k = 0; k < 5; k += 1) { const y = 150 + k * 56, t = (y - 110) / 310; L.l(86 - 34 * t, y, 114 + 34 * t, y + 30, K.metal + 2, 3); L.l(114 + 34 * t, y, 86 - 34 * t, y + 30, K.metal + 2, 3); } for (let k = 0; k < 12; k += 1) { const a = (k / 12) * Math.PI * 2 + 0.1; L.t([cx + Math.cos(a) * 14, 90 + Math.sin(a) * 14, cx + Math.cos(a - 0.17) * 78, 90 + Math.sin(a - 0.17) * 78, cx + Math.cos(a + 0.17) * 78, 90 + Math.sin(a + 0.17) * 78], k % 2 ? K.metal + 5 : K.metal + 4); } L.e(cx, 90, 14, 14, K.rojo + 1); L.contorno(K.tinta); return L.s; }

// alto: medida en el mundo (un auto mide 480 de ancho); v: variantes; luz: anuncios y faroles que se encienden
export const COSAS = {
  palmera: { f: palmera, alto: 1950, v: 4, viento: 1 }, pino: { f: pino, alto: 1750, v: 4, viento: 0.3 }, saguaro: { f: saguaro, alto: 1150, v: 2 }, agave: { f: agave, alto: 430, v: 1 }, arbusto: { f: arbusto, alto: 420, v: 4 }, roca: { f: roca, alto: 520, v: 4 },
  farol: { f: farol, alto: 1850, v: 4 }, curvaD: { f: () => letreroCurva(1), alto: 560, v: 1 }, curvaI: { f: () => letreroCurva(-1), alto: 560, v: 1 }, letreroPits: { f: letreroPits, alto: 900, v: 1 }, espectacular: { f: espectacular, alto: 1500, v: N_ANUNCIOS },
  rascacielos: { f: rascacielos, alto: 5200, v: 10 }, hotel: { f: hotel, alto: 2700, v: 4 }, casa: { f: casa, alto: 1500, v: 14 }, cabana: { f: cabana, alto: 1050, v: 1 }, palapa: { f: palapa, alto: 950, v: 2 }, sombrilla: { f: sombrilla, alto: 620, v: 4 }, salvavidas: { f: salvavidas, alto: 1000, v: 1 },
  contenedores: { f: contenedores, alto: 0, v: 9, unidad: 6.4 }, grua: { f: grua, alto: 3600, v: 1 }, gradas: { f: gradas, alto: 1450, v: 2 }, taller: { f: taller, alto: 1150, v: 5 }, mecA: { f: (v) => mecanico(v, 0), alto: 460, v: 4 }, mecB: { f: (v) => mecanico(v, 1), alto: 460, v: 4 },
  llantas: { f: llantas, alto: 330, v: 1 }, bandera: { f: bandera, alto: 1000, v: 4 }, velero: { f: velero, alto: 1100, v: 1 }, cerca: { f: cerca, alto: 330, v: 1 }, poste: { f: poste, alto: 1900, v: 1 }, molino: { f: molino, alto: 1700, v: 1 },
  senalA: { f: () => senalVerde('CENTRO ▲', 'PLAYA 2 KM'), alto: 620, v: 1 }, senalB: { f: () => senalVerde('PITS ▶', 'META 1 KM'), alto: 620, v: 1 }, senalC: { f: () => senalVerde('MIRADOR ▲', 'CAÑÓN 3 KM'), alto: 620, v: 1 },
};
// ---------- lo que cruza por encima de la ruta (5 unidades del mundo por pixel; 580 de ancho = 2900)
function torreMeta(L, x, y0, y1, c) { L.r(x - 15, y0, 30, y1 - y0, K.metal + 1); for (let y = y0 + 4; y < y1 - 20; y += 24) { L.l(x - 12, y, x + 12, y + 24, K.metal + 3, 3); L.l(x + 12, y, x - 12, y + 24, K.metal + 2, 3); } L.r(x - 15, y0, 5, y1 - y0, K.metal + 5); L.r(x + 10, y0, 5, y1 - y0, K.metal + 3); L.r(x - 24, y1 - 34, 48, 34, c); L.r(x - 24, y1 - 34, 48, 5, c + 1); L.r(x - 24, y1 - 22, 48, 8, K.blancoL + 1); L.r(x - 24, y1 - 5, 48, 5, K.tinta); }
function aMeta() { // salida y meta: letrero de neón con cuadros a los lados
  const L = pincel(580, 280), cx = 290; for (const s of [-1, 1]) torreMeta(L, cx + s * 262, 30, 280, K.magenta);
  L.r(6, 26, 568, 92, K.tinta); L.r(9, 29, 562, 86, K.metal + 3); L.r(9, 29, 562, 4, K.metal + 5); L.r(13, 35, 554, 76, K.panel);
  for (let y = 0; y < 6; y += 1) for (let x = 0; x < 8; x += 1) for (const s of [0, 1]) L.r((s ? 463 : 17) + x * 12.5, 37 + y * 12, 12.5, 12, (x + y) % 2 ? K.blancoL + 1 : K.tinta);
  L.r(124, 38, 332, 70, K.panel + 1); L.r(124, 38, 332, 3, K.cian + 1); L.r(124, 105, 332, 3, K.magenta + 1); L.texto('PERSEVER Z', cx + 2, 51, 44, K.magenta, { al: 'c', g: 0.2 }); L.texto('PERSEVER Z', cx, 49, 44, K.blancoL + 1, { al: 'c', g: 0.17 });
  for (let k = 0; k < 14; k += 1) { const x = 30 + k * 40; L.r(x, 12, 4, 15, K.metal + 2); L.r(x - 7, 8, 18, 9, K.farol + 2); L.r(x - 7, 8, 18, 3, K.metal + 3); } for (let k = 0; k < 46; k += 1) L.r(16 + k * 12, 113, 5, 3, k % 2 ? K.oro + 1 : K.cian + 1);
  return L.s;
}
function aPits(v) { // letrero de pits sobre la ruta. v: 0 en la entrada, 1 aviso antes de la curva 3
  const L = pincel(580, 262), c = K.ambar; for (const s of [-1, 1]) torreMeta(L, 290 + s * 262, 40, 262, c);
  L.r(6, 34, 568, 82, K.tinta); L.r(9, 37, 562, 76, c + 1); L.r(9, 37, 562, 5, c + 2); L.r(9, 106, 562, 7, c); L.r(16, 45, 548, 59, K.panel);
  if (v) { L.texto('PITS', 96, 54, 42, c + 2, { al: 'c', g: 0.2 }); L.texto('DESPUÉS DE LA CURVA', 372, 52, 19, K.blancoL + 1, { al: 'c', g: 0.17 }); L.texto('GASOLINA A LA DERECHA', 372, 79, 19, K.oro + 2, { al: 'c', g: 0.17 }); L.r(170, 48, 3, 53, c + 1); }
  else { L.texto('PITS', 150, 53, 44, K.blancoL + 1, { al: 'c', g: 0.2 }); L.texto('ENTRADA', 330, 63, 25, c + 2, { al: 'c', g: 0.17 }); for (let k = 0; k < 3; k += 1) L.t([440 + k * 40, 52, 456 + k * 40, 52, 478 + k * 40, 74, 456 + k * 40, 97, 440 + k * 40, 97, 462 + k * 40, 74], c + (k === 1 ? 2 : 1)); }
  for (let k = 0; k < 24; k += 1) L.r(18 + k * 23.6, 28, 12, 7, k % 2 ? c + 2 : c + 1); return L.s;
}
function aSenal(v) { // pórtico de autopista con letreros verdes
  const L = pincel(580, 270), T = [[['CENTRO ▲', 'PLAYA 2 KM'], ['PITS ▶', 'CURVA 3']], [['PUENTE ▲', 'ESTADIO 3 KM'], ['PITS ▶', 'CURVA 3']], [['VOLCÁN ▲', 'CAÑÓN 3 KM'], ['PITS ▶', 'CURVA 3']], [['ISLA ▲', 'LAGUNA 2 KM'], ['PITS ▶', 'CURVA 3']], [['CRÁTER ▲', 'BASALTO 1 KM'], ['PITS ▶', 'CURVA 3']]][v % 5];
  for (const s of [-1, 1]) { const x = 290 + s * 266; L.grad(x - 9, 20, 18, 250, K.metal + 4, K.metal + 1, true); L.r(x - 15, 256, 30, 14, K.concreto + 3); } for (const y of [20, 46]) { L.r(20, y, 540, 8, K.metal + 2); L.r(20, y, 540, 3, K.metal + 5); } for (let k = 0; k < 18; k += 1) L.l(26 + k * 30, 27, 56 + k * 30, 46, K.metal + 3, 3);
  [[60, 256, 0], [334, 190, 1]].forEach(([x, w, q]) => { L.r(x, 2, w, 108, K.tinta); L.r(x + 2, 4, w - 4, 104, K.blancoL + 1); L.r(x + 6, 8, w - 12, 96, K.letrero + 1); L.r(x + 6, 8, w - 12, 5, K.letrero + 2); L.r(x + 6, 94, w - 12, 10, K.letrero); L.texto(T[q][0], x + w / 2, 20, q ? 34 : 30, K.blancoL + 1, { al: 'c', g: 0.17 }); L.texto(T[q][1], x + w / 2, 67, 23, K.oro + 2, { al: 'c', g: 0.16 }); for (let k = 0; k < 3; k += 1) L.r(x + w * (0.2 + k * 0.3) - 8, 110, 16, 5, K.farol + 2); }); return L.s;
}
function aPapel(v) { // tiras de papel picado
  const L = pincel(600, 330), c = [K.magenta + 1, K.cian + 1, K.oro + 1, K.lima + 1, K.ambar + 1, K.violeta + 1, K.rojo + 1]; for (const x of [12, 582]) { L.grad(x - 6, 20, 12, 310, K.tronco + 4, K.tronco + 1, true); L.r(x - 9, 14, 18, 9, K.oro + 1); }
  for (const [y0, h] of [[30, 44], [70, 58]]) { let p = null; for (let k = 0; k <= 15; k += 1) { const x = 14 + k * 38, u = k / 15, y = y0 + h * 4 * u * (1 - u); if (p) L.l(p[0], p[1], x, y, K.blancoL, 2); p = [x, y]; if (k < 15) { const mx = x + 19, u2 = (k + 0.5) / 15, my = y0 + h * 4 * u2 * (1 - u2), q = c[(k * 3 + v * 2 + (y0 > 50 ? 1 : 0)) % 7]; L.r(mx - 15, my + 1, 30, 38, q); for (let i = 0; i < 5; i += 1) L.t([mx - 15 + i * 6, my + 39, mx - 9 + i * 6, my + 39, mx - 12 + i * 6, my + 45], q); for (const [a, b, r] of [[0, 18, 5], [-9, 9, 2.4], [9, 9, 2.4], [-9, 29, 2.4], [9, 29, 2.4], [0, 7, 1.8], [0, 31, 1.8]]) L.e(mx + a, my + b, r, r, 0); } } } return L.s;
}
function aRoca(v) { // arco de roca natural
  const r = azarFijo(v * 61 + 9), W = 660, Ht = 420, L = pincel(W, Ht), n = 40, ex = [], inn = []; for (let k = 0; k <= n; k += 1) { const a = Math.PI * (k / n), j = r() * 14; ex.push(W / 2 - Math.cos(a) * (322 - j), Ht - Math.sin(a) ** 0.62 * (396 - j - (v ? 40 * (k / n) : 34 * (1 - k / n)))); const j2 = r() * 12; inn.push(W / 2 - Math.cos(a) * (250 + j2), Ht - Math.sin(a) ** 0.7 * (262 + j2)); }
  const im = []; for (let k = n; k >= 0; k -= 1) im.push(inn[k * 2], inn[k * 2 + 1]); L.t([...ex, ...im], K.rocaR + 2);
  const base = L.d.slice(), f = Array.from({ length: 40 }, () => r()); for (let y = 0; y < Ht; y += 1) for (let x = 0; x < W; x += 1) { const i = y * W + x; if (!base[i]) continue; const arriba = y < 6 || !base[i - W * 5] ? 1.7 : 0, abajo = y < Ht - 9 && !base[i + W * 8] ? -1.5 : 0, veta = Math.sin(y * 0.1 + f[(x / 17) | 0] * 2.4 + x * 0.01) * 0.9, t = 2.5 + (0.5 - x / W) * 2.4 + arriba + abajo + veta + (TRAMA[((y & 3) << 2) | (x & 3)] - 7.5) / 12; L.d[i] = K.rocaR + Math.max(0, Math.min(5, Math.round(t))); } for (let k = 0; k < 10; k += 1) { const x = 60 + r() * 540; for (let y = 0; y < Ht; y += 1) if (base[y * W + (x | 0)]) { L.bola(x, y - 2, 12 + r() * 10, 7, K.cactus + 1, 3); break; } } return L.s;
}
function aNeon(v) { // arcos de neón que cambian de color
  const L = pincel(600, 330), c = [K.magenta, K.cian, K.violeta][v % 3], c2 = [K.cian, K.magenta, K.ambar][v % 3]; for (const s of [-1, 1]) { const x = 300 + s * 272; L.r(x - 14, 280, 28, 50, K.panel + 1); L.r(x - 14, 280, 28, 4, K.metal + 4); }
  const arco = (rx, ry, g, col) => { let p = null; for (let k = 0; k <= 64; k += 1) { const a = Math.PI * (k / 64), x = 300 - Math.cos(a) * rx, y = 292 - Math.sin(a) ** 0.5 * ry; if (p) L.l(p[0], p[1], x, y, col, g); p = [x, y]; } }; arco(272, 272, 17, K.panel + 1); arco(272, 272, 10, c); arco(272, 272, 5, c + 2); arco(250, 250, 6, c2); arco(250, 250, 2.5, c2 + (c2 === K.violeta ? 1 : 2)); return L.s;
}
function aTorre() { // torre del puente atirantado
  const L = pincel(600, 760), c = K.concreto; const pata = (s) => { const x0 = 300 + s * 268, x1 = 300 + s * 216; L.t([x0 - 22, 760, x1 - 15, 20, x1 + 15, 20, x0 + 22, 760], c + 3); L.t([x0 + (s < 0 ? 6 : 8), 760, x1 + 5, 20, x1 + 15, 20, x0 + 22, 760], c + 1); L.t([x0 - 22, 760, x1 - 15, 20, x1 - 10, 20, x0 - 15, 760], c + 4); L.r(x1 - 5, 0, 10, 22, K.rojo + 1); }; pata(-1); pata(1);
  for (const [y, h] of [[60, 34], [470, 40]]) { L.r(84, y, 432, h, c + 2); L.r(84, y, 432, 6, c + 4); L.r(84, y + h - 8, 432, 8, c); } for (let k = 0; k < 15; k += 1) L.r(96 + k * 29, 512, 10, 5, K.farol + 2); L.r(84, 508, 432, 3, K.cian + 1); L.r(84, 96, 432, 3, K.magenta + 1); return L.s;
}
const ARCOS = { a_meta: [aMeta, 1400, 1], a_pits: [() => aPits(0), 1310, 1], a_pits3: [() => aPits(1), 1310, 1], a_senal: [aSenal, 1350, 5], a_papel: [aPapel, 1650, 3], a_arcoRoca: [aRoca, 2100, 2], a_neon: [aNeon, 1650, 3], a_torrePuente: [aTorre, 3800, 1] };
for (const k in ARCOS) COSAS[k] = { f: ARCOS[k][0], alto: ARCOS[k][1], v: ARCOS[k][2], arco: true };
for (const k of ['farol', 'espectacular', 'rascacielos', 'hotel', 'casa', 'cabana', 'contenedores', 'grua', 'gradas', 'taller']) COSAS[k].voltea = true; // miran a la ruta: del otro lado van al revés
Object.assign(COSAS, MAS);

const RAZON = 0.76;
// Todos los tamaños de una cosa, del más grande al más chico. esp: volteada (para el otro lado de la ruta), con las letras al derecho.
export function familia(tipo, v, esp) {
  const c = COSAS[tipo]; VOLTEO.si = Boolean(esp); const s = c.f(v % c.v); VOLTEO.si = false;
  if (esp) { for (let y = 0; y < s.h; y += 1) s.d.subarray(y * s.w, (y + 1) * s.w).reverse(); s.ax = s.w - s.ax; if (s.luzX) s.luzX = s.w - s.luzX; }
  if (!c.alto) s.altoMundo = s.h * c.unidad; const l = [s];
  while (l[l.length - 1].h > 6) { const i = l.length, h = Math.max(5, Math.round(l[i - 1].h * RAZON)), q = reducir(l[Math.max(0, i - 2)], Math.max(2, Math.round((s.w * h) / s.h)), h, 0.36, PESOS); if (s.luzX) { q.luzX = (s.luzX * h) / s.h; q.luzY = (s.luzY * h) / s.h; } q.altoMundo = s.altoMundo; l.push(q); }
  return l;
}
export const claveCosa = (tipo, v, esp) => `${tipo}|${v % COSAS[tipo].v}|${esp && COSAS[tipo].voltea ? 1 : 0}`;
export const deTamano = (l, alto) => { let i = 0; while (i < l.length - 1 && l[i + 1].h >= alto * 0.94) i += 1; return l[i]; };
const GUARDA = new Map();
// Una cosa con al menos `alto` pixeles de alto, hecha en el momento (para armar los fondos y para pruebas).
export function cosa(tipo, v, alto, esp = false) { const k = claveCosa(tipo, v, esp); let l = GUARDA.get(k); if (!l) { l = familia(tipo, v, k.endsWith('1')); GUARDA.set(k, l); } return deTamano(l, alto); }
