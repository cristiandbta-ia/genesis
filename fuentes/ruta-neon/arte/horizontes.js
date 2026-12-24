// Persever Z · horizontes del SALAR, el VOLCÁN y la FERIA, y lo que pasa en su cielo: Vía Láctea, erupción, farolillos y fuegos artificiales.
import * as M from './marco.js';
import { TRAMA, azarFijo, mod, rgb, luz, brilla, sprite, limite } from './marco.js';
import { K } from './colores.js';
import { cosa } from './cosas.js';
import { tira, monte, ruido, fino } from './cielos.js';

const tr = (x, y) => (TRAMA[((y & 3) << 2) | (x & 3)] - 7.5) / 16;
// Volcán o nevado: cara de luz a la izquierda, sombra a la derecha y nieve arriba. boca: ancho del cráter (0 = punta)
function cono(L, S, cx, an, alto, { c = K.torreB, n = 4, nieve = 0, exp = 1.5, boca = 0, veta = 1 } = {}) {
  for (let x = -an; x <= an; x += 1) {
    const u = Math.max(0, (Math.abs(x) - boca) / (an - boca)), h = alto * (1 - u) ** exp - (boca && Math.abs(x) < boca ? alto * 0.035 * (1 - (x / boca) ** 2) : 0);
    for (let y = Math.max(0, Math.round(L.h - h)); y < L.h; y += 1) {
      const q = (L.h - y) / alto, surco = Math.sin(((x * 0.16) / S) * (1.4 - q * 0.7) + Math.sin(q * 9) * 0.8) * 0.16 * veta, t = (x < 0 ? 0.74 - u * 0.1 : 0.32 + u * 0.12) + surco + tr(cx + x, y) * 0.34;
      const nv = nieve && q > 1 - nieve + 0.09 * Math.sin((x * 0.13) / S + 1) + 0.05 * Math.sin((x * 0.37) / S) + (x > 0 ? 0.05 : 0); L.p(cx + x, y, nv ? K.nieve + limite(Math.floor(t * 3), 0, 2) : c + limite(Math.floor(t * n), 0, n - 1));
    }
  }
}
export const CUMBRE = { x: 0.42, alto: 118 }; // dónde está la boca del volcán en su tira (fracción del ancho y altura)
export const HACER2 = {
  andes() { const L = tira(112), r = azarFijo(307), S = fino(); monte(L, r, 20, 40, K.lila, 3, 2.6, 13); for (const [x, an, al, nv] of [[0.12, 130, 74, 0.34], [0.3, 200, 104, 0.4], [0.47, 120, 66, 0.3], [0.66, 170, 90, 0.38], [0.86, 210, 82, 0.34]]) cono(L, S, x * L.w, an * S, al * S, { c: K.lila, n: 3, nieve: nv, exp: 1.35 }); monte(L, r, 5, 22, K.oxido + 1, 4, 3.2, 9); return L.s; },
  cardones() { const L = tira(74), r = azarFijo(331), S = fino(), alt = monte(L, r, 10, 26, K.oxido, 5, 3.6, 5); for (let k = 0; k < 64; k += 1) { const x = r() * L.w, h = (12 + r() * 24) * S, s = cosa('cardon', Math.floor(r() * 5), 60 * S); L.pega(s, x, L.h - alt(x) - h + 4 * S, (h * s.w) / s.h, h); } return L.s; },
  vagones() { const L = tira(56), r = azarFijo(347), S = fino(); monte(L, r, 6, 12, K.arena, 3, 2.4, 6); for (let x = 0; x < L.w - 60 * S;) { const t = r() < 0.22 ? 'locomotora' : 'vagon', s = cosa(t, Math.floor(r() * 6), 60 * S), h = (20 + r() * 12) * S, w = (h * s.w) / s.h; L.pega(s, x, L.h - h - 1, w, h); x += w * (r() < 0.6 ? 1 : 1.7) + r() * 26 * S; } return L.s; },
  erupcion() {
    const L = tira(232), r = azarFijo(359), S = fino(), cx = CUMBRE.x * L.w, alto = CUMBRE.alto * S, an = 236 * S, boca = 21 * S, cy = L.h - alto;
    // columna de humo: bolas que suben, se abren y se van con el viento; abajo las alumbra la lava
    for (let k = 0; k < 74; k += 1) { const u = k / 74, y = cy - u * 112 * S, x = cx + (u ** 1.5 * 150 + (r() - 0.5) * 34 * (0.3 + u)) * S, g = (11 + u * 27 + r() * 9) * S; for (let j = -g; j <= g; j += 1) for (let i = -g * 1.25; i <= g * 1.25; i += 1) { const d = (i / 1.25) ** 2 + j * j; if (d > g * g) continue; const q = (j / g) * 0.55 - (i / g) * 0.25 + 0.5 + tr(Math.round(x + i), Math.round(y + j)) * 0.5, calor = Math.max(0, 1 - u * 2.6); if (y + j < 1 || (u > 0.55 && tr(Math.round(x + i), Math.round(y + j)) + 0.5 > (1 - u) * 2.1 * (1.2 - d / g / g))) continue; L.p(x + i, y + j, q > 0.86 - calor * 0.34 ? (calor > 0.24 ? K.lava + (q > 1.02 - calor * 0.2 ? 1 : 0) : K.basalto + 4) : K.basalto + limite(Math.floor(1 + q * 3.4), 1, 4)); } }
    monte(L, r, 14, 30, K.basalto, 4, 3, 11); cono(L, S, cx, an, alto, { c: K.basalto, n: 5, exp: 1.62, boca });
    // ríos de lava que bajan por las faldas y se ramifican
    const rio = (x, y, g, l, d) => { for (let k = 0; k < l && y < L.h; k += 1) { for (let q = -g; q <= g; q += 1) if (L.lee(mod(Math.round(x + q), L.w), y)) L.p(x + q, y, K.lava + (Math.abs(q) < g * 0.5 ? 2 : 1)); x += d * (0.5 + (y - cy) / alto) + Math.sin(y * 0.16 / S + d * 9) * 0.7; y += 1; if (r() < 0.012 && g > 0.8) rio(x, y, g * 0.7, l - k, d + (r() - 0.5) * 1.5); } };
    for (const [ox, d, g, l] of [[-0.55, -0.72, 1.7, 1], [0.05, 0.05, 2.3, 1], [0.6, 0.86, 1.5, 0.9], [-0.2, -0.3, 1.2, 0.62], [0.3, 0.42, 1.1, 0.7]]) rio(cx + ox * boca, Math.round(cy + 1 * S), g * S, alto * l, d);
    for (let x = -boca; x <= boca; x += 1) for (let j = 0; j < 4 * S; j += 1) L.p(cx + x, cy + alto * 0.035 * (1 - (x / boca) ** 2) - j, K.lava + (j < 2 * S ? 3 : 2)); return L.s;
  },
  sierraN() { const L = tira(62), r = azarFijo(373), S = fino(), alt = monte(L, r, 6, 50, K.basalto, 3, 2.4, 17); for (let k = 0; k < 34; k += 1) { let x = r() * L.w, y = L.h - alt(x) * (0.2 + r() * 0.5); for (let q = 0; q < 16 * S; q += 1) { if (L.lee(mod(Math.round(x), L.w), y)) L.p(x, y, K.lava + (q % 5 < 3 ? 1 : 0)); x += (r() - 0.5) * 2; y += 1; } } return L.s; },
  cerros() { // cerros morados, sembradíos de flor y caseríos con luz
    const L = tira(92), r = azarFijo(389), S = fino(); monte(L, r, 26, 56, K.lila, 3, 2.3, 6); const alt = monte(L, r, 8, 34, K.pino, 5, 3, 5);
    for (let x = 0; x < L.w; x += 1) { const h = alt(x); for (let y = Math.round(L.h - h * 0.86); y < L.h; y += 1) { const v = (L.h - y) / S, f = Math.sin((x / S) * 0.055 + v * 0.2) + Math.sin((x / S) * 0.021); if (f > 0.5 && mod(v + (x / S) * 0.12, 5) < 2.7) L.p(x, y, K.cempa + 1 + ((x + y) & 1)); } }
    for (let k = 0; k < 13; k += 1) { const cx = r() * L.w; for (let q = 0; q < 9; q += 1) { const x = cx + (r() - 0.5) * 60 * S, h = alt(mod(x, L.w)) * (0.35 + r() * 0.5), w = (5 + r() * 4) * S; L.r(x, L.h - h, w, 5 * S, K.crema + 1 + Math.floor(r() * 2)); L.r(x - S * 0.6, L.h - h - 2 * S, w + 1.2 * S, 2 * S, K.teja + 1); L.r(x + 1.6 * S, L.h - h + 1.6 * S, 1.6 * S, 1.8 * S, K.ventana + 2); } } return L.s;
  },
  pueblito() { // pueblo colonial: fachadas de colores, torres y cúpulas
    const L = tira(96), r = azarFijo(401), S = fino(), cs = [K.rosa, K.amarillo, K.turquesa, K.naranja, K.azul, K.lila, K.blanco, K.crema];
    for (const [cx, e] of [[0.2, 1], [0.53, 0.8], [0.84, 0.92]]) { const s = cosa('iglesia', 0, 100 * S), h = 88 * e * S; L.pega(s, cx * L.w, L.h - h, (h * s.w) / s.h, h); }
    for (let fila = 0; fila < 3; fila += 1) for (let x = r() * 10 * S; x < L.w; x += (11 + r() * 7) * S) { const c = cs[Math.floor(r() * 8)], w = (12 + r() * 8) * S, h = (32 - fila * 10 + r() * 14) * S, y = L.h - h; if (fila === 0 && r() < 0.35) continue; L.r(x, y, w, h, c + 1); L.r(x, y, w * 0.76, h, c + 2); L.r(x - S * 0.5, y - S, w + S, 1.6 * S, r() < 0.5 ? K.teja + 2 : c + 3); for (let j = y + 4 * S; j < L.h - 4 * S; j += 8 * S) for (let i = x + 2 * S; i < x + w * 0.76 - 2 * S; i += 5 * S) L.r(i, j, 2.4 * S, 4 * S, r() < 0.62 ? K.ventana + Math.floor(r() * 3) : K.apagada); if (r() < 0.24) { L.r(x + w * 0.3, y - 8 * S, 5 * S, 8 * S, c + 2); L.r(x + w * 0.3 + S, y - 6 * S, 2.6 * S, 4 * S, K.tinta); L.r(x + w * 0.3 - S * 0.5, y - 9.4 * S, 6 * S, 1.8 * S, K.teja + 2); } }
    for (let x = 0; x < L.w; x += 3 * S) { const y = L.h - 40 * S + Math.sin((x / L.w) * Math.PI * 24) ** 2 * 5 * S; L.r(x, y, 2 * S, 2.4 * S, K.ropa + (Math.floor(x / 3 / S) * 4) % 9); } return L.s;
  },
  ruedas() { // la feria de lejos: ruedas, carpas, montaña rusa y focos
    const L = tira(108), r = azarFijo(419), S = fino(), foco = [K.magenta + 1, K.cian + 1, K.oro + 1, K.lima + 1, K.ambar + 1, K.violeta + 1];
    let px = null; for (let x = 0; x < L.w * 0.44; x += 1) { const u = x / S, y = L.h - (34 + 24 * Math.sin(u * 0.045) + 12 * Math.sin(u * 0.11 + 1)) * S; if (px !== null) for (let k = 0; k < 2.4 * S; k += 1) L.p(x + L.w * 0.5, y + k, K.magenta + 1); if (Math.round(x) % Math.round(9 * S) === 0) L.r(x + L.w * 0.5, y, S, L.h - y, K.metal + 2); if (Math.round(x) % Math.round(7 * S) === 0) L.r(x + L.w * 0.5, y - S, 1.6 * S, 1.6 * S, K.farol + 2); px = y; }
    for (const [x, h] of [[0.03, 96], [0.24, 74], [0.62, 104], [0.86, 80]]) { const s = cosa('rueda', 0, 110 * S), al = h * S; L.pega(s, x * L.w, L.h - al, (al * s.w) / s.h, al); }
    for (let x = 0; x < L.w - 20 * S;) { const w = (22 + r() * 18) * S, h = (15 + r() * 13) * S, c = K.ropa + [0, 1, 2, 5, 6, 8][Math.floor(r() * 6)]; for (let k = 0; k < 6; k += 1) L.t([x + w / 2, L.h - h, x + (w * k) / 6, L.h - h * 0.46, x + (w * (k + 1)) / 6, L.h - h * 0.46], k % 2 ? c : K.blancoL + 1); for (let k = 0; k < 6; k += 1) L.r(x + (w * k) / 6, L.h - h * 0.47, w / 6 + 1, h, k % 2 ? c : K.blancoL + 1); L.r(x + w / 2 - S * 0.5, L.h - h - 5 * S, S, 5 * S, K.metal + 3); L.r(x + w / 2, L.h - h - 5 * S, 4 * S, 2.4 * S, foco[Math.floor(r() * 6)]); x += w * (0.9 + r() * 0.4); }
    for (let x = 0; x < L.w; x += 5 * S) L.r(x, L.h - (24 + 5 * Math.sin((x / L.w) * Math.PI * 40)) * S, 1.8 * S, 1.8 * S, foco[Math.floor(x / 5 / S) % 6]); return L.s;
  },
};

// ---------- lo que se mueve en el cielo
let via = null, tablaVia = null, viaQ = -1; M.alCambiar(() => { via = null; });
function hacerVia() { // franja inclinada con nubes de estrellas y vetas oscuras
  const S = M.S, w = Math.round(720 * S), h = Math.round(290 * S), s = sprite(w, h), r = azarFijo(53), f = ruido(r, 9), g = ruido(r, 23), k = ruido(r, 61), v = ruido(r, 17);
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { const u = x / w, eje = h * (0.46 + 0.3 * Math.sin(u * Math.PI * 2 + 0.7)), d = Math.abs(y - eje + (f(u * 2 + y / h) - 0.5) * 46 * S) / (74 * S); if (d > 1) continue; const nube = (1 - d) ** 1.3 * (0.42 + 0.7 * f(u + (y / h) * 0.6) * g(u * 1 + y / h) + 0.3 * k(u + (y / h) * 1.7)), veta = Math.max(0, 1 - Math.abs(y - eje - (v(u) - 0.5) * 50 * S) / (13 * S)) * 0.5 * g(u * 2 + 0.3); s.d[y * w + x] = limite((nube - veta) * 236 + tr(x, y) * 34, 0, 200); }
  for (let q = 0; q < 900; q += 1) { const u = r(), x = Math.floor(u * w), eje = h * (0.46 + 0.3 * Math.sin(u * Math.PI * 2 + 0.7)), y = Math.floor(eje + (r() + r() + r() - 1.5) * 92 * S); if (y >= 0 && y < h) s.d[y * w + x] = 206 + r() * 49; } return s;
}
export function viaLactea(k, corre, horiz) {
  if (!via) via = hacerVia(); const q = Math.round(k * 12); if (q !== viaQ) { viaQ = q; tablaVia = new Uint32Array(256); const P = [[0, 0, 0], [16, 10, 44], [46, 26, 92], [92, 58, 132], [150, 112, 160], [255, 250, 240]], T = [0, 40, 90, 140, 200, 255]; for (let i = 1; i < 256; i += 1) { let j = 0; while (i > T[j + 1]) j += 1; const u = (i - T[j]) / (T[j + 1] - T[j]), c = P[j].map((a, z) => ((a + (P[j + 1][z] - a) * u) * q) / 12); tablaVia[i] = rgb(c[0] | 0, c[1] | 0, c[2] | 0) & 0xffffff; } }
  const w = via.w, x = -Math.floor(mod(corre * 0.9, w)), y = Math.round((horiz - 300 * M.S) * 0.4); brilla(via, x, y, w, via.h, tablaVia); if (x + w < M.W) brilla(via, x + w, y, w, via.h, tablaVia);
}
const LAVA = [rgb(255, 250, 210), rgb(255, 214, 90), rgb(255, 140, 40), rgb(220, 50, 24)];
export function erupcion(x, y, t, k) { // fuente de lava sobre la boca del volcán; cada tanto, un estallido
  const S = M.S, W = M.W; if (x < -90 * S || x > W + 90 * S) return; const golpe = Math.max(0, Math.sin(t * 0.021)) ** 6, f = 0.7 + 0.18 * Math.sin(t * 0.31) + 0.12 * Math.sin(t * 0.83) + golpe * 0.5;
  luz(x, y - 6 * S, 74 * S, rgb(255, 96, 30), 0.62 * f * k); luz(x, y, 26 * S, rgb(255, 200, 90), 0.8 * f * k);
  for (let i = 0; i < 54; i += 1) { const h = Math.imul(i + 11, 0x9e3779b1) >>> 0, a = (h & 255) / 255, b = ((h >>> 8) & 255) / 255, u = mod(t * (0.011 + b * 0.009) + a, 1), vx = (((h >>> 16) & 255) / 255 - 0.5) * 58 * S * (1 + golpe), al = (30 + b * 34) * S * (0.8 + golpe * 0.9), X = x + vx * u, Y = y - al * 4 * u * (1 - u) * (1 - 0.18 * u) + u * u * 8 * S; if (Y > y + 5 * S && u > 0.5) continue; const g = Math.max(1, Math.round((u < 0.5 ? 1.9 : 1.3) * S)); M.rect(X, Y, g, g, LAVA[Math.min(3, Math.floor(u * 4.4))]); }
}
const PAPEL = [[255, 226, 140], [255, 170, 70], [226, 90, 40]].map((c) => rgb(c[0], c[1], c[2]));
export function farolillos(k, t, corre, horiz) { // globos de papel con luz que suben despacio
  const S = M.S, W = M.W, an = W * 1.7; for (let i = 0; i < 30; i += 1) { const h = Math.imul(i + 3, 0x9e3779b1) >>> 0, a = (h & 1023) / 1023, b = ((h >>> 10) & 1023) / 1023; if (((h >>> 20) & 255) / 255 > k) continue; const lejos = 0.45 + b * 0.75, y = horiz - (24 + mod(a * 270 + t * 0.085 * lejos, 270)) * S, x = mod(a * 7919 * S + Math.sin(t * 0.012 + i) * 9 * S - corre * (0.9 + 0.12 * lejos), an) - W * 0.3, w = Math.max(2, Math.round(6.4 * lejos * S)), al = Math.round(w * 1.35); if (x < -20 || x > W + 20 || y < -20) continue; luz(x, y, w * 2.9, rgb(255, 150, 50), 0.42 + 0.08 * Math.sin(t * 0.1 + i)); M.rect(x - w / 2, y - al / 2, w, al, PAPEL[1]); M.rect(x - w * 0.36, y - al / 2 - 1, w * 0.72, 1, PAPEL[2]); M.rect(x - w * 0.28, y - al * 0.1, w * 0.56, al * 0.5, PAPEL[0]); M.rect(x - w / 2, y + al / 2, w, Math.max(1, Math.round(0.8 * S)), PAPEL[2]); }
}
const COHETE = [[255, 90, 180], [90, 230, 255], [255, 210, 80], [150, 255, 130], [190, 130, 255], [255, 140, 70]].map((c) => rgb(c[0], c[1], c[2]));
export function fuegos(k, t, corre, horiz) { // fuegos artificiales sobre el horizonte
  const S = M.S, W = M.W; for (let i = 0; i < 6; i += 1) {
    const v = t / (78 + i * 7) + i * 0.37, n = Math.floor(v), u = v - n, h = Math.imul(n * 31 + i * 977 + 5, 0x9e3779b1) >>> 0; if (((h >>> 24) & 255) / 255 > k) continue;
    const x = mod(((h & 1023) / 1023) * W * 1.3 - corre * 0.9, W * 1.3) - W * 0.15, y = horiz - (110 + ((h >>> 10) & 255) * 0.55) * S, c = COHETE[(h >>> 18) % 6], R = (34 + ((h >>> 14) & 31)) * S;
    if (u < 0.22) { const q = u / 0.22, yy = horiz + (y - horiz) * (1 - (1 - q) ** 2); for (let j = 0; j < 5; j += 1) M.punto(x + Math.sin(yy * 0.1 + j) * S, yy + j * 3 * S, j < 2 ? 0xffd8f4ff : c); continue; }
    const q = (u - 0.22) / 0.78, r = R * (1 - (1 - q) ** 3), ap = 1 - q; if (q < 0.16) luz(x, y, R * 1.5, c, 0.8 * (1 - q / 0.16)); const g = Math.max(1, Math.round((ap > 0.5 ? 1.8 : 1.1) * S));
    for (let j = 0; j < 34; j += 1) { const a = (j / 17) * Math.PI + n, d = r * (j < 17 ? 1 : 0.56), X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d * 0.94 + q * q * 20 * S; if (ap < 0.4 && ((j + Math.floor(t / 3)) & 1)) continue; M.rect(X, Y, g, g, ap > 0.72 ? 0xffffffff : j & 1 ? c : COHETE[((h >>> 18) + 1) % 6]); if (ap > 0.3) M.punto(X - Math.cos(a) * 3 * S, Y - Math.sin(a) * 3 * S, c); }
  }
}
