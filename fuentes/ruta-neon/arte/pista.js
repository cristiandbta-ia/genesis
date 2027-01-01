// Persever Z · la ruta en perspectiva, fila por fila: curvas, lomas, asfalto con textura, bordillos, agua que refleja el cielo, luz de los faroles,
// carril de pits, meta y vallas. Lo que cambia con la distancia se mezcla según cuánto cubre cada fila, así de lejos no parpadea.
import * as M from './marco.js';
import { TRAMA, mez32, suma32, rgb, mod, azarFijo, limite } from './marco.js';
import { largoMapa, curvaEn, barrera, formaPits, PIT_IN, PIT_ANCHO } from '../datos.js';
import { PIT_CRUZA, PIT_BOCA, ENTRE_FILAS, ESCALON } from '../sim.js';
import { ZONAS, ALUMBRA, altura, cosasDe } from './escenarios.js';
import { trazosDe } from './letras.js';
import { K } from './colores.js';

// ---------- cámara. PJ: distancia del auto a la cámara; ZK/z = pixeles bajo el horizonte; PZ/z = pixeles por unidad de ancho
export const PJ = 150, PARADA = { hor: 300, ZK: 36000, PZ: 31.68, cuesta: 70 }, ACOSTADA = { hor: 134, ZK: 28200, PZ: 27, cuesta: 40 }; // acostado hay menos alto: horizonte más arriba, cámara más baja y todo un poco más chico
export let CAM = PARADA; M.alCambiar(() => { CAM = M.ACOSTADO ? ACOSTADA : PARADA; });
const PASO = 50, NS = 236, Z0 = 84, RZ = 1.0245, LR = Math.log(RZ);
export const V = { // vista del cuadro actual
  z: new Float64Array(NS), x: new Float64Array(NS), y: new Float64Array(NS), p: new Float64Array(NS), w: new Float64Array(NS), al: new Float64Array(NS), rumbo: new Float64Array(NS), tapa: new Float64Array(NS), n: NS, hor: 0, camX: 0, cam: 0, arriba: 0 };
for (let k = 0; k < NS; k += 1) V.z[k] = Z0 * RZ ** k;
let rz = new Float64Array(M.H + 1), rx = new Float64Array(M.H + 1), rp = new Float64Array(M.H + 1); M.alCambiar(() => { rz = new Float64Array(M.H + 1); rx = new Float64Array(M.H + 1); rp = new Float64Array(M.H + 1); });

// ---------- tablas de cada pista (se calculan una vez)
const TAB = {};
export function tablas(m) {
  if (TAB[m.id]) return TAB[m.id];
  const L = largoMapa(m), n = Math.round(L / PASO), f64 = () => new Float64Array(n), alt = altura(m.id), T = { L, n, cv: f64(), c0: f64(), al: f64(), bI: f64(), bD: f64(), pf: f64(), za: new Uint8Array(n), zb: new Uint8Array(n), mz: f64(), luI: f64(), luD: f64(), rum: new Float64Array(n + 1), zonas: m.zonas.map(([, z]) => ZONAS[z]), roca: m.zonas.map(([a], i) => [a * L, (i + 1 < m.zonas.length ? m.zonas[i + 1][0] : 1) * L]) };
  const zonaDe = (d) => { const f = mod(d, L) / L; let k = 0; m.zonas.forEach(([a], i) => { if (f >= a) k = i; }); return k; };
  for (let i = 0; i < n; i += 1) {
    const d = i * PASO; let s = 0; for (let k = -2; k <= 8; k += 1) s += curvaEn(m, d + k * 180); T.cv[i] = s / 11; T.c0[i] = curvaEn(m, d + PASO / 2); T.al[i] = alt(d); T.bI[i] = barrera(m, d, -1); T.bD[i] = barrera(m, d, 1); T.pf[i] = formaPits(m, d); T.rum[i + 1] = T.rum[i] + T.c0[i] * PASO;
    const a = zonaDe(d - 450), b = zonaDe(d + 450); T.za[i] = a; T.zb[i] = b; if (a !== b) { let q = 0; for (let k = -9; k < 9; k += 1) if (zonaDe(d + k * 50) === b) q += 1; T.mz[i] = q / 18; }
  }
  for (const c of cosasDe(m, barrera, 0)) if (ALUMBRA[c.tipo] && Math.abs(c.lat) < 2200) { const t = c.lat < 0 ? T.luI : T.luD, i0 = Math.round(c.w / PASO); for (let k = -9; k <= 9; k += 1) { const q = 1 - Math.abs(k) / 9.5, i = mod(i0 + k, n); t[i] = Math.min(1, t[i] + q * q * (3 - 2 * q) * ALUMBRA[c.tipo]); } }
  TAB[m.id] = T; return T;
}
const en = (t, T, d) => { const f = mod(d, T.L) / PASO, i = Math.floor(f) % T.n, u = f - Math.floor(f); return t[i] + (t[(i + 1) % T.n] - t[i]) * u; };
export const rumboDe = (T, d) => { const v = Math.floor(d / T.L), f = (d - v * T.L) / PASO, i = Math.min(T.n - 1, Math.floor(f)); return v * T.rum[T.n] + T.rum[i] + (T.rum[i + 1] - T.rum[i]) * (f - i); };
export const curvaVista = (T, d) => en(T.cv, T, d);
export const alturaEn = (T, d) => en(T.al, T, d);
export const luzEn = (T, d) => Math.max(en(T.luI, T, d), en(T.luD, T, d));
export const GIRO = 0.075; // cuánto se corre el punto de fuga por punto de curva

// ---------- textura del asfalto: toda la ruta a lo ancho (2048 unidades). 0-7 tono, 8-11 raya blanca que cubre 1/4…todo, 12-15 raya de color
const TX = []; const MIP = [[256, 8, 40, 128], [128, 16, 40, 128], [64, 32, 40, 128], [32, 64, 160, 32], [16, 128, 640, 8], [8, 256, 2560, 2]]; // [ancho, unidades por texel, largo por fila, filas]
(() => {
  const r = azarFijo(1234), w = 256, h = 128, tono = new Float32Array(w * h), bl = new Float32Array(w * h), co = new Float32Array(w * h);
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const u = x * 8 - 1024 + 4, i = y * w + x, banda = Math.floor(y / 8) % 2 ? 0.32 : -0.32; let t = 3.6 + banda + (r() - 0.5) * 1.15;
    for (const c of [-560, 0, 560]) for (const s of [-150, 150]) t -= 0.75 * Math.max(0, 1 - Math.abs(u - c - s) / 74); // huella de las llantas
    t += 0.3 * Math.max(0, 1 - Math.abs(Math.abs(u) - 280) / 60); tono[i] = t; if (Math.abs(Math.abs(u) - 928) < 17) bl[i] = 1; if (Math.abs(Math.abs(u) - 280) < 17 && y % 16 < 8) co[i] = 1;
  }
  for (let k = 0; k < 26; k += 1) { const x0 = Math.floor(r() * 220) + 10, y0 = Math.floor(r() * h), an = 5 + r() * 22, al = 2 + r() * 7, d = r() < 0.7 ? -0.9 : 0.5; for (let y = 0; y < al; y += 1) for (let x = 0; x < an; x += 1) tono[((y0 + y) % h) * w + x0 + x] += d; } // parches
  for (let k = 0; k < 9; k += 1) { let x = 20 + r() * 210; const y0 = Math.floor(r() * h); for (let y = 0; y < 10 + r() * 24; y += 1) { x += (r() - 0.5) * 2.4; tono[((y0 + y) % h) * w + Math.max(0, Math.min(255, Math.round(x)))] -= 1.7; } } // grietas
  MIP.forEach(([mw, us, vs, mh]) => {
    const d = new Uint8Array(mw * mh), ex = w / mw, ey = Math.round(vs / 40), con = us <= 8 ? 1 : us <= 16 ? 0.8 : us <= 32 ? 0.55 : us <= 64 ? 0.3 : 0.12;
    for (let y = 0; y < mh; y += 1) for (let x = 0; x < mw; x += 1) { let a = 0, b = 0, c = 0, n = 0; for (let j = 0; j < ey; j += 1) for (let i = 0; i < ex; i += 1) { const q = ((y * ey + j) % h) * w + x * ex + i; a += tono[q]; b += bl[q]; c += co[q]; n += 1; } a = 3.6 + (a / n - 3.6) * con; b /= n; c /= n; d[y * mw + x] = b > 0.1 ? 8 + Math.min(3, Math.floor(b * 4)) : c > 0.09 ? 12 + Math.min(3, Math.floor(c * 4)) : Math.max(0, Math.min(7, Math.round(a))); }
    TX.push(d);
  });
})();
// adornos del suelo: 0 nada, 1 claro, 2 oscuro
const MATAS = (() => { const r = azarFijo(77), d = new Uint8Array(64 * 64); for (let k = 0; k < 340; k += 1) { const x = Math.floor(r() * 64), y = Math.floor(r() * 64), c = r() < 0.55 ? 1 : 2, n = 1 + Math.floor(r() * 3); for (let i = 0; i < n; i += 1) d[y * 64 + ((x + i) & 63)] = c; } return d; })();
// Dibujos del suelo de cada paisaje, con los mismos tres números. Losas = celdas al azar que dan la vuelta (64 × 64).
function losas(sem, n, mueve, f) {
  const r = azarFijo(sem), P = [], d = new Uint8Array(64 * 64), paso = 64 / n; for (let j = 0; j < n; j += 1) for (let i = 0; i < n; i += 1) P.push([(i + 0.5 + (j % 2) * 0.5 + (r() - 0.5) * mueve) * paso, (j + 0.5 + (r() - 0.5) * mueve) * paso]);
  for (let y = 0; y < 64; y += 1) for (let x = 0; x < 64; x += 1) { let a = 1e9, b = 1e9; for (const [px, py] of P) { let dx = Math.abs(x - px) % 64, dy = Math.abs(y - py) % 64; if (dx > 32) dx = 64 - dx; if (dy > 32) dy = 64 - dy; const q = Math.hypot(dx, dy); if (q < a) { b = a; a = q; } else if (q < b) b = q; } d[y * 64 + x] = f(b - a, r, x, y); } return d;
}
const TEXTURAS = {
  sal: losas(11, 4, 0.24, (o, r) => (o < 1.5 ? 1 : o < 2.9 ? 2 : r() < 0.05 ? 1 : 0)), // hexágonos de sal con el borde levantado
  lava: losas(23, 6, 0.9, (o, r) => (o < 1.7 ? 1 : o < 2.9 ? 0 : r() < 0.03 ? 0 : 2)), // costra negra que flota sobre la lava
  ceniza: losas(37, 3, 0.9, (o, r, x, y) => (o < 0.9 && ((x * 7 + y * 3) & 15) < 9 ? 1 : o < 1.8 ? 2 : r() < 0.09 ? 2 : r() < 0.004 ? 1 : 0)),
  empedrado: losas(41, 11, 0.5, (o, r) => (o < 1.1 ? 2 : r() < 0.16 ? 1 : 0)),
  flores: (() => { const r = azarFijo(43), d = new Uint8Array(64 * 64); for (let y = 0; y < 64; y += 1) for (let x = 0; x < 64; x += 1) { const q = x % 8; d[y * 64 + x] = q < 5 ? (r() < 0.62 ? 1 : 0) : r() < 0.5 ? 2 : 0; } return d; })(), // surcos de cempasúchil
};
// luz que llega desde cada orilla según el lugar a lo ancho (256 lugares)
const FI = new Uint8Array(256), FD = new Uint8Array(256); for (let i = 0; i < 256; i += 1) { const u = i / 255; FI[i] = 255 * (1 - u * 0.82) ** 1.7; FD[i] = 255 * (1 - (1 - u) * 0.82) ** 1.7; }

// ---------- colores de cada escenario con la hora y la niebla (se guardan hasta que cambia la hora)
let RA = new Map(), luzA = null;
export function hora(H) { RA.clear(); luzA = H; }
const N_RA = 110;
function rampaZona(T, zi, f) {
  const k = zi * 40 + f; let R = RA.get(k); if (R) return R; R = new Int32Array(N_RA);
  const z = T.zonas[zi], { amb, noche, niebla } = luzA, nb = rgb(niebla[0] | 0, niebla[1] | 0, niebla[2] | 0), fk = Math.min(31, f), moj = Math.max(luzA.lluvia || 0, (z.mojado || 0) * 0.6);
  const pon = (i, c, a = 1, min = 0) => { R[i] = mez32(rgb(c[0] * Math.max(min, amb[0]) * a | 0, c[1] * Math.max(min, amb[1]) * a | 0, c[2] * Math.max(min, amb[2]) * a | 0), nb, fk); };
  const as = z.asfalto.map((v) => v * (1 - 0.3 * moj)), LZ = [255, 206, 120];
  for (let l = 0; l < 5; l += 1) { const q = (l / 4) * noche; for (let i = 0; i < 16; i += 1) { let c; if (i < 8) { const s = 0.8 + i * 0.056; c = as.map((v) => v * s); } else { const t = ((i & 3) + 1) / 4, o = i < 12 ? [250, 248, 255] : z.linea; c = as.map((v, j) => v + (o[j] - v) * t * 0.94); }
    const b = i < 8 ? c.map((v, j) => v * amb[j]) : c.map((v, j) => v * Math.max(amb[j], 0.66)); R[l * 16 + i] = mez32(rgb(b[0] + (LZ[0] * (0.12 + c[0] / 330)) * q | 0, b[1] + (LZ[1] * (0.12 + c[1] / 330)) * q | 0, b[2] + (LZ[2] * (0.1 + c[2] / 330)) * q | 0), nb, fk); } }
  z.suelo.forEach((c, i) => pon(80 + i, c)); pon(83, z.suelo[1], 0.8); z.acera.forEach((c, i) => pon(84 + i, c)); pon(86, z.acera[0], 1.12); pon(87, z.acera[1], 0.78);
  if (z.brasa) pon(82, z.suelo[2], 1, 1); if (z.fluye) { pon(80, z.suelo[0], 1, 1); pon(81, z.suelo[1], 1, 1); pon(83, [34, 24, 36], 1); }
  { const l = z.lejosSuelo || z.suelo; pon(106, l[0], 1, z.fluye ? 0.9 : 0); pon(107, l[1], 1, z.fluye ? 0.9 : 0); }
  pon(88, z.bordillo[0], 1, 0.7); pon(89, z.bordillo[0], 0.72, 0.6); pon(90, z.bordillo[1], 1, 0.75); pon(91, z.bordillo[1], 0.66, 0.6);
  pon(92, [255, 138, 31], 1, 0.9); pon(93, [255, 246, 236], 1, 0.9); pon(94, [255, 226, 70], 1, 1); pon(95, [124, 118, 152], 1); pon(96, [112, 106, 140], 1); pon(97, [255, 210, 60], 1, 0.85); pon(98, [255, 255, 255], 1, 0.85); pon(99, [22, 16, 40], 1);
  { const g = niebla.map((v, i) => v * 0.3 + [8, 18, 84][i]); R[100] = rgb(g[0] | 0, g[1] | 0, g[2] | 0); R[101] = rgb(g[0] * 0.8 | 0, g[1] * 0.8 | 0, g[2] * 0.84 | 0); } pon(102, [200, 240, 246], 1, 0.8);
  if (z.agua) { const q = 1 - 0.5 * noche; pon(100, z.agua[0], q); pon(101, z.agua[1], q); pon(102, z.agua[2], 1, 0.8); } pon(103, [236, 206, 160], 1); pon(104, [180, 138, 118], 1); pon(105, [18, 12, 32], 1);
  RA.set(k, R); return R;
}
let RM = new Map(); const mezN = new Uint32Array(N_RA);
function rampaEn(T, i, f) {
  const a = T.za[i], b = T.zb[i]; if (a === b) return rampaZona(T, a, f);
  const t = Math.round(T.mz[i] * 16) * 2; if (t <= 0) return rampaZona(T, a, f); if (t >= 32) return rampaZona(T, b, f);
  const k = ((a * 16 + b) * 40 + f) * 40 + t, g = RM.get(k); if (g && g.v === luzA) return g.r; const A = rampaZona(T, a, f), B = rampaZona(T, b, f), r = new Int32Array(N_RA); for (let q = 0; q < N_RA; q += 1) r[q] = mez32(A[q], B[q], t); if (RM.size > 900) RM.clear(); RM.set(k, { v: luzA, r }); return r;
}
export const NIEBLA_LEJOS = 15000;
export const nieblaEn = (z) => { const q = z / NIEBLA_LEJOS; return q > 1.4 ? 1 : Math.min(1, (q * q * 1.5) / (0.36 + q * q) * 1.02); }; // 0 cerca, 1 en el horizonte

// ---------- proyección de este cuadro
export function mirar(m, dist, camX, sacude = 0, sube = 0) {
  const { W, H, S } = M, T = tablas(m), ZK = (CAM.ZK + sube * CAM.PZ) * S, PZ = CAM.PZ * S, cam = dist - PJ;
  const hc = (alturaEn(T, dist - 120) + alturaEn(T, dist + 60) * 2 + alturaEn(T, dist + 260)) / 4, pend = (alturaEn(T, dist + 700) - alturaEn(T, dist - 100)) / 800; // la cámara sigue el relieve y se inclina a medias con la cuesta
  const hor = CAM.hor * S + limite(PZ * pend * 0.55, -CAM.cuesta * S, CAM.cuesta * S) + sacude, giro = curvaVista(T, dist) * GIRO;
  V.hor = hor; V.camX = camX; V.cam = cam; V.giro = giro; V.T = T; V.PZ = PZ; V.ZK = ZK; V.hc = hc; V.m = m;
  let dx = 0, xw = 0, zp = 105.9, yp = H + 1, xp = 0, zpp = 0, arriba = H, fila = H - 1;
  for (let k = 0; k < NS; k += 1) {
    const z = V.z[k], w = cam + z, i = Math.floor(mod(w, T.L) / PASO) % T.n; if (z > zp) { const dz = z - zp; dx += T.c0[i] * dz * 2.8e-5; xw += dx * dz; zp = z; }
    const p = PZ / z, al = alturaEn(T, w), x = W / 2 + (xw + giro * (z - PJ) - camX) * p, y = hor + (ZK - PZ * (al - hc)) / z;
    V.x[k] = x; V.y[k] = y; V.p[k] = p; V.w[k] = w; V.al[k] = al; V.rumbo[k] = dx + giro;
    if (k > 0 && y < arriba) { // filas nuevas que se ven entre la muestra anterior y esta
      const i0 = 1 / zpp, i1 = 1 / z, dy = yp - y; while (fila >= y && fila >= 0) { const u = dy > 1e-6 ? limite((yp - fila) / dy, 0, 1) : 1, iz = i0 + (i1 - i0) * u; rz[fila] = 1 / iz; rx[fila] = xp + (x - xp) * u; rp[fila] = PZ * iz; fila -= 1; } arriba = Math.min(arriba, y);
    }
    V.tapa[k] = fila + 1; yp = y; xp = x; zpp = z;
  }
  V.arriba = fila + 1; return V;
}
// Un punto del mundo (lateral, distancia) → pantalla. Devuelve la muestra para saber qué lo tapa.
const Q = { x: 0, y: 0, p: 0, k: 0, tapa: 0, rumbo: 0 };
export function proyectar(lat, z) {
  if (z < Z0 || z >= V.z[NS - 1]) return null; const f = Math.log(z / Z0) / LR, k = Math.min(NS - 2, Math.floor(f)), i0 = 1 / V.z[k], i1 = 1 / V.z[k + 1], u = (1 / z - i0) / (i1 - i0), p = V.PZ / z;
  Q.p = p; Q.x = V.x[k] + (V.x[k + 1] - V.x[k]) * u + lat * p; Q.y = V.y[k] + (V.y[k + 1] - V.y[k]) * u; Q.k = k; Q.tapa = V.tapa[k] >= Q.y - 1.6 ? M.H : V.tapa[k]; // solo tapa si hay una loma delante
  Q.rumbo = V.rumbo[k]; return Q;
}
export const muestraDe = (z) => limite(Math.floor(Math.log(z / Z0) / LR), 0, NS - 2);

// ---------- calcomanías pintadas en el asfalto: PITS, flechas y números de la parrilla
function mascara(t) { const tr = trazosDe(t, 4), w = Math.ceil(tr.ancho * 4 + 14), h = 60, d = new Uint8Array(w * h); for (const l of tr) for (let k = 1; k < l.length; k += 1) { const [ax, ay] = l[k - 1], [bx, by] = l[k]; for (let q = 0; q <= 40; q += 1) { const x = 6 + (ax + ((bx - ax) * q) / 40) * 4, y = 4 + (ay + ((by - ay) * q) / 40) * 4; for (let j = -3; j <= 3; j += 1) for (let i = -4; i <= 4; i += 1) { const X = Math.round(x + i), Y = Math.round(y + j); if (X >= 0 && X < w && Y >= 0 && Y < h) d[Y * w + X] = 1; } } } return { w, h, d }; }
const MASCARAS = {};
const mask = (t) => MASCARAS[t] || (MASCARAS[t] = mascara(t));

const cubre = (w, dz, per) => { // qué parte de la fila [w, w+dz] cae en la mitad «A» de unas franjas de periodo per
  const F = (x) => { const q = Math.floor(x / per), r = x - q * per; return q * per * 0.5 + Math.min(r, per * 0.5); }; return (F(w + dz) - F(w)) / dz;
};

// ---------- pinta el suelo, fila por fila. Cada franja tiene su función corta: así el navegador las acelera por separado y ninguna novedad
// (la primera vez que aparecen los pits, el agua o la lluvia) frena a las demás. Trabajan con enteros de 32 bits sobre el mismo lienzo.
let BI = null, BDE = null; const enteros = () => { if (BDE !== M.px) { BDE = M.px; BI = new Int32Array(M.px.buffer); } return BI; };
const mezi = (a, b, k) => { const q = 32 - k; return 0xff000000 | ((((a & 0xff00ff) * q + (b & 0xff00ff) * k) >>> 5) & 0xff00ff) | ((((a & 0xff00) * q + (b & 0xff00) * k) >>> 5) & 0xff00); };
const llena = (B, a, b, c) => { if (b > a) B.fill(c, a, b); };
function dosTonos(B, fila, tr, x0, x1, a, b, n) { if (n >= 15.99) { llena(B, fila + x0, fila + x1, a); return; } if (n <= 0.01) { llena(B, fila + x0, fila + x1, b); return; } for (let x = x0, q = fila + x0; x < x1; x += 1, q += 1) B[q] = TRAMA[tr | (x & 3)] < n ? a : b; }
function conMatas(B, fila, tr, x0, x1, R, n, u, du, gv, GX) { const a = R[80], b = R[81], c = R[82], d = R[83]; for (let x = x0, q = fila + x0; x < x1; x += 1, q += 1, u = (u + du) | 0) { const g = GX[gv | ((u >> 16) & 63)]; B[q] = g === 0 ? (TRAMA[tr | (x & 3)] < n ? a : b) : g === 1 ? c : d; } }
function asfalto(B, fila, x0, x1, R, tx, fv, u, du, tope) { for (let q = fila + x0, f = fila + x1; q < f; q += 1, u = (u + du) | 0) { let t = u >> 16; if (t < 0) t = 0; else if (t > tope) t = tope; B[q] = R[tx[fv + t]]; } }
function asfaltoLuz(B, fila, tr, x0, x1, R, tx, fv, u, du, tope, es, a, b) { for (let x = x0, q = fila + x0; x < x1; x += 1, q += 1, u = (u + du) | 0) { let t = u >> 16; if (t < 0) t = 0; else if (t > tope) t = tope; const g = (t * es) | 0; let l = ((FI[g] * a + FD[g] * b) >> 8) + TRAMA[tr | (x & 3)] - 6; l = l <= 0 ? 0 : l >= 64 ? 64 : l & 0x70; B[q] = R[l + tx[fv + t]]; } }
function refleja(B, W, fila, x0, x1, fm, corre, base, k) { for (let x = x0, q = fila + x0; x < x1; x += 1, q += 1) { let xs = x + corre; xs = xs < 0 ? 0 : xs >= W ? W - 1 : xs; B[q] = mezi(B[fm + xs], base, k); } }
function mojada(B, W, fila, x0, x1, fm, corre, k) { for (let x = x0; x < x1; x += 2) { let xs = x + corre; xs = xs < 0 ? 0 : xs >= W ? W - 1 : xs; const c = B[fm + xs], q = fila + x; B[q] = mezi(B[q], c, k); } } // un pixel sí y uno no
function destellos(B, fila, x0, x1, h0, paso, d, c) { for (let x = x0 - (x0 % paso) + ((h0 >>> 9) % paso); x < x1; x += paso) { const h = Math.imul((h0 ^ (x * 7919)) | 0, 0x9e3779b1) >>> 0; if ((h >>> 24) < 20 + 8 * ((h0 >>> 3) & 3)) { const an = 1 + ((h >>> 8) % Math.max(2, Math.round(2 + d * 0.05))); for (let q = Math.max(x, x0), f = Math.min(x1, x + an); q < f; q += 1) B[fila + q] = mezi(B[fila + q], c, 17); } } }
function haz(B, fila, tr, x0, x1, fu) { const m = (x0 + x1) / 2, i2 = 2 / (x1 - x0 || 1); for (let x = x0; x < x1; x += 1) { const d = x - m, e = (d < 0 ? -d : d) * i2; if (TRAMA[tr | (x & 3)] < fu * (1.25 - e)) { const q = fila + x, a = B[q]; let rb = (a & 0xff00ff) + 0x180030, g = (a & 0xff00) + 0x2a00, v = rb & 0x1000100; rb = (rb | (v - (v >>> 8))) & 0xff00ff; v = g & 0x10000; g = (g | (v - (v >>> 8))) & 0xff00; B[q] = 0xff000000 | rb | g; } } }
function diagonales(B, fila, x0, x1, v, dv, a, b) { for (let q = fila + x0, f = fila + x1; q < f; q += 1, v += dv) B[q] = v - Math.floor(v / 150) * 150 < 75 ? a : b; }
function letreroPiso(B, fila, x0, x1, u, du, mk, ro, c) { for (let q = fila + x0, f = fila + x1; q < f; q += 1, u += du) { const x = Math.floor(u); if (x >= 0 && x < mk.w && mk.d[ro + x]) B[q] = c; } }
function huellas(B, fila, x0, x1, c, k) { for (let q = fila + x0, f = fila + x1; q < f; q += 1) B[q] = mezi(B[q], c, k); }

// Lo que solo aparece a veces: meta, parrilla, letras y boca de pits
function pinturas(B, o, R, y, fila, f, w, z, dz, p, xc, X, L, pits, latido) {
  if (f < 130 || f > L - 6) { const c0 = Math.floor(f / 44) & 1; for (let k = 0; k < 16; k += 1) llena(B, fila + X(-1000 + k * 125), fila + X(-875 + k * 125), (k + c0) & 1 ? R[98] : R[99]); }
  if (o.filas && f > L - 300 - o.filas * ENTRE_FILAS - 200) for (let n0 = 0; n0 < 2; n0 += 1) { const lat = n0 ? 560 : -560, a = L - f - 222 - (n0 ? ESCALON : 0), n = Math.floor(a / ENTRE_FILAS), q = a - n * ENTRE_FILAS; if (n < 0 || n >= o.filas) continue; const x0 = X(lat - 260), x1 = X(lat + 260); if (q < 16 + dz * 0.4) llena(B, fila + x0, fila + x1, R[98]); else if (q < 70) { const g = Math.max(1, Math.round(22 * p)); llena(B, fila + x0, fila + Math.min(M.W, x0 + g), R[98]); llena(B, fila + Math.max(0, x1 - g), fila + x1, R[98]); } }
  const dp = pits[0] - f; if (dp > 500 && dp < 2500) for (const [d0, d1, l0, l1, txt] of LETRAS_PISO) if (dp < d0 && dp > d1) { const mk = mask(txt), ro = Math.min(mk.h - 1, Math.floor(((dp - d1) / (d0 - d1)) * mk.h)) * mk.w, x0 = X(l0), x1 = X(l1), e = mk.w / (l1 - l0); letreroPiso(B, fila, x0, x1, ((x0 + 0.5 - xc) / p - l0) * e, e / p, mk, ro, txt === 'PITS' ? R[98] : R[92]); }
}
// Boca de pits: el bordillo se vuelve naranja y blanco, y la línea gruesa de afuera es la que hay que cruzar para entrar
function bocaDePits(B, o, R, fila, w, p, xc, X, latido) { const x0 = X(1000), x1 = X(PIT_CRUZA), a = latido ? R[94] : R[92]; diagonales(B, fila, x0, x1, ((x0 - xc) / p) * 0.55 - mod(w, 1500) + 3000, 0.55 / p, a, R[93]); llena(B, fila + x1, fila + Math.max(Math.min(M.W, x1 + 2), X(PIT_IN)), o.quiere ? a : R[98]); }
const CLARO = [9, 12];
const LETRAS_PISO = [[2450, 1950, 250, 930, 'PITS'], [1700, 1450, 420, 760, '▶'], [1150, 900, 420, 760, '▶']];
function carrilPits(B, o, R, fila, tr, f, dz, p, X, pf, pits, cov, t) { // asfalto claro, raya blanca y cajones; el tuyo brilla
  const W = M.W, x0 = X(PIT_IN), x1 = X(PIT_IN + PIT_ANCHO * pf), g = Math.max(1, Math.round(26 * p)); dosTonos(B, fila, tr, x0, x1, R[95], R[96], cov); if (f > pits[0] + PIT_BOCA[1] || f < pits[0] + 100) llena(B, fila + x0, fila + Math.min(W, x0 + g), R[98]); 
  if (f < pits[0] + 2500) { const q = mod(f - (o.quiere ? t * 9 : 0), 420), a = (420 - q) * 0.8, c = PIT_IN + PIT_ANCHO * pf * 0.5, y = o.quiere ? R[94] : R[97]; if (pf > 0.5) { llena(B, fila + Math.max(x0, X(c - a - 120)), fila + X(c - a), y); llena(B, fila + X(c + a), fila + Math.min(x1, X(c + a + 120)), y); } } // flechas que corren hacia los cajones
  if (pf <= 0.9) return;
  const d = f - pits[1], ad = d < 0 ? -d : d; if (mod(d, 220) < 12 + dz * 0.3 && ad < 700) llena(B, fila + X(1630), fila + X(2100), R[97]); if (ad < 104) { const c = o.pit && Math.floor(t / 6) % 2 ? R[94] : R[97], a = X(1610), b = X(2076); llena(B, fila + a, fila + Math.min(W, a + g * 2), c); llena(B, fila + b, fila + Math.min(W, b + g * 2), c); if (ad > 88) llena(B, fila + a, fila + X(2106), c); }
}

// o: { quiere (la boca de pits late), t, luzAuto: { x, fuerza }, marcas, pit, calidad }
let fxc = 0, fp = 0; const XF = (u) => { const v = Math.round(fxc + u * fp); return v < 0 ? 0 : v > M.W ? M.W : v; };
export function suelo(o) {
  const { W, H, S } = M, B = enteros(), T = V.T, L = T.L, cam = V.cam, t = o.t, noche = luzA.noche, pits = V.m.pits[0], moj = luzA.lluvia || 0, horF = Math.floor(V.hor), calidad = o.calidad === undefined ? 2 : o.calidad, latido = Boolean(o.quiere) && Math.floor(t / 8) % 2 === 0, X = XF, pc = pits[0] - 2500, pd = pits[0], la = o.luzAuto && noche > 0.3 ? o.luzAuto : null;
  for (let y = Math.max(0, V.arriba); y < H; y += 1) {
    const z = rz[y], w = cam + z, p = rp[y], xc = rx[y], f = mod(w, L), i = Math.floor(f / PASO) % T.n, dz = Math.max(1, y > V.arriba ? rz[y - 1] - z : z * 0.05), R = rampaEn(T, i, Math.round(nieblaEn(z) * 30)), fila = y * W, tr = (y & 3) << 2, Za = T.zonas[T.mz[i] > 0.5 ? T.zb[i] : T.za[i]], mar = Za.mar || 0; fxc = xc; fp = p;
    const bI = T.bI[i], bD = T.bD[i], xbI = X(-bI), xcI = X(-1120), xaI = X(-1000), xaD = X(1000), xcD = X(1120), xbD = X(bD), cov = cubre(w, dz, 640) * 16;
    // terreno de afuera: dos tonos en franjas con matas; o agua que refleja el horizonte, con ondas y destellos
    if (mar && Za.hondo && (T.za[i] === T.zb[i] || T.mz[i] < 0.5)) {
      const zw = (V.ZK + V.PZ * Za.hondo) / Math.max(1, y - V.hor), v = Math.floor((cam + zw) / (18 + zw * 0.02)), d = y - horF, h0 = Math.imul(v ^ 0x5bd1, 0x27d4eb2d) >>> 0, corre = Math.round(((((h0 >>> 5) & 15) - 7.5) * S * Math.min(1, d / (40 * S)) * 0.9 + Math.sin(t * 0.04 + v) * 1.4 * S) * (Za.onda === undefined ? 1 : Za.onda)), cl = Za.claro || CLARO, k = cl[0] + Math.min(cl[1], Math.round(d / (22 * S))), base = v & 1 ? R[100] : R[101], fm = Math.max(0, horF - 2 - Math.round(d * 0.82)) * W, paso = Math.max(5, Math.round(9 * S));
      refleja(B, W, fila, 0, xbI, fm, corre, base, k); refleja(B, W, fila, xbD, W, fm, corre, base, k); if (d > 2) { destellos(B, fila, 0, xbI, h0, paso, d, R[102]); destellos(B, fila, xbD, W, h0, paso, d, R[102]); }
    } else {
      const matas = calidad > 0 && p * 40 > 1.2 && dz < 60, GX = Za.textura ? TEXTURAS[Za.textura] : MATAS, gv = matas ? (Math.floor((w + (Za.fluye || 0) * t * 3) / 36) & 63) << 6 : 0, du = matas ? (65536 / p / 40) | 0 : 0, xo = mar === 1 ? X(bD + Za.orilla) : W;
      if (matas) { conMatas(B, fila, tr, 0, xbI, R, cov, ((-xc / p / 40) * 65536) | 0, du, gv, GX); conMatas(B, fila, tr, xbD, xo, R, cov, (((xbD - xc) / p / 40) * 65536) | 0, du, gv, GX); } else { dosTonos(B, fila, tr, 0, xbI, R[106], R[107], cov); dosTonos(B, fila, tr, xbD, xo, R[106], R[107], cov); }
      if (xo < W) { const zw = V.ZK / Math.max(1, y - V.hor), v = Math.floor((cam + zw) / (18 + zw * 0.02)), d = y - horF, h0 = Math.imul(v ^ 0x5bd1, 0x27d4eb2d) >>> 0, corre = Math.round((((h0 >>> 5) & 15) - 7.5) * S * Math.min(1, d / (40 * S)) * 0.9 + Math.sin(t * 0.04 + v) * 1.4 * S); refleja(B, W, fila, xo, W, Math.max(0, horF - 2 - Math.round(d * 0.82)) * W, corre, v & 1 ? R[100] : R[101], 9 + Math.min(12, Math.round(d / (22 * S)))); if (d > 2) destellos(B, fila, xo, W, h0, Math.max(5, Math.round(9 * S)), d, R[102]); if (p * 60 > 1) { const es = Math.max(1, Math.round((30 + 26 * Math.sin(t * 0.03 + w * 0.004)) * p)); dosTonos(B, fila, tr, Math.max(xbD, xo - es), Math.min(W, xo + es * 2), R[98], R[102], 10); } }
    }
    // acera o tierra entre bordillo y barrera, con su sombra al pie
    const cb = cubre(w, dz, 400) * 16; dosTonos(B, fila, tr, xbI, xcI, R[84], R[85], cb); dosTonos(B, fila, tr, xcD, xbD, R[84], R[85], cb); if (p * 26 > 1) { const e = Math.max(1, Math.round(26 * p)); llena(B, fila + xbI, fila + Math.min(W, xbI + e), R[87]); if (T.pf[i] < 0.02) llena(B, fila + Math.max(0, xbD - e), fila + xbD, R[87]); }
    // bordillo: franjas de dos colores con el canto en sombra
    const cq = Math.round(cubre(w, dz, 260) * 32), ca = mezi(R[90], R[88], cq), co = mezi(R[91], R[89], cq), e2 = Math.round(38 * p); llena(B, fila + xcI, fila + xaI, ca); llena(B, fila + xaD, fila + xcD, ca); if (e2 > 0) { llena(B, fila + xcI, fila + Math.min(xaI, xcI + e2), co); llena(B, fila + Math.max(xaD, xcD - e2), fila + xcD, co); }
    // asfalto con textura; de noche, la luz de los faroles entra desde las orillas en escalones tramados
    if (xaD > xaI) {
      const lod = p * 8 >= 0.72 ? 0 : p * 16 >= 0.72 ? 1 : p * 32 >= 0.72 ? 2 : p * 64 >= 0.72 ? 3 : p * 128 >= 0.72 ? 4 : 5, mip = MIP[lod], mw = mip[0], us = mip[1], fv = (Math.floor(w / mip[2]) & (mip[3] - 1)) * mw, du = (65536 / p / us) | 0, u = ((((xaI + 0.5 - xc) / p + 1024) / us) * 65536) | 0, li = noche * T.luI[i], ld = noche * T.luD[i];
      if (li + ld > 0.05) asfaltoLuz(B, fila, tr, xaI, xaD, R, TX[lod], fv, u, du, mw - 1, 256 / mw, Math.round(li * 74), Math.round(ld * 74)); else asfalto(B, fila, xaI, xaD, R, TX[lod], fv, u, du, mw - 1);
      if (f < 130 || f > L - 5100 || (f > pc && f < pd)) pinturas(B, o, R, y, fila, f, w, z, dz, p, xc, X, L, pits, latido);
    }
    if (T.pf[i] > 0.02) carrilPits(B, o, R, fila, tr, f, dz, p, X, T.pf[i], pits, cov, t);
    if (f > pits[0] + PIT_BOCA[0] && f < pits[0] + PIT_BOCA[1]) bocaDePits(B, o, R, fila, w, p, xc, X, latido);
    const d = y - horF, mj = Math.max(moj, Za.mojado || 0); if (mj > 0.05 && calidad > 1 && d > 3) { const h0 = Math.imul(Math.floor(w / 26) ^ 0x3c6e, 0x27d4eb2d) >>> 0; mojada(B, W, fila, xaI + ((y + xaI) & 1), xaD, Math.max(0, horF - 1 - Math.round(d * 0.4) - ((h0 >>> 12) & 3)) * W, ((h0 >>> 6) & 15) - 7, Math.round(mj * (d < 60 * S ? 20 : 15))); }
    if (la && z > 200 && z < 1500) { const q = (z - 200) / 1300, fu = Math.min(1, q * 7) * (1 - q) * 9 * noche * la.fuerza; haz(B, fila, tr, X(la.x - 220 - z * 0.2), X(la.x + 40 + z * 0.2), fu); haz(B, fila, tr, X(la.x - 40 - z * 0.2), X(la.x + 220 + z * 0.2), fu); }
    if (o.marcas && z < 2600) for (const k of o.marcas) if (w >= k.a && w <= k.b) { const l = k.la + ((k.lb - k.la) * (w - k.a)) / (k.b - k.a || 1); huellas(B, fila, X(l - 204), X(l - 136), R[105], k.k); huellas(B, fila, X(l + 136), X(l + 204), R[105], k.k); }
  }
}

// textura de roca (128 × 128 tonos): vetas que ondulan, caras y grietas
const ROCA = (() => {
  const r = azarFijo(4242), n = 128, t = new Float32Array(n * n), malla = (fx, fy) => { const a = Array.from({ length: fx * fy }, () => r()), v = (i, j) => a[(j % fy) * fx + (i % fx)], s = (u) => u * u * (3 - 2 * u); return (x, y) => { const p = (x / n) * fx, q = (y / n) * fy, i = Math.floor(p), j = Math.floor(q), u = s(p - i), w = s(q - j); return (v(i, j) * (1 - u) + v(i + 1, j) * u) * (1 - w) + (v(i, j + 1) * (1 - u) + v(i + 1, j + 1) * u) * w; }; };
  const onda = malla(4, 3), chica = malla(11, 9), cara = malla(9, 3), grano = malla(40, 32), grieta = malla(14, 5), tonos = [0.5, -0.5, 0.15, -0.8, 0.75, -0.2, 0.3, -0.65, 0.6, -0.35];
  for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) { const k = (y + (onda(x, y) - 0.5) * 22 + (chica(x, y) - 0.5) * 7) / 12.8, e = k - Math.floor(k), g = Math.abs(grieta(x, y) - 0.5); t[y * n + x] = 2.9 + tonos[mod(Math.floor(k), 10)] + (e < 0.14 ? -0.7 : e > 0.86 ? 0.35 : 0) + (cara(x, y) - 0.5) * 2.9 + (grano(x, y) - 0.5) * 0.9 - (g < 0.018 ? 1.5 : 0); } return t;
})();
const GRIETA = (() => { // de cada diez grietas, tres llevan lava: finas y quebradas
  const r = azarFijo(97), n = 128, d = new Uint8Array(n * n); for (let k = 0; k < 9; k += 1) { let x = r() * n, y = r() * n, a = r() * 6.28; for (let q = 0; q < 34 + r() * 40; q += 1) { d[(Math.floor(y) & 127) * n + (Math.floor(x) & 127)] = 1; if (r() < 0.3) d[(Math.floor(y) & 127) * n + ((Math.floor(x) + 1) & 127)] = 1; a += (r() - 0.5) * 1.1; x += Math.cos(a); y += Math.sin(a) * 1.3; } } return d;
})(); // grietas con lava en las paredes del cráter

const ALTO_VALLA = { muro: 190, baranda: 200, madera: 170, estacas: 180, columnas: 330 };
// ---------- vallas a los dos lados, por columnas, del tramo k al k + 1
export function valla(k, lado, pal, noche, t = 0) {
  const { W, H, S, px } = M, T = V.T, z0 = V.z[k], z1 = V.z[k + 1]; if (z0 > 9500) return;
  const w0 = V.w[k], i = Math.floor(mod(w0, T.L) / PASO) % T.n, Za = T.zonas[T.mz[i] > 0.5 ? T.zb[i] : T.za[i]], b0 = en(lado > 0 ? T.bD : T.bI, T, w0), b1 = en(lado > 0 ? T.bD : T.bI, T, V.w[k + 1]), pits = lado > 0 && T.pf[i] > 0.02; let tipo = pits ? 'muro' : Za.valla;
  let xa = V.x[k] + lado * b0 * V.p[k], xb = V.x[k + 1] + lado * b1 * V.p[k + 1]; if ((xa < 0 && xb < 0) || (xa >= W && xb >= W)) return;
  const R = rampaEn(T, i, Math.round(nieblaEn(z0) * 30)), alt = tipo === 'roca' ? 0 : ALTO_VALLA[tipo] || 165, tapa = Math.min(H, V.tapa[k]), nb = Math.round(nieblaEn(z0) * 15) * 256, pl = (c) => pal[nb + c];
  const x0 = Math.max(0, Math.ceil(Math.min(xa, xb))), x1 = Math.min(W - 1, Math.ceil(Math.max(xa, xb)) - 1 + (Math.abs(xa - xb) < 1 ? 1 : 0)); if (x1 < x0) return;
  const ia = 1 / z0, ib = 1 / z1;
  for (let x = x0; x <= x1; x += 1) {
    const u = Math.abs(xb - xa) < 1e-6 ? 0 : limite((x - xa) / (xb - xa), 0, 1), iz = ia + (ib - ia) * u, z = 1 / iz, w = V.cam + z, p = V.PZ * iz, yb = V.y[k] + (V.y[k + 1] - V.y[k]) * u; let h = alt * p;
    if (tipo === 'roca') { // pared de cañón: alta, con vetas inclinadas, caras de luz y sombra y grietas
      const rampa = Za.roca ? K[Za.roca] : K.rocaR, lim = T.roca[T.mz[i] > 0.5 ? T.zb[i] : T.za[i]], lat = Za.grieta ? (Math.sin(t * 0.05 + w * 0.002) > 0 ? 2 : 1) : 0, q = w / 260, n = Math.floor(q), a = (Math.imul(n * 31 + lado * 7, 0x27d4eb2d) >>> 24) / 255, c = (Math.imul((n + 1) * 31 + lado * 7, 0x27d4eb2d) >>> 24) / 255, uu = q - n, forma = a + (c - a) * uu * uu * (3 - 2 * uu), f = mod(w, T.L), borde = Math.min(1, Math.min(Math.abs(f - lim[0]), Math.abs(f - lim[1])) / 900), tx = Math.floor(mod(w / 7 + (lado > 0 ? 40 : 0), 128)), luzL = lado < 0 ? -0.35 : 0.35;
      h = (260 + (900 + 1300 * forma) * borde) * p; const y0 = Math.max(0, Math.round(yb - h)), y1 = Math.min(tapa, Math.round(yb) + 1), cima = Math.max(2, 34 * p), kv = 1 / (p * 11); for (let y = y0; y < y1; y += 1) { const v = (yb - y) * kv, u2 = ((v & 127) << 7) | tx; if (lat && y - y0 > cima && GRIETA[u2]) { px[y * W + x] = pal[nb + K.lava + (v < 60 ? lat : 1)]; continue; } const to = ROCA[u2] + luzL + (y - y0 < cima ? 1.1 : 0) - (v < 13 ? (13 - v) * 0.11 : 0) + (TRAMA[((y & 3) << 2) | (x & 3)] - 7.5) / 13; px[y * W + x] = pal[nb + rampa + (to < 0 ? 0 : to > 5 ? 5 : to | 0)]; } continue;
    }
    if (h < 1.2) h = 1.2; const y0 = Math.max(0, Math.round(yb - h)), y1 = Math.min(tapa, Math.round(yb) + 1); if (y1 <= y0) continue; const al = y1 - y0, f = mod(w, 200) / 200;
    if (tipo === 'riel') { // guardarraíl: poste cada tanto, riel metálico con canto claro y reflejantes
      const po = f < 0.07 + 1.4 / Math.max(8, p * 1600), r0 = y0, r1 = Math.round(yb - h * 0.42); if (po) for (let y = r0; y < y1; y += 1) px[y * W + x] = pl(K.metal + 1); for (let y = r0; y < Math.min(r1, y1); y += 1) { const v = (y - r0) / Math.max(1, r1 - r0); px[y * W + x] = pl(K.metal + (v < 0.18 ? 5 : v < 0.42 ? 4 : v < 0.6 ? 2 : v < 0.85 ? 3 : 1)); } if (h > 9 && mod(w, 400) < 26) { const y = Math.round((r0 + r1) / 2); for (let j = 0; j < Math.max(2, h * 0.14); j += 1) if (y + j < y1) px[(y + j) * W + x] = pl(lado < 0 ? K.ambar + 1 : K.rojo + 1); }
    } else if (tipo === 'muro') { // muro bajo: franjas de color y canto blanco
      const g = Math.floor(mod(w, 520) / 130), c = g === 0 ? K.magenta + 1 : g === 2 ? K.cian + 1 : K.concreto + 3; for (let y = y0; y < y1; y += 1) { const v = (y - y0) / al; px[y * W + x] = pl(v < 0.12 ? K.blancoL + 1 : v > 0.86 ? K.concreto : v > 0.3 && v < 0.62 ? c : K.concreto + (g & 1 ? 2 : 3)); }
    } else if (tipo === 'baranda') { // baranda de puente: base de concreto y dos tubos
      const po = f < 0.05 + 1.2 / Math.max(8, p * 1600); for (let y = y0; y < y1; y += 1) { const v = (y - y0) / al; if (v > 0.62) px[y * W + x] = pl(K.concreto + (v < 0.7 ? 4 : v > 0.9 ? 1 : 3)); else if (po) px[y * W + x] = pl(K.metal + 3); else if (v < 0.12 || (v > 0.32 && v < 0.42)) px[y * W + x] = pl(K.metal + 5); } if (noche > 0.5 && po && h > 5) { px[Math.max(0, y0 - 1) * W + x] = pl(K.farol + 2); px[y0 * W + x] = pl(K.farol + 2); }
    } else if (tipo === 'estacas') { // salar: postes con cintas rojas y un bordo de sal al pie
      const po = f < 0.07 + 1.4 / Math.max(8, p * 1600), cu = 0.05 * Math.sin(f * Math.PI); for (let y = y0; y < y1; y += 1) { const v = (y - y0) / al; if (v > 0.74) px[y * W + x] = pl(K.sal + (v < 0.82 ? 3 : v < 0.93 ? 2 : 1)); else if (po) px[y * W + x] = pl(v < 0.09 ? K.rojo + 1 : K.oxido + (f < 0.04 ? 4 : 2)); else if ((v > 0.12 + cu && v < 0.24 + cu) || (v > 0.44 + cu && v < 0.55 + cu)) px[y * W + x] = pl(v < 0.4 ? K.rojo + 1 : K.blancoL + 1); }
    } else if (tipo === 'columnas') { // volcán: columnas de basalto de distinto alto, con lava al pie
      const q = w / 74, n = Math.floor(q), u2 = q - n, h2 = (Math.imul(n * 13 + lado * 5, 0x9e3779b1) >>> 24) / 255, ya = Math.round(y1 - al * (0.42 + 0.58 * h2)), to = u2 < 0.16 ? 4 : u2 < 0.62 ? 3 : u2 < 0.9 ? 2 : 0, ju = 0.3 + h2 * 0.4; for (let y = Math.max(y0, ya); y < y1; y += 1) { const v = (y1 - y) / al; px[y * W + x] = pl(v < 0.05 ? K.lava + 1 + (n & 1) : y - ya < Math.max(1, al * 0.035) ? K.basalto + 5 : K.basalto + (Math.abs(v - ju) < 0.012 ? Math.max(0, to - 1) : to)); }
    } else { const po = f < 0.09 + 1.4 / Math.max(8, p * 1600); for (let y = y0; y < y1; y += 1) { const v = (y - y0) / al; if (po) px[y * W + x] = pl(K.tronco + (v < 0.1 ? 4 : 2)); else if ((v > 0.14 && v < 0.34) || (v > 0.52 && v < 0.72)) px[y * W + x] = pl(K.tronco + (v < 0.19 || (v > 0.5 && v < 0.57) ? 4 : 3)); } }
  }
}
