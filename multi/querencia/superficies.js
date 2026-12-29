// Superficies pintadas por código: qué material es cada pieza y la textura de cada uno.
// Todo sale de una sola textura en capas (una por material): dos canales de relieve, uno de tono y uno de rugosidad.
export const CAPAS = ['liso', 'pasto', 'tierra', 'arena', 'madera', 'piedra', 'hoja', 'teja', 'pared', 'asfalto', 'agua'];
const N = Object.fromEntries(CAPAS.map((c, i) => [c, i]));
export const LADO = 256;
// Cuántas veces se repite la textura por unidad del mundo
const ESCALA = { liso: .8, pasto: .3, tierra: .55, arena: .28, madera: .7, piedra: .7, hoja: .85, teja: .62, pared: .55, asfalto: .35 };
const lista = (t, s) => s.split(' ').map(c => ['#' + c, t]);
const TIPO = new Map([
  ...lista('pasto', '8cc84b 82c045 95cf52 88c34a 7cb944 74b13f 82bd48 6fae3c a8c96a'),
  ...lista('tierra', 'a0703c 87592f 7a4a2a 6a3e22 7f4d2c 6b5a3a e6c88e d9b878'),
  ...lista('arena', 'f1dfae e9d39c e2c98e c9ad74 e8d7a8 c9b58a'),
  ...lista('madera', 'a8743f 8a5c30 b6814a b0855a c9a27a 5a3b22 6b4426 7a5a3a 8a7a60'),
  ...lista('piedra', 'd4cbb8 b9ae99 9aa3a8 b4bcc0 b4a88e d9cbb0 cdbd9e cfc6b5 7d9a74 8a9a84 a8543c b86b4b 9a5538'),
  ...lista('hoja', '4fa33a 3f8f30 62b544 2f7d4a 358a52 8fd16a 6fbf4e 2f7d32 9fb85a 8fbd45 6aa83a f2c14e e0a93a'),
  ...lista('asfalto', '5f5b57 67625d'),
]);
// Techos y paredes solo cuentan en piezas grandes: los mismos colores salen en ropa y adornos
const TECHO = new Set(['#4f86c6', '#6b4b45', '#b5523b', '#3f9b3a', '#c0504a', '#c95a4c', '#ff7aa8']);
const PARED = new Set(['#f6ead2', '#d9534a', '#b8413a', '#f3d9b8', '#fff1c9', '#f3e2c4', '#fdf0dd', '#efe2c8', '#e8b04a', '#a8553f']);
const PLANO = new Set(['pasto', 'tierra', 'arena', 'asfalto']); // el suelo se pinta con las coordenadas del mundo: no hay cortes entre casillas
export function tipoDe(color, grande, extruido) {
  if (typeof color !== 'string') return 'liso';
  if (grande && TECHO.has(color) && (extruido || color === '#c95a4c' || color === '#ff7aa8')) return 'teja';
  if (grande && PARED.has(color)) return 'pared';
  return TIPO.get(color) || 'liso';
}
// Coordenadas de textura de una pieza: `P` ya está en su lugar; `L` son los puntos de la forma sola, con su tamaño real
const sub = (A, i, j) => [A[j] - A[i], A[j + 1] - A[i + 1], A[j + 2] - A[i + 2]];
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const azar = semilla(41); // azar propio: no mueve el del juego
export function coordenadas(P, L, tipo, medidas, salida) {
  const k = ESCALA[tipo] || 1, capa = N[tipo], suelo = PLANO.has(tipo) && medidas[0] + medidas[2] > .97, A = suelo ? P : L;
  const ou = suelo ? 0 : azar() * 7, ov = suelo ? 0 : azar() * 7;
  for (let i = 0; i < P.length; i += 9) {
    let n = cruz(sub(A, i, i + 3), sub(A, i, i + 6)); const l = Math.hypot(...n) || 1; n = n.map(v => v / l);
    // eje horizontal de la cara y el que baja por ella
    let t = Math.abs(n[1]) > .92 ? [1, 0, 0] : [n[2], 0, -n[0]]; const tl = Math.hypot(...t) || 1; t = t.map(v => v / tl); let b = cruz(n, t);
    if (tipo === 'madera') { // la veta corre por el lado largo de la tabla
      const largo = medidas.indexOf(Math.max(...medidas)), e = [0, 0, 0]; e[largo] = 1;
      if (Math.abs(punto(e, b)) > Math.abs(punto(e, t))) [t, b] = [b, t];
    }
    for (let v = 0; v < 9; v += 3) { const p = [A[i + v], A[i + v + 1], A[i + v + 2]]; salida.push(punto(p, t) * k + ou, punto(p, b) * k + ov, capa); }
  }
}

/* ---------- El pincel ---------- */
const R = LADO, W = v => ((v % R) + R) % R;
export function semilla(s) { return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// Ruido de valor que se repite sin corte; `cx` y `cy` son las celdas en cada eje
function ruido(az, cx, cy = cx) {
  const g = new Float32Array(cx * cy); for (let i = 0; i < g.length; i++) g[i] = az();
  const out = new Float32Array(R * R), sx = new Float32Array(R), ix = new Int16Array(R);
  for (let x = 0; x < R; x++) { const u = x / R * cx, i = Math.floor(u), f = u - i; ix[x] = i; sx[x] = f * f * (3 - 2 * f); }
  for (let y = 0; y < R; y++) {
    const v = y / R * cy, j = Math.floor(v), f = v - j, sy = f * f * (3 - 2 * f), a = j * cx, b = ((j + 1) % cy) * cx;
    for (let x = 0; x < R; x++) { const i = ix[x], i2 = (i + 1) % cx, s = sx[x], p = g[a + i] + (g[a + i2] - g[a + i]) * s, q = g[b + i] + (g[b + i2] - g[b + i]) * s; out[y * R + x] = p + (q - p) * sy; }
  }
  return out;
}
function capas(az, c, oct = 4, cy = c) { const o = new Float32Array(R * R); let a = .5, s = 0; for (let k = 0; k < oct; k++) { const r = ruido(az, c << k, cy << k); for (let i = 0; i < o.length; i++) o[i] += r[i] * a; s += a; a *= .5; } for (let i = 0; i < o.length; i++) o[i] /= s; return o; }
// Una pincelada: raya de grosor `g` que se afina en las puntas; sube (o baja) el alto y el tono
function pincelada(h, t, x0, y0, x1, y1, g, dh, dt) {
  const mx = Math.min(x0, x1) - g, Mx = Math.max(x0, x1) + g, my = Math.min(y0, y1) - g, My = Math.max(y0, y1) + g, dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1;
  for (let y = Math.floor(my); y <= My; y++) for (let x = Math.floor(mx); x <= Mx; x++) {
    const u = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / l2)), d = Math.hypot(x - x0 - dx * u, y - y0 - dy * u), gr = g * (1 - .65 * u);
    if (d >= gr) continue; const k = Math.min(1, (1 - d / gr) * 1.8), i = W(y) * R + W(x); h[i] += (dh - h[i] * .35) * k; t[i] += (dt - t[i] * .5) * k;
  }
}
const lleno = v => new Float32Array(R * R).fill(v);
const PINTA = {
  liso(az) { const h = capas(az, 5, 4), t = lleno(0), r = lleno(.72); for (let k = 0; k < 90; k++) { const x = az() * R, y = az() * R, a = .3 + az() * .5; pincelada(h, t, x, y, x + Math.cos(a) * 44, y + Math.sin(a) * 44, 5 + az() * 5, h[W(y | 0) * R + W(x | 0)] + .06, (az() - .5) * .16); } for (let i = 0; i < t.length; i++) { t[i] += (h[i] - .5) * .12; r[i] += (h[i] - .5) * .2; } return [h, t, r, .8]; },
  pasto(az) {
    const h = capas(az, 4, 4), m = capas(az, 3, 3), t = lleno(0), r = lleno(.86);
    for (let i = 0; i < t.length; i++) t[i] = (m[i] - .5) * .55;
    for (let k = 0; k < 1500; k++) { const x = az() * R, y = az() * R, a = -1.57 + (az() - .5) * 1.5, l = 6 + az() * 9, c = az(); pincelada(h, t, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, 1.5 + az() * 1.3, .45 + c * .5, (c - .45) * .5); }
    for (let i = 0; i < r.length; i++) r[i] = .94 - Math.max(0, t[i]) * .5; return [h, t, r, 1.5];
  },
  tierra(az) {
    const h = capas(az, 6, 5), t = lleno(0), r = lleno(.95); for (let i = 0; i < t.length; i++) t[i] = (h[i] - .5) * .8;
    for (let k = 0; k < 260; k++) { const x = az() * R, y = az() * R, g = 1.6 + az() * 4, c = az(); pincelada(h, t, x, y, x + g * .6, y + g * .3, g, .55 + c * .4, (c - .4) * .4); }
    return [h, t, r, 1.9];
  },
  arena(az) {
    const m = capas(az, 4, 4), g = capas(az, 32, 3), h = lleno(0), t = lleno(0), r = lleno(.9);
    for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) { const i = y * R + x, o = Math.sin((y / R * 9 + m[i] * 1.6) * 6.2832); h[i] = .5 + o * .16 + (g[i] - .5) * .5; t[i] = o * .07 + (g[i] - .5) * .3 + (m[i] - .5) * .22; }
    return [h, t, r, 1.1];
  },
  madera(az) {
    const m = capas(az, 2, 4, 5), f = capas(az, 3, 4, 40), h = lleno(0), t = lleno(0), r = lleno(.74), nudos = Array.from({ length: 5 }, () => [az() * R, az() * R]);
    for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) {
      const i = y * R + x; let c = 0; for (const [nx, ny] of nudos) { const dx = (W(x - nx + R / 2) - R / 2) / 26, dy = (W(y - ny + R / 2) - R / 2) / 11; c += Math.exp(-(dx * dx + dy * dy)) * 1.6; }
      const v = Math.abs(((y / R * 8 + m[i] * 1.5 + c) % 1) - .5) * 2, raya = Math.max(0, 1 - v * 5); // línea de tinta entre vetas
      h[i] = .6 - raya * .4 + (f[i] - .5) * .35; t[i] = -raya * .42 + (f[i] - .5) * .5 + (m[i] - .5) * .3 - Math.max(0, c - 1.2) * .5; r[i] = .66 + raya * .25;
    }
    return [h, t, r, 1.3];
  },
  piedra(az) {
    const h = capas(az, 5, 5), t = lleno(0), r = lleno(.82); for (let i = 0; i < t.length; i++) { const e = Math.abs(h[i] - .5); t[i] = (Math.round(h[i] * 7) / 7 - .5) * .75 - Math.max(0, .02 - e) * 12; h[i] = h[i] * .8 + Math.round(h[i] * 7) / 7 * .4; r[i] = .72 + (h[i] - .5) * .3; } return [h, t, r, 1.8];
  },
  hoja(az) {
    const h = capas(az, 4, 3), t = lleno(0), r = lleno(.55); for (let i = 0; i < t.length; i++) { h[i] *= .4; t[i] = -.16; }
    for (let k = 0; k < 420; k++) { const x = az() * R, y = az() * R, a = az() * 6.28, l = 9 + az() * 11, c = az(); pincelada(h, t, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, 5 + az() * 3.5, .35 + c * .6, (c - .42) * .62); }
    for (let i = 0; i < r.length; i++) r[i] = .6 - Math.max(0, t[i]) * .4; return [h, t, r, 1.9];
  },
  teja(az) {
    const h = lleno(0), t = lleno(0), r = lleno(.7), f = capas(az, 8, 4), filas = 8, cols = 6, tono = Array.from({ length: filas * cols }, () => az());
    for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) {
      const i = y * R + x, v = y / R * filas, j = Math.floor(v), fy = v - j, u = x / R * cols + (j % 2) * .5 + (f[i] - .5) * .1, c = Math.floor(u), fx = u - c, borde = Math.min(fx, 1 - fx), s = tono[j * cols + ((c % cols) + cols) % cols];
      const tinta = Math.max(0, 1 - borde * 16) * .7 + Math.max(0, 1 - fy * 9); h[i] = .25 + (1 - fy) * .55 - Math.min(1, tinta) * .5 + (f[i] - .5) * .2; t[i] = (s - .5) * .42 - Math.min(1, tinta) * .4 + (f[i] - .5) * .3; r[i] = .62 + Math.min(1, tinta) * .3;
    }
    return [h, t, r, 1.7];
  },
  pared(az) {
    const h = capas(az, 4, 4), t = lleno(0), r = lleno(.84), f = capas(az, 3, 4, 24);
    for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) { const i = y * R + x, v = y / R * 6, fy = v - Math.floor(v), tinta = Math.max(0, 1 - Math.min(fy, 1 - fy) * 22); t[i] = (h[i] - .5) * .2 + (f[i] - .5) * .24 - tinta * .24; h[i] = .5 + (f[i] - .5) * .3 - tinta * .35; }
    return [h, t, r, 1];
  },
  asfalto(az) { const g = capas(az, 64, 2), m = capas(az, 4, 4), h = lleno(0), t = lleno(0), r = lleno(0); for (let i = 0; i < h.length; i++) { h[i] = g[i]; t[i] = (g[i] - .5) * .55 + (m[i] - .5) * .5; r[i] = .78 + (m[i] - .5) * .6; } return [h, t, r, 1]; },
  agua(az) { const a = capas(az, 5, 4), b = capas(az, 7, 3), h = lleno(0), t = lleno(0); for (let i = 0; i < h.length; i++) { h[i] = 1 - Math.abs(a[i] - .5) * 2.4 + b[i] * .5; t[i] = Math.max(0, .11 - Math.abs(a[i] - .5)) * 9 - .5; } return [h, t, lleno(.1), 3]; },
};
export function pintarCapas() { // [relieve x, relieve y, tono, rugosidad] por punto; una capa tras otra
  const D = new Uint8Array(R * R * 4 * CAPAS.length), oct = v => Math.max(0, Math.min(255, Math.round(v * 255)));
  CAPAS.forEach((c, n) => {
    const [h, t, r, fuerza] = PINTA[c](semilla(977 + n * 131)); let o = n * R * R * 4, media = 0; for (const v of t) media += v; media /= t.length;
    for (let y = 0; y < R; y++) for (let x = 0; x < R; x++, o += 4) {
      const i = y * R + x, dx = (h[y * R + W(x + 1)] - h[y * R + W(x - 1)]) * fuerza, dy = (h[W(y + 1) * R + x] - h[W(y - 1) * R + x]) * fuerza;
      D[o] = oct(.5 - dx * .5); D[o + 1] = oct(.5 - dy * .5); D[o + 2] = oct(.5 + (t[i] - (c === 'agua' ? 0 : media)) * .5); D[o + 3] = oct(r[i]);
    }
  });
  return D;
}
