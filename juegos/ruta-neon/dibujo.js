// Ruta Neón · dibujo y sonido. Solo navegador; no cambia la partida.
// Mismo arte que el fondo de carrera del motor de video de Genesis: pixel art a baja resolución (180×320, ×2),
// cielo en bandas tramadas, sol con franjas, ciudad con ventanas, zonas (torres, puerto, puente, barrio, sierra, desierto),
// bordillos con brillo, deportivos vistos de atrás, fuego de turbo, humo y HUD en cajas.
import { ANCHO, ALTO, xCarril } from './sim.js';
import { MAPAS, AUTOS, curvaEn, zonaEn, rumboEn, largoMapa } from './datos.js';
import { musica } from '../../comun/musica.js';

const BW = 180, BH = 320, HOR = 150, ZK = 18000, PJ = 150; // lienzo bajo, horizonte, profundidad y distancia del jugador a la cámara
const SEG = 320, ESC = 0.00088; // largo de una franja de ruta y escala lateral
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const rgb = (a) => `rgb(${a[0] | 0},${a[1] | 0},${a[2] | 0})`;
const mez = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const som = (a, k) => a.map((v) => Math.max(0, Math.min(255, v * k)));
function rnd(s) { let x = (s >>> 0) || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
const lienzo = (w, h) => (typeof document === 'undefined' ? null : Object.assign(document.createElement('canvas'), { width: w, height: h }));

// ---------- cielos y escenarios (colores del motor de video)
const CIELOS = {
  atardecer: { bandas: [[24, 8, 56], [44, 12, 78], [78, 18, 98], [122, 26, 112], [176, 40, 122], [230, 64, 120], [255, 108, 96], [255, 156, 88], [255, 198, 110]],
    estrellas: 26, sol: { y: 128, r: 30, c0: [255, 232, 96], c1: [255, 52, 140], franjas: true } },
  amanecer: { bandas: [[34, 60, 110], [70, 90, 140], [130, 110, 160], [200, 130, 170], [240, 150, 160], [255, 176, 150], [255, 200, 150], [255, 224, 170], [255, 240, 200]],
    estrellas: 10, sol: { y: 146, r: 24, c0: [255, 252, 214], c1: [255, 204, 130], halo: true } },
};
const ZONAS = {
  torres: { suelo: [[52, 30, 96], [44, 24, 84]], bordillo: [[255, 255, 255], [255, 60, 160]], asfalto: [[66, 52, 110], [58, 44, 98]], lejos: 'ciudad', cerca: 'ciudad', props: 'torre', luz: [255, 214, 110] },
  puerto: { suelo: [[40, 60, 140], [32, 48, 120]], bordillo: [[255, 255, 255], [60, 230, 255]], asfalto: [[70, 58, 116], [60, 48, 104]], mar: true, lejos: 'ciudad', props: 'grua' },
  puente: { suelo: [[34, 52, 130], [28, 42, 112]], bordillo: [[240, 240, 255], [200, 210, 240]], asfalto: [[64, 60, 108], [56, 52, 96]], mar: true, lejos: 'ciudad', props: 'tirante', baranda: true },
  barrio: { suelo: [[236, 150, 170], [226, 140, 156]], bordillo: [[255, 255, 255], [255, 60, 160]], asfalto: [[76, 58, 118], [66, 50, 106]], lejos: 'ciudad', cerca: 'casas', props: 'palma' },
  sierra: { suelo: [[150, 196, 170], [136, 184, 160]], bordillo: [[255, 255, 255], [255, 150, 130]], asfalto: [[104, 108, 150], [92, 96, 138]], montes: true, props: 'pino' },
  desierto: { suelo: [[232, 176, 120], [222, 164, 110]], bordillo: [[255, 255, 255], [255, 120, 60]], asfalto: [[110, 96, 130], [98, 86, 118]], mesas: true, props: 'cactus' },
};
const RIVALES = [[255, 236, 60], [60, 230, 255], [240, 240, 250], [255, 150, 40], [130, 255, 150], [170, 120, 255], [255, 200, 120], [90, 255, 210]];

// ---------- capas que se dibujan una vez
const cache = {};
function capaCielo(nombre) {
  if (cache['c' + nombre] !== undefined) return cache['c' + nombre];
  const L = lienzo(BW, HOR); cache['c' + nombre] = L; if (!L) return null;
  const g = L.getContext('2d'), S = CIELOS[nombre], b = S.bandas, alto = Math.floor(HOR / (b.length - 1));
  for (let i = 0; i < b.length - 1; i += 1) {
    const y0 = i * alto, y1 = i === b.length - 2 ? HOR : (i + 1) * alto;
    g.fillStyle = rgb(b[i]); g.fillRect(0, y0, BW, y1 - y0);
    g.fillStyle = rgb(b[i + 1]);
    for (let y = y1 - 4; y < y1; y += 1) for (let x = (y & 1) + (y1 - y === 4 ? 2 : 0); x < BW; x += y1 - y === 4 ? 4 : 2) g.fillRect(x, y, 1, 1); // trama
  }
  const r = rnd(nombre.length * 97 + 5); g.fillStyle = '#fff0ff';
  for (let k = 0; k < S.estrellas; k += 1) g.fillRect(Math.floor(r() * BW), Math.floor(r() * 70), 1, 1);
  return L;
}

function edificio(g, b, bx, base, dim, ventanas, conVentana) {
  const c = som(b.c, dim), y0 = base - b.h, sd = Math.max(3, b.w >> 2);
  if (b.kind === 4) { // casa
    g.fillStyle = rgb(c); g.fillRect(bx, y0, b.w, b.h);
    g.fillStyle = rgb(som(c, 0.8)); g.beginPath(); g.moveTo(bx - 1, y0); g.lineTo(bx + b.w / 2, y0 - b.w / 3); g.lineTo(bx + b.w + 1, y0); g.fill();
    if (ventanas) { const r = rnd(b.seed); for (let wx = bx + 2; wx < bx + b.w - 2; wx += 4) { g.fillStyle = r() < 0.45 ? '#ffe678' : rgb(som(c, 0.7)); g.fillRect(wx, y0 + 3, 2, 2); } }
    return;
  }
  g.fillStyle = rgb(c); g.fillRect(bx, y0, b.w, b.h);
  g.fillStyle = rgb(som(c, 0.58)); g.beginPath(); g.moveTo(bx + b.w, y0); g.lineTo(bx + b.w + sd, y0 - sd / 2); g.lineTo(bx + b.w + sd, base - sd / 2); g.lineTo(bx + b.w, base); g.fill();
  g.fillStyle = rgb(som(c, 1.15)); g.beginPath(); g.moveTo(bx, y0); g.lineTo(bx + sd, y0 - sd / 2); g.lineTo(bx + b.w + sd, y0 - sd / 2); g.lineTo(bx + b.w, y0); g.fill();
  if (b.kind === 1) { g.fillStyle = rgb(som(c, 0.92)); g.fillRect(bx + b.w / 6, y0 - 7, (b.w * 2) / 3, 7); }
  if (b.kind === 3) { g.fillStyle = rgb(som(c, 0.9)); g.beginPath(); g.moveTo(bx + b.w / 3, y0); g.lineTo(bx + b.w / 2, y0 - 12); g.lineTo(bx + (2 * b.w) / 3, y0); g.fill(); }
  if (b.kind === 2) { g.fillStyle = '#ff3c3c'; g.fillRect(bx + (b.w >> 1), y0 - 7, 1, 7); }
  if (ventanas && conVentana) {
    const r = rnd(b.seed);
    for (let wy = y0 + 4; wy < base - 3; wy += 5) for (let wx = bx + 2; wx < bx + b.w - 2; wx += 4) {
      const on = r(); g.fillStyle = on < 0.38 ? '#ffe678' : on < 0.5 ? '#3ce6ff' : rgb(som(c, 0.72)); g.fillRect(wx, wy, 2, 2);
    }
    if (b.neon) { g.fillStyle = b.neon; g.fillRect(bx, y0 + 2, b.w, 1); }
  }
}

// Ciudad en dos planos (lejos sin ventanas, cerca con ventanas) sobre una tira de 2 pantallas para el desplazamiento.
function capaCiudad(tipo, cerca) {
  const k = `${tipo}${cerca}`; if (cache[k] !== undefined) return cache[k];
  const L = lienzo(BW * 2, 80); cache[k] = L; if (!L) return null;
  const g = L.getContext('2d'), r = rnd(cerca ? 41 : 17), base = 80;
  const pal = cerca ? [[255, 122, 200], [60, 214, 196], [170, 120, 255], [255, 170, 120], [90, 190, 255]] : [[112, 54, 128], [96, 50, 120], [128, 66, 134]];
  const casas = [[196, 120, 130], [200, 160, 110], [120, 170, 160], [160, 130, 196], [204, 190, 140], [110, 150, 200]];
  for (let x = 0; x < BW * 2 - 12;) {
    const casa = tipo === 'casas';
    const w = casa ? 10 + Math.floor(r() * 6) : (cerca ? 10 : 8) + Math.floor(r() * (cerca ? 12 : 10));
    const h = casa ? 8 + Math.floor(r() * 6) : (cerca ? 16 : 14) + Math.floor(r() * (cerca ? 34 : 26));
    const b = { w, h, c: casa ? casas[Math.floor(r() * casas.length)] : pal[Math.floor(r() * pal.length)], kind: casa ? 4 : Math.floor(r() * 4), seed: Math.floor(r() * 99999), neon: r() < 0.3 ? (r() < 0.5 ? '#ff3ccb' : '#3ce6ff') : null };
    edificio(g, b, x, base, cerca ? 1 : 0.85, true, cerca);
    x += w + 1 + Math.floor(r() * 3);
  }
  return L;
}

// Montes del amanecer y mesas del desierto (perfil con picos, sin seno en la partida: esto es solo dibujo).
function capaMontes(tipo) {
  if (cache['m' + tipo] !== undefined) return cache['m' + tipo];
  const L = lienzo(BW * 2, 70); cache['m' + tipo] = L; if (!L) return null;
  const g = L.getContext('2d');
  if (tipo === 'mesas') {
    const r = rnd(9);
    for (let x = 0; x < BW * 2; x += 40 + Math.floor(r() * 30)) {
      const w = 30 + Math.floor(r() * 30), h = 14 + Math.floor(r() * 24), sl = 5;
      g.fillStyle = '#b4644a'; g.beginPath(); g.moveTo(x, 70); g.lineTo(x + sl, 70 - h); g.lineTo(x + w - sl, 70 - h); g.lineTo(x + w, 70); g.fill();
      g.fillStyle = '#d88a64'; g.fillRect(x + sl, 70 - h, w - 2 * sl, 2);
    }
    return L;
  }
  const capas = [[[158, 124, 176], 62, 40, [[3, 0.2, 1], [7, 1.1, 0.6], [13, 2, 0.3]]], [[96, 112, 156], 70, 24, [[5, 0.7, 1], [11, 1.6, 0.5], [17, 0.3, 0.3]]]];
  for (const [col, base, amp, armonicos] of capas) {
    const tot = armonicos.reduce((s, a) => s + a[2], 0);
    g.fillStyle = rgb(col); g.beginPath(); g.moveTo(0, 70);
    for (let x = 0; x <= BW * 2; x += 2) {
      const xx = (x / (BW * 2)) * 2 * Math.PI;
      const h = armonicos.reduce((s, [k, ph, w]) => s + w * (1 - Math.abs(Math.sin(k * xx * 0.5 + ph))), 0) / tot;
      g.lineTo(x, base - amp * h);
    }
    g.lineTo(BW * 2, 70); g.fill();
  }
  return L;
}

const tira = (g, L, off, y) => { if (!L) return; const o = ((off % L.width) + L.width) % L.width; g.drawImage(L, -o, y); g.drawImage(L, L.width - o, y); };

// ---------- piezas sueltas (pixel art propio)
function sol(g, S, cx, t) {
  if (S.halo) for (const [hr, a] of [[S.r + 10, 0.12], [S.r + 5, 0.24]]) { g.fillStyle = `rgba(${S.c0.join(',')},${a})`; g.beginPath(); g.arc(cx, S.y, hr, Math.PI, 0); g.fill(); }
  for (let y = S.y - S.r; y <= S.y; y += 1) {
    if (S.franjas && y > S.y - 18 && (y + Math.floor(t / 6)) % 6 < 1 + Math.floor((y - (S.y - 18)) / 6)) continue;
    const dx = Math.floor(Math.sqrt(Math.max(0, S.r * S.r - (y - S.y) * (y - S.y))));
    g.fillStyle = rgb(mez(S.c0, S.c1, (y - (S.y - S.r)) / S.r)); g.fillRect(cx - dx, y, dx * 2, 1);
  }
}

function auto(g, cx, by, s, cuerpo, paso, inclina, freno) {
  const u = s / 100, F = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(cx + x * u), Math.round(by + y * u), Math.max(1, Math.round(w * u)), Math.max(1, Math.round(h * u))); };
  const P = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y, l], i) => g[i ? 'lineTo' : 'moveTo'](cx + (x + (l ? inclina : 0)) * u, by + y * u)); g.fill(); };
  const osc = '#1c1230', cl = rgb(som(cuerpo, 1.3));
  F(-56, -4, 112, 8, 'rgba(24,14,40,0.8)');
  for (const sx of [-1, 1]) { F(sx * 46 - 8, -24, 16, 23, '#16161e'); F(sx * 46 - 8, -24, 2, 23, '#46465a'); }
  F(-50, -34, 100, 26, rgb(cuerpo)); F(-50, -34, 100, 3, cl);
  P([[-36, -34], [-27, -58, 1], [27, -58, 1], [36, -34]], rgb(som(cuerpo, 0.85)));
  P([[-31, -36], [-24, -55, 1], [24, -55, 1], [31, -36]], '#344c8c');
  P([[-24, -52, 1], [-8, -52, 1], [-16, -38], [-28, -38]], '#6e8cd2');
  F(-47, -52, 94, 6, osc); for (const sx of [-1, 1]) F(sx * 36 - 3, -46, 6, 12, osc);
  const luz = freno ? '#ffc8c8' : (Math.floor(paso / 10) % 7 ? '#ff1e32' : '#be1e32');
  for (const sx of [-1, 1]) { if (freno) F(sx * 38 - 14, -31, 28, 15, '#ff4646'); F(sx * 38 - 11, -28, 22, 10, luz); F(sx * 38 - 11, -28, 22, 2, '#ff8c96'); }
  F(-13, -24, 26, 12, '#f0f0fa'); if (u > 0.4) F(-9, -20, 18, 4, '#3c3c82');
  F(-50, -9, 100, 7, osc); for (const sx of [-1, 1]) F(sx * 18 - 4, -6, 8, 4, '#78788c');
}

function fuego(g, cx, by, s, paso, k) {
  const u = s / 100, r = rnd(paso * 31 + 7);
  for (const sx of [-1, 1]) {
    const x = cx + sx * 18 * u, y0 = by - 2 * u, L = 60 * u * k * (0.8 + 0.3 * r()), j = (r() * 4 - 2) * u;
    for (const [w, ln, c] of [[9, 1, '#ff4614'], [6.6, 0.8, '#ffa024'], [4.2, 0.58, '#ffe882'], [2.2, 0.36, '#ffffec']]) {
      const ww = w * u, l = L * ln; g.fillStyle = c; g.beginPath();
      g.moveTo(x - ww, y0); g.lineTo(x + ww, y0); g.lineTo(x + ww * 1.2, y0 + l * 0.3); g.lineTo(x + j, y0 + l); g.lineTo(x - ww * 1.2, y0 + l * 0.3); g.fill();
    }
    g.fillStyle = '#ffdc5a'; for (let i = 0; i < 4; i += 1) g.fillRect(x + (r() * 36 - 18) * u, y0 + L * (0.4 + r()), 1, 1);
  }
}

function humo(g, cx, by, s, paso, fuerte) {
  const u = s / 100, n = fuerte ? 8 : 5;
  for (let k = 0; k < n; k += 1) {
    const edad = ((paso / 40) + k / n) % 1, x = cx + ((k % 3) - 1) * 16 * u + Math.sin(paso / 12 + k * 2.1) * 5 * u;
    const y = by - 30 * u - edad * 70 * u, r = (3 + 11 * edad) * u;
    g.fillStyle = rgb(mez(fuerte ? [30, 28, 40] : [58, 56, 72], fuerte ? [120, 118, 138] : [170, 168, 188], edad)); g.fillRect(x - r, y - r * 0.8, r * 2, r * 1.6);
  }
}

function prop(g, tipo, x, y, s, lado, paso) {
  if (s < 3) return;
  const R = (xx, yy, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(xx), Math.round(yy), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  if (tipo === 'palma') {
    const tw = Math.max(1, s * 0.07);
    for (let i = 0; i < 6; i += 1) R(x + 0.04 * s * i * i * 0.3, y - (s * (i + 1)) / 6, tw, s / 6 + 1, i % 2 ? '#784a28' : '#603a1e');
    const tx = x + 0.04 * s * 7.5, ty = y - s;
    for (const [dx, dy, c] of [[-1, 0.25, '#127846'], [-0.7, -0.1, '#1caa64'], [-0.2, -0.3, '#127846'], [0.3, -0.3, '#1caa64'], [0.7, -0.1, '#127846'], [1, 0.25, '#1caa64']]) {
      g.fillStyle = c; g.beginPath(); g.moveTo(tx, ty); g.lineTo(tx + dx * s * 0.42, ty + dy * s * 0.4); g.lineTo(tx + dx * s * 0.2, ty + dy * s * 0.1 - s * 0.05); g.fill();
    }
  } else if (tipo === 'farol' || tipo === 'grua') {
    if (tipo === 'grua') {
      const h = s * 2.2, w = s * 0.08;
      R(x - w, y - h, w * 2, h, '#46407a'); R(x - lado * s * 0.9, y - h, s * 1.4, Math.max(1, s * 0.07), '#c8783c');
      R(x - lado * s * 0.7, y - h + s * 0.07, 1, s * 0.6, '#787896'); R(x - lado * s * 0.7 - s * 0.15, y - h + s * 0.66, s * 0.3, s * 0.18, '#ffb43c');
      if (Math.floor(paso / 30) % 2) R(x - 1, y - h - 2, 2, 2, '#ff3c3c');
      // contenedores al pie
      const cs = ['#2e64c8', '#c83c3c', '#3cb464', '#ffb43c'];
      for (let k = 0; k < 3; k += 1) R(x + lado * s * 0.2 - s * 0.4, y - s * 0.22 * (k + 1), s * 0.8, s * 0.2, cs[(Math.floor(x) + k) & 3]);
      return;
    }
  } else if (tipo === 'torre') {
    const bw = s * 0.55, bh = s * 2.6, c = [70, 40, 130], r = rnd(Math.floor(s * 7 + lado * 3));
    R(x - bw, y - bh, bw * 2, bh, rgb(c)); R(x - bw, y - bh, bw * 2, Math.max(1, s * 0.04), rgb(som(c, 1.4)));
    R(lado < 0 ? x + bw : x - bw - s * 0.18, y - bh + s * 0.1, s * 0.18, bh - s * 0.1, rgb(som(c, 0.55)));
    const st = Math.max(3, Math.floor(s * 0.14));
    for (let wy = y - bh + st; wy < y - st; wy += st) for (let wx = x - bw + st * 0.5; wx < x + bw - st * 0.5; wx += st) { const on = r(); R(wx, wy, st / 3, st / 3, on < 0.4 ? '#ffda78' : on < 0.52 ? '#78dcff' : rgb(som(c, 0.72))); }
    R(x - bw, y - bh * 0.62, bw * 2, Math.max(1, s * 0.03), lado < 0 ? '#ff3ccb' : '#3ce6ff');
    return;
  } else if (tipo === 'pino') {
    R(x - s * 0.04, y - s * 0.25, s * 0.08, s * 0.25, '#5a3a24');
    for (let k = 0; k < 3; k += 1) { g.fillStyle = k % 2 ? '#2e8a5a' : '#226c48'; g.beginPath(); g.moveTo(x, y - s * (0.55 + k * 0.22)); g.lineTo(x - s * (0.3 - k * 0.06), y - s * (0.2 + k * 0.22)); g.lineTo(x + s * (0.3 - k * 0.06), y - s * (0.2 + k * 0.22)); g.fill(); }
    return;
  } else if (tipo === 'cactus') {
    const tw = Math.max(2, s * 0.13);
    R(x - tw / 2, y - s, tw, s, '#2e8a54'); R(x + tw / 4, y - s, tw / 4, s, '#1c6440');
    R(x - tw * 2, y - s * 0.55, tw * 2, tw * 0.7, '#2e8a54'); R(x - tw * 2, y - s * 0.85, tw * 0.7, s * 0.3, '#2e8a54');
    R(x + tw / 2, y - s * 0.4, tw * 1.5, tw * 0.7, '#2e8a54'); R(x + tw * 1.4, y - s * 0.65, tw * 0.7, s * 0.25, '#2e8a54');
    return;
  }
  // farol (también en el barrio, junto a las palmas)
  const top = y - s * 0.95, ax = x - lado * s * 0.24;
  R(x, top, Math.max(1, s * 0.045), s * 0.95, '#4a466c'); R(Math.min(x, ax), top, Math.abs(ax - x), Math.max(1, s * 0.045), '#4a466c');
  R(ax - s * 0.07, top, s * 0.14, Math.max(1, s * 0.04), '#ffd66e');
}

function tirante(g, cx, hw, y, s, paso) {
  if (s < 4) return;
  const xl = cx - hw * 1.3, xr = cx + hw * 1.3, top = y - s * 1.6, w = Math.max(1, s * 0.05);
  g.fillStyle = '#d2d2e6'; g.fillRect(xl - w, top, w * 2, y - top); g.fillRect(xr - w, top, w * 2, y - top); g.fillRect(xl, top, xr - xl, Math.max(1, s * 0.05));
  g.strokeStyle = 'rgba(230,230,250,0.7)'; g.lineWidth = 1; g.beginPath();
  for (let k = 1; k <= 4; k += 1) { g.moveTo(xl, top + k * 3); g.lineTo(xl + (k * hw) / 3, y); g.moveTo(xr, top + k * 3); g.lineTo(xr - (k * hw) / 3, y); } g.stroke();
  if (Math.floor(paso / 20) % 2) { g.fillStyle = '#ff3c3c'; g.fillRect(xl - 1, top - 2, 3, 2); g.fillRect(xr - 1, top - 2, 3, 2); }
}

// ---------- escena completa en el lienzo bajo
const filas = new Float32Array(BH + 1);
function escena(g, e) {
  const M = MAPAS[e.mapa], A = AUTOS[e.auto], CI = CIELOS[M.cielo], Z = ZONAS[zonaEn(M, e.dist + 4000)];
  const rumbo = rumboEn(M, e.dist) / 4000; // mueve sol y ciudad en las curvas
  const cielo = capaCielo(M.cielo);
  if (cielo) g.drawImage(cielo, 0, 0); else { g.fillStyle = rgb(CI.bandas[0]); g.fillRect(0, 0, BW, HOR); }
  const sx = ((BW / 2 - rumbo * 0.8) % (BW * 2) + BW * 3) % (BW * 2) - BW / 2;
  sol(g, CI.sol, sx, e.paso);

  // horizonte de la zona
  if (Z.mar) {
    for (let y = HOR - 10; y < HOR; y += 1) { g.fillStyle = rgb(mez([40, 60, 140], [20, 28, 90], (y - HOR + 10) / 10)); g.fillRect(0, y, BW, 1); }
    g.fillStyle = '#ffbe6e'; for (let k = 0; k < 5; k += 1) { const w = 14 - k * 3 + ((e.paso >> 3) + k) % 3; g.fillRect(sx - w, HOR - 9 + k * 2, w * 2, 1); }
  }
  if (Z.montes) tira(g, capaMontes('montes'), rumbo * 1.2, HOR - 70);
  if (Z.mesas) tira(g, capaMontes('mesas'), rumbo * 1.2, HOR - 70);
  if (Z.lejos) tira(g, capaCiudad('ciudad', false), rumbo * 1.4, HOR - (Z.mar ? 88 : 82));
  g.fillStyle = 'rgba(30,16,70,0.55)'; g.fillRect(0, HOR - 5, BW, 5);
  if (Z.cerca) tira(g, capaCiudad(Z.cerca, true), rumbo * 2.2, HOR - 79);

  // ruta: cada fila es una franja; la curva se acumula hacia el horizonte
  const camX = e.x * 0.6; let dx = 0, xw = 0, zprev = ZK / (BH - HOR);
  for (let y = BH; y > HOR; y -= 1) {
    const z = ZK / (y - HOR), dz = z - zprev; zprev = z;
    dx += curvaEn(M, e.dist + z) * dz * 1.7e-5; xw += dx * dz; filas[y] = xw;
    const p = (y - HOR) * ESC, cx = BW / 2 + (xw - camX) * p, hw = 1000 * p;
    const zr = zonaEn(M, e.dist + z), ZZ = ZONAS[zr], par = Math.floor((e.dist + z) / SEG) & 1;
    g.fillStyle = rgb(ZZ.suelo[par]); g.fillRect(0, y, BW, 1);
    g.fillStyle = rgb(ZZ.bordillo[par]); g.fillRect(cx - hw * 1.12, y, hw * 2.24, 1);
    g.fillStyle = rgb(ZZ.asfalto[par]); g.fillRect(cx - hw, y, hw * 2, 1);
    g.fillStyle = 'rgba(200,190,230,0.9)'; g.fillRect(cx - hw * 0.9, y, Math.max(1, hw * 0.025), 1); g.fillRect(cx + hw * 0.875, y, Math.max(1, hw * 0.025), 1);
    if (par) { g.fillStyle = '#ffdc3c'; g.fillRect(cx - hw * 0.28 - hw * 0.02, y, Math.max(1, hw * 0.04), 1); g.fillRect(cx + hw * 0.28 - hw * 0.02, y, Math.max(1, hw * 0.04), 1); }
    if (ZZ.baranda) { const alto = 1 + p * 26; g.fillStyle = par ? '#b0aace' : '#827ca6'; g.fillRect(cx - hw * 1.12 - 1, y - alto, Math.max(1, p * 3), alto); g.fillRect(cx + hw * 1.12, y - alto, Math.max(1, p * 3), alto); }
  }
  // brillo de los bordillos (como el neón del video)
  g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,60,160,0.10)';
  for (let y = HOR + 20; y < BH; y += 2) { const p = (y - HOR) * ESC, cx = BW / 2 + (filas[y] - camX) * p, hw = 1000 * p; g.fillRect(cx - hw * 1.2, y, hw * 0.12, 2); g.fillRect(cx + hw * 1.08, y, hw * 0.12, 2); }
  g.globalCompositeOperation = 'source-over';

  const proy = (lat, zc) => { // zc: distancia a la cámara
    if (zc <= ZK / (BH - HOR)) return null;
    const y = HOR + ZK / zc, yi = Math.max(HOR + 1, Math.min(BH, Math.round(y))), p = (y - HOR) * ESC;
    return { x: BW / 2 + (filas[yi] + lat - camX) * p, y, p };
  };

  // objetos del costado, de lejos a cerca
  const PASO_PROP = 900, items = [];
  for (let k = Math.ceil((e.dist + 40) / PASO_PROP); k * PASO_PROP < e.dist + 9000; k += 1) {
    const d = k * PASO_PROP, zz = ZONAS[zonaEn(M, d)];
    if (zz.props === 'tirante') { if (k % 3 === 0) items.push({ z: d - e.dist, tipo: 'tirante' }); continue; }
    for (const lado of [-1, 1]) {
      const tipo = zz.props === 'palma' ? ((k + (lado > 0 ? 1 : 0)) % 2 ? 'palma' : 'farol') : zz.props;
      items.push({ z: d - e.dist, tipo, lado, lat: lado * (tipo === 'torre' ? 2300 : tipo === 'grua' ? 2000 : 1400) });
    }
  }
  for (const q of e.rivales) items.push({ z: q.z - e.dist + PJ, rival: q });
  items.sort((a, b) => b.z - a.z);
  for (const it of items) {
    if (it.rival) {
      const q = it.rival, P = proy(xCarril(q.c), it.z); if (!P || P.y > BH + 40) continue;
      const s = 560 * P.p;
      auto(g, P.x, P.y, s, q.estado === 2 ? [110, 104, 120] : RIVALES[q.k % RIVALES.length], e.paso + q.k * 13, 0, q.estado === 2);
      if (q.estado === 2) humo(g, P.x, P.y, s, e.paso, true);
    } else if (it.tipo === 'tirante') {
      const P = proy(0, it.z); if (P) tirante(g, P.x, 1000 * P.p, P.y, 1000 * P.p, e.paso);
    } else {
      const P = proy(it.lat, it.z), sp = P ? 1000 * P.p * 0.9 : 0; if (P && sp < (it.tipo === 'grua' || it.tipo === 'torre' ? 48 : 120)) prop(g, it.tipo, P.x, P.y, sp, it.lado, e.paso);
    }
  }

  // jugador
  const yj = HOR + ZK / PJ, pj = (yj - HOR) * ESC, xj = BW / 2 + (e.x - camX) * pj, sj = 560 * pj;
  const inclina = Math.max(-6, Math.min(6, ((e.carril - 1) * 560 - e.x) / 60));
  if (e.turboT > 0) {
    g.strokeStyle = 'rgba(235,248,255,0.5)'; g.lineWidth = 1; g.beginPath(); const r = rnd(e.paso * 3 + 1);
    for (let k = 0; k < 14; k += 1) { const a = 0.2 + r() * 2.7, r0 = 30 + r() * 80, r1 = r0 + 15 + r() * 40; g.moveTo(BW / 2 + Math.cos(a) * r0 * 1.2, HOR + 6 + Math.sin(a) * r0); g.lineTo(BW / 2 + Math.cos(a) * r1 * 1.2, HOR + 6 + Math.sin(a) * r1); }
    g.stroke();
    fuego(g, xj, yj, sj, e.paso, Math.min(1, e.turboT / 40));
  }
  if (e.inv === 0 || (e.paso >> 2) % 2 === 0) auto(g, xj, yj, sj, hex(A.color), e.paso, inclina, e.inv > 60);
  if (e.inv > 0 || (e.vidas === 1 && (e.paso >> 5) % 3 === 0)) humo(g, xj, yj, sj, e.paso, e.inv > 0);
  // viñeta
  g.fillStyle = 'rgba(10,4,22,0.25)'; g.fillRect(0, 0, BW, 6); g.fillRect(0, BH - 4, BW, 4);
}

// ---------- HUD en cajas, a resolución completa (como el video)
function caja(g, x, y, w, h, borde) { g.fillStyle = 'rgba(14,6,30,0.72)'; g.fillRect(x, y, w, h); g.strokeStyle = borde; g.lineWidth = 3; g.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3); }
function letra(g, f, t, x, y, tam, color, al = 'left') { g.font = `${tam}px ${f}`; g.textAlign = al; g.textBaseline = 'top'; g.fillStyle = color; g.fillText(t, x, y); g.textAlign = 'left'; }

function minimapa(g, M, dist, x0, y0, w, h) {
  if (!cache['mapa' + M.id]) { // vuelta del mapa: se integra el rumbo y se cierra el dibujo
    const pts = []; let a = -Math.PI / 2, x = 0, y = 0; const L = largoMapa(M), n = 120;
    for (let i = 0; i <= n; i += 1) { pts.push([x, y]); const d = (i * L) / n; a += (curvaEn(M, d) * (L / n)) / 1e5 + (2 * Math.PI) / n * 0.6; x += Math.cos(a); y += Math.sin(a); }
    const [ex, ey] = pts[n]; pts.forEach((pt, i) => { pt[0] -= (ex * i) / n; pt[1] -= (ey * i) / n; });
    cache['mapa' + M.id] = pts;
  }
  const pts = cache['mapa' + M.id], xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const mnx = Math.min(...xs), mny = Math.min(...ys), sc = Math.min((w - 16) / (Math.max(...xs) - mnx), (h - 16) / (Math.max(...ys) - mny));
  const mp = ([x, y]) => [x0 + 8 + (x - mnx) * sc, y0 + 8 + (y - mny) * sc];
  g.fillStyle = 'rgba(14,6,30,0.6)'; g.fillRect(x0, y0, w, h);
  g.lineJoin = 'round';
  for (const [c, lw] of [['#6e64af', 6], ['#3ce6ff', 2]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...mp(p))); g.closePath(); g.stroke(); }
  const k = Math.floor(((dist % largoMapa(M)) / largoMapa(M)) * (pts.length - 1)), [px, py] = mp(pts[k]);
  g.fillStyle = '#ff3c96'; g.fillRect(px - 4, py - 4, 8, 8); g.strokeStyle = '#fff'; g.lineWidth = 1; g.strokeRect(px - 4, py - 4, 8, 8);
}

function hud(g, e, C, f) {
  const M = MAPAS[e.mapa], A = AUTOS[e.auto];
  // arriba: mapa y auto, vidas
  letra(g, f, `${M.nombre} · ${A.nombre}`, 12, 12, 12, C.suave || '#b9a6d9');
  for (let v = 0; v < 3; v += 1) { g.fillStyle = v < e.vidas ? (C.a1 || '#FF3DCB') : 'rgba(255,255,255,0.15)'; g.fillRect(ANCHO - 26 - v * 22, 12, 14, 14); }
  // abajo izquierda: minimapa y puntos
  minimapa(g, M, e.dist, 8, 500, 96, 70);
  const destello = e.ultimo === 'adelanto';
  caja(g, 8, 576, 124, 56, destello ? '#ffe23c' : (C.a1 || '#FF3DCB'));
  letra(g, f, 'PUNTOS', 18, 582, 11, '#c8bee6');
  letra(g, f, String(e.puntos), 18, 596, 28, destello ? '#ffe23c' : '#fff');
  letra(g, f, `${e.adel} REB.`, 124, 614, 10, '#c8bee6', 'right');
  // abajo derecha: turbo y marcha
  const lleno = e.turbo >= 100 && e.turboT === 0, activo = e.turboT > 0, parpadeo = (e.paso >> 3) % 2 === 0;
  caja(g, 228, 538, 124, 34, activo ? (parpadeo ? '#ff961e' : '#8c78be') : lleno ? '#ff961e' : '#8c78be');
  g.fillStyle = '#ff6e1e'; g.beginPath(); g.moveTo(242, 544); g.lineTo(248, 554); g.lineTo(245, 566); g.lineTo(239, 566); g.lineTo(236, 554); g.fill();
  g.fillStyle = '#ffe25a'; g.fillRect(240, 556, 4, 10);
  if (activo || lleno) letra(g, f, activo ? 'TURBO' : '¡TURBO!', 256, 546, 16, '#ffbe46');
  else { g.fillStyle = '#3a2a5e'; g.fillRect(256, 550, 84, 10); g.fillStyle = C.a2 || '#2EE6E6'; g.fillRect(256, 550, (84 * e.turbo) / 100, 10); }
  const kmh = Math.floor(e.vel * 6.5), marcha = kmh > 3 ? Math.min(6, 1 + Math.floor(kmh / 55)) : 0;
  caja(g, 228, 576, 124, 56, C.a2 || '#2EE6E6');
  letra(g, f, 'MARCHA', 238, 582, 11, '#c8bee6');
  letra(g, f, marcha ? String(marcha) : 'N', 238, 596, 28, '#fff');
  letra(g, f, String(kmh), 270, 598, 16, activo ? '#ffb43c' : (C.a2 || '#2EE6E6'));
  letra(g, f, 'KM/H', 270, 616, 10, '#c8bee6');
  if (e.ultimo === 'choque' || e.inv > 70) letra(g, f, '¡CHOQUE!', ANCHO / 2, 250, 30, '#ff5050', 'center');
}

let bajo = null;
export function dibujar(g, e, C, f) {
  if (bajo === undefined || (bajo === null && typeof document !== 'undefined')) bajo = lienzo(BW, BH);
  if (bajo) {
    const b = bajo.getContext('2d'); escena(b, e);
    g.imageSmoothingEnabled = false; g.drawImage(bajo, 0, 0, ANCHO, ALTO);
  } else { // fuera del navegador (probador): se dibuja directo
    escena(g, e);
  }
  hud(g, e, C, f);
}

// Sonido con el motor de Genesis (comun/musica.js).
export function sonar(e, audio) {
  const M = musica(audio); if (!M || e.paso <= 0) return;
  const paso = e.paso - 1; const PULSO = 30; const numero = Math.floor(paso / PULSO);
  if (paso % PULSO === 0) M.pulso(numero, 120, Math.min(3, Math.floor(e.vel / 14)), e.turboT > 0);
  if (e.ultimo === 'adelanto') M.nota('koto', e.carril * 2, numero, 'bien', (e.carril - 1) * 0.35);
  else if (e.ultimo === 'turbo') M.efecto('moneda', numero);
  else if (e.ultimo === 'choque') M.efecto('fallo', numero);
  else if (e.ultimo === 'fin') M.efecto('fin', numero);
}
