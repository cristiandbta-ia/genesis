// Ruta Neón · arma un cuadro de la carrera: cielo, ruta, cosas, vallas, autos, luces, humo y lluvia, de lo más lejano a lo más cercano.
import * as M from './marco.js';
import { TRAMA, mez32, suma32, rgb, mod, suave, limite, pinta, luz, cono, azarFijo } from './marco.js';
import { K, paletaMundo } from './colores.js';
import { mezclaHora, cosasDe, ZONAS } from './escenarios.js';
import { fondo } from './cielos.js';
import { V, PJ, mirar, proyectar, muestraDe, tablas, suelo, valla, hora, nieblaEn, rumboDe, luzEn } from './pista.js';
import * as B from './almacen.js';
import { PINTURAS, PINTURAS2, CARROCERIAS, paletaAuto } from './autos.js';
import { barrera, inicioCurva } from '../datos.js';
import { PIT_X } from '../sim.js';

// ---------- pinturas: las 6 del garaje y otras para los rivales
export const COLOR = [...PINTURAS, [255, 122, 26], [46, 190, 96], [52, 104, 236], [255, 132, 190], [132, 138, 166], [66, 224, 190], [250, 224, 96], [150, 30, 70]];
export const COLOR2 = [...PINTURAS2, [30, 24, 52], [250, 250, 255], [255, 255, 255], [90, 30, 110], [255, 90, 60], [30, 40, 90], [220, 40, 60], [255, 210, 120]];
const CUERPO = ['neon', 'sedan', 'pesado', 'ligero', 'picop'];
export const libreaDe = (k) => ({ id: CUERPO[(k * 3 + (k >> 2)) % 5], c: (k * 5 + 3) % COLOR.length });

// ---------- la hora del día
const PASOS_HORA = 240, PAL = new Uint32Array(4096), NIV = Array.from({ length: 16 }, (_, n) => PAL.subarray(n * 256, n * 256 + 256)), PAL_AUTO = new Map();
const A = { id: null, q: -1, H: null, nuevo: true };
export function ambiente(m, t) {
  const q = Math.round(limite(t, 0, 1) * PASOS_HORA); A.nuevo = false; if (A.id === m.id && A.q === q) return A;
  const H = mezclaHora(m.id, q / PASOS_HORA); A.nuevo = A.id !== m.id || Math.abs(q - A.q) > 3; A.id = m.id; A.q = q; A.H = H; H.nb = rgb(H.niebla[0] | 0, H.niebla[1] | 0, H.niebla[2] | 0);
  paletaMundo(PAL, H.amb, H.noche, H.nb); hora(H); PAL_AUTO.clear(); return A;
}
export const paletaActual = () => PAL;
function palAuto(c, freno, n, llanta, luzCerca = 0) {
  const k = ((((c * 2 + (freno ? 1 : 0)) * 17 + n) * 2 + llanta) * 5) + luzCerca; let p = PAL_AUTO.get(k); if (p) return p;
  const { amb, noche, nb } = A.H, q = luzCerca * 0.12, a = [Math.min(1.12, Math.max(0.5, amb[0]) + q), Math.min(1.1, Math.max(0.48, amb[1]) + q * 0.9), Math.min(1.12, Math.max(0.56, amb[2]) + q * 0.5)];
  p = paletaAuto(COLOR[c], COLOR2[c], { amb: a, freno, luces: 0.35 + 0.5 * noche, niebla: nb, tinte: n * 2, giroLlanta: llanta }); PAL_AUTO.set(k, p); return p;
}

// ---------- partículas (humo, polvo, chispas, confeti): viven en el mundo y se pintan en su lugar de la fila
export const PARTES = [];
export const soltar = (p) => { if (PARTES.length < 330) PARTES.push({ t: 0, vx: 0, vh: 0, vw: 0, ...p }); };
export function moverPartes(n) {
  for (let s = 0; s < n; s += 1) for (let i = PARTES.length - 1; i >= 0; i -= 1) { const p = PARTES[i]; p.t += 1; p.x += p.vx; p.h += p.vh; p.w += p.vw; if (p.cae) p.vh -= p.cae; if (p.h < 0) { p.h = 0; p.vh *= -0.4; p.vx *= 0.7; } if (p.t >= p.T) PARTES.splice(i, 1); }
}
function bolaT(x, y, r, c, n) { // nube: translúcida por dentro y con la orilla tramada. n: densidad (16 = casi sólida)
  const { W, H, px } = M, k = Math.min(27, Math.round(n * 1.75)); if (k <= 0) return; if (r < 0.7) { M.punto(x, y, c); return; } const x0 = Math.max(0, Math.ceil(x - r)), x1 = Math.min(W - 1, Math.floor(x + r)), i2 = 1 / (r * r), q = 32 - k, rb = (c & 0xff00ff) * k, g = (c & 0xff00) * k;
  for (let j = Math.max(0, Math.ceil(y - r)); j <= Math.min(H - 1, y + r); j += 1) { const dy = (j - y) * (j - y), f = j * W, t = (j & 3) << 2; for (let i = x0; i <= x1; i += 1) { const d = ((i - x) * (i - x) + dy) * i2; if (d < 0.5 || (d < 1 && TRAMA[t | (i & 3)] < (1 - d) * 32)) { const a = px[f + i]; px[f + i] = 0xff000000 | ((((a & 0xff00ff) * q + rb) >>> 5) & 0xff00ff) | ((((a & 0xff00) * q + g) >>> 5) & 0xff00); } } }
}
function pintaParte(p) {
  const q = proyectar(p.x, p.w - V.cam); if (!q) return; const u = p.t / p.T, r = (p.r0 + (p.r1 - p.r0) * u) * q.p, x = q.x, y = q.y - p.h * q.p; if (y - r > q.tapa) return;
  if (p.k === 'chispa') { const c = u < 0.35 ? 0xfffafff0 : u < 0.7 ? 0xff50c8ff : 0xff2878f0, l = Math.max(1, Math.round(1.6 * M.S)); M.rect(x, y, l, l, c); M.rect(x - p.vx * q.p * 1.4, y + p.vh * q.p * 1.4, Math.max(1, l - 1), Math.max(1, l - 1), 0xff2878f0); }
  else if (p.k === 'confeti') { const g = Math.abs(Math.sin(p.t * 0.16 + p.f)); M.rect(x - r, y - r * 0.6, Math.max(1, r * 2 * g), Math.max(1, r * 1.3), p.c); }
  else bolaT(x, y, Math.min(r, 74 * M.S), mez32(p.c, A.H.nb, 5), p.n * (1 - u) * (1 - u * 0.3) * limite((p.w - V.cam - 88) / 46, 0, 1)); // al pasar junto a la cámara se desvanece
}

// ---------- luces: cono de farol y brillos
const AMBAR = rgb(255, 196, 104), ROJA = rgb(255, 40, 52);
function luzFarol(s, x0, y0, w, h, p, yb, tapa) {
  const n = A.H.noche; if (n < 0.15) return; const lx = x0 + (s.luzX * w) / s.w, ly = y0 + (s.luzY * h) / s.h, r = 420 * p; if (r < 1.5) { M.punto(lx, ly, 0xffc8f0ff); return; }
  { const cerca = 1 - suave((p / M.S - 0.1) / 0.07); if (cerca > 0.05) cono(lx, ly, yb + 40 * p, r, AMBAR, 0.36 * n * cerca, tapa); } luz(lx, ly, Math.max(3, 190 * p), AMBAR, 0.75 * n, tapa); if (p > 0.03) M.rect(lx - 26 * p, ly - 2 * p, 52 * p, Math.max(1, 9 * p), 0xffdcf8ff);
}

// ---------- autos
const HUELLA = new Float64Array(8);
function sombra(c) { // la huella del auto en el piso, oscura y con la orilla tramada
  const { W, px } = M; let n = 0; for (const [dx, dz] of [[-246, -9], [246, -9], [226, 36], [-226, 36]]) { const q = proyectar(c.lat + dx, Math.max(86, c.z + dz)); if (!q) return; HUELLA[n] = q.x; HUELLA[n + 1] = q.y; n += 2; } const q = proyectar(c.lat, c.z); const tapa = q.tapa, H = HUELLA, y0 = Math.max(0, Math.round(H[5])), y1 = Math.min(tapa, Math.round(H[1]) + 1), al = Math.max(1, H[1] - H[5]);
  for (let y = y0; y < y1; y += 1) { const u = limite((y - H[5]) / al, 0, 1), a = H[6] + (H[0] - H[6]) * u, b = H[4] + (H[2] - H[4]) * u, g = Math.max(1, (b - a) * 0.05), x1 = Math.min(W, Math.round(b)), t = (y & 3) << 2, orilla = y > y1 - 3; for (let x = Math.max(0, Math.round(a)), f = y * W; x < x1; x += 1) if ((x - a > g && b - x > g && !orilla) || TRAMA[t | (x & 3)] < 8) px[f + x] = mez32(px[f + x], 0xff1c0a10, 19); }
}
function charco(x, y, an, al) { const { W, px } = M, a = an / 2, b = al / 2; for (let j = Math.max(0, Math.round(y - b)); j < Math.min(M.H, y + b); j += 1) { const q = 1 - ((j + 0.5 - y) / b) ** 2; if (q <= 0) continue; const d = a * Math.sqrt(q), x1 = Math.min(W, Math.round(x + d)), t = (j & 3) << 2; for (let i = Math.max(0, Math.round(x - d)), f = j * W; i < x1; i += 1) if (Math.abs(i - x) < a * 0.88 || TRAMA[t | (i & 3)] < 8) px[f + i] = mez32(px[f + i], 0xff1c0a10, 19); } } // sombra redonda cuando da vueltas
function faros(s) { // dónde quedan las luces traseras y los escapes en un sprite (se busca una vez)
  if (s.lz) return s.lz; const l = [0, 0, 0], r = [0, 0, 0], e = []; for (let y = 0, i = 0; y < s.h; y += 1) for (let x = 0; x < s.w; x += 1, i += 1) { const c = s.d[i]; if (c === 30 || c === 31) { const q = x < s.ax ? l : r; q[0] += x; q[1] += y; q[2] += 1; } else if (c === 43) { const k = e.find((v) => Math.abs(v[0] / v[2] - x) < s.w * 0.035 + 1); if (k) { k[0] += x; k[1] += y; k[2] += 1; } else e.push([x, y, 1]); } }
  s.lz = { l: [l, r].filter((q) => q[2]).map((q) => [q[0] / q[2], q[1] / q[2]]), e: e.map((q) => [q[0] / q[2], q[1] / q[2]]) }; if (!s.lz.e.length) s.lz.e = [[s.ax, s.h * 0.86]]; return s.lz;
}
function flama(x, y, an, t, semilla) { // fuego del nitro: sale del escape hacia la cámara
  const f = 0.75 + 0.25 * Math.sin(t * 1.7 + semilla), g = an * 0.055, C0 = 0xffffffff, C1 = rgb(120, 250, 255), C2 = rgb(60, 120, 255), C3 = rgb(236, 60, 220);
  luz(x, y + g, g * 5, rgb(90, 130, 255), 0.7 * f); for (let k = 4; k >= 0; k -= 1) { const u = k / 4, r = g * (0.8 + u * 0.9) * (0.85 + 0.3 * Math.sin(t * 2.3 + k * 2 + semilla)), yy = y + g * 0.6 + u * g * 3.2 * f; bolaT(x + Math.sin(t * 1.1 + k * 1.7 + semilla) * u * g * 0.7, yy, r * (1.1 - u * 0.45), k === 4 ? C3 : k >= 2 ? C2 : C1, 15 - u * 5); } bolaT(x, y + g * 0.5, g * 0.75, C0, 18);
}
export const flamaEn = flama;
// c: { z (distancia a la cámara), lat, id, c (pintura), giro (grados extra), freno, nitro, mio, trompo (grados o null), salto }
function pintaAuto(c, t) {
  const q = proyectar(c.lat, c.z); if (!q) return; const { x, y, p, tapa } = q, S = M.S; let an = c.mio ? B.anchoMio() : 480 * p; if (x + an * 1.6 < 0 || x - an * 1.6 > M.W || y - an > tapa) return;
  const n = Math.min(15, Math.round(nieblaEn(c.z) * 15)), noche = A.H.noche;
  if (an < 4) { const g = Math.max(1, Math.round(an)); M.rect(x - g / 2, y - g * 0.7, g, Math.max(1, g * 0.7), palAuto(c.c, false, n, 0)[4]); if (noche > 0.3) { M.punto(x - g / 2, y - g * 0.5, ROJA); M.punto(x + g / 2, y - g * 0.5, ROJA); } return; }
  const rumbo = Math.atan(q.rumbo / 8), lado = Math.atan((x - M.W / 2) / p / (c.z * 8)) * (0.56 + 0.44 * suave((c.z - 160) / 600)), giro = (c.mio ? rumbo * 0.72 - lado * 0.4 : rumbo - lado) * 57.3 + (c.giro || 0); let s, e = 1, esp = false;
  if (c.trompo !== undefined && c.trompo !== null) s = B.vuelta(c.id, c.trompo + giro, B.anchoMio()); if (!s) { if (c.mio) s = B.mio(c.id, giro); else { const r = B.auto(c.id, giro, an); s = r.s; e = r.e; esp = r.espejo; } }
  const w = s.w * e, h = s.h * e, ax = esp ? w - s.ax * e : s.ax * e, xx = Math.round(x - ax), yy = Math.round(y - s.ay * e - (c.salto || 0) * p), llanta = c.vel > 1 ? Math.floor(t / 2) & 1 : 0, cerca = Math.round(noche * luzEn(V.T, V.cam + c.z) * 4);
  if (c.trompo !== undefined && c.trompo !== null) charco(x + (w / 2 - s.ax * e), y - an * 0.03, w * 0.94, an * 0.3); else sombra(c);
  if (c.brillo) luz(x, y - an * 0.05, an * 0.95, c.brillo, 0.6, tapa); // neón bajo el auto
  pinta(s, xx, yy, w, h, palAuto(c.c, c.freno, n, llanta, cerca), tapa, esp);
  const L = faros(s), k = (u) => (esp ? xx + w - 1 - u * e : xx + u * e);
  if ((noche > 0.25 || c.freno) && an > 7) for (const [lx, ly] of L.l) luz(k(lx), yy + ly * e, Math.max(3, an * (c.freno ? 0.24 : 0.16)), ROJA, (c.freno ? 0.85 : 0.5) * (0.35 + 0.65 * noche) * (1 - n / 18), tapa);
  if (c.nitro) L.e.forEach(([lx, ly], i) => { if (an > 26) flama(k(lx), yy + ly * e, an * (L.e.length > 2 ? 0.8 : 1.1), t, i * 2.1 + c.z); else luz(k(lx), yy + ly * e, Math.max(3, an * 0.3), rgb(80, 180, 255), 1, tapa); });
}

// ---------- cables del puente atirantado
function cables(lado, w0) {
  const a = [lado * 1080, 3640, w0 - V.cam]; for (let k = -6; k <= 6; k += 1) {
    if (!k) continue; let z1 = a[2] + k * 270, z0 = a[2], x0 = a[0], h0 = a[1], x1 = lado * 1262, h1 = 190; if (z0 < 90 && z1 < 90) continue;
    const corta = (za, zb) => (90 - za) / (zb - za); if (z0 < 90) { const u = corta(z0, z1); x0 += (x1 - x0) * u; h0 += (h1 - h0) * u; z0 = 90; } else if (z1 < 90) { const u = corta(z1, z0); x1 += (x0 - x1) * u; h1 += (h0 - h1) * u; z1 = 90; }
    let q = proyectar(x0, z0); if (!q) continue; const ax = q.x, ay = q.y - h0 * q.p; q = proyectar(x1, z1); if (!q) continue; const n = Math.min(15, Math.round(nieblaEn(z1) * 15)); M.linea(ax, ay, q.x, q.y - h1 * q.p, NIV[n][K.metal + 3 + (k & 1)], z1 < 700 && M.S > 1 ? 2 : 1);
  }
}

// ---------- efectos de pantalla
const RAYOS = (() => { const r = azarFijo(9); return Array.from({ length: 34 }, () => [r() * Math.PI * 2, r(), 0.5 + r() * 0.9]); })();
export function rayas(fuerza, t, c = 0xffece0) { // líneas de velocidad que salen del punto de fuga
  const { W, H, S, px } = M, cx = W / 2, cy = V.hor + 40 * S; for (const [a, f, v] of RAYOS) { const u = mod(f + t * 0.028 * v, 1), r0 = (0.42 + u * u * 0.9) * H * 0.62, l = (26 + 70 * u) * S * fuerza, ca = Math.cos(a), sa = Math.sin(a) * 1.25, k = suave(u * 3) * fuerza; if (k < 0.1) continue; const col = M.escala(0xff000000 | c, 0.5 * k) & 0xffffff; for (let d = 0; d < l; d += 0.8) { const x = Math.round(cx + ca * (r0 + d)), y = Math.round(cy + sa * (r0 + d)); if (x >= 0 && x < W && y >= 0 && y < H) { const i = y * W + x; px[i] = suma32(px[i], col); if (S > 1 && x + 1 < W && u > 0.5) px[i + 1] = suma32(px[i + 1], col); } } }
}
function lluvia(k, t, vel) {
  const { W, H, S, px } = M, n = Math.round(110 * k), c = 0x4a3a34, inc = 0.16; for (let i = 0; i < n; i += 1) { const v = 15 + (i % 5) * 3, l = Math.round((9 + (i % 5) * 4) * S), ciclo = H + 60, y0 = mod(i * 197.3 + t * v * S * 0.9, ciclo) - 30, x0 = mod(i * 91.7 + Math.floor((i * 197.3 + t * v * S * 0.9) / ciclo) * 53.1 - y0 * inc, W + 40) - 20, abre = ((x0 - W / 2) / W) * (0.25 + vel * 0.012); for (let d = 0; d < l; d += 1) { const x = Math.round(x0 + d * abre), y = Math.round(y0 + d); if (x >= 0 && x < W && y >= 0 && y < H) { const q = y * W + x; px[q] = suma32(px[q], c); } } }
  const r = Math.floor(t / 3); for (let i = 0; i < 26 * k; i += 1) { const h = Math.imul(r * 31 + i * 977, 0x9e3779b1) >>> 0, y = Math.round(V.hor + 30 * S + (((h >>> 8) & 1023) / 1023) ** 1.4 * (H - V.hor - 40 * S)), x = h % W, g = Math.max(1, Math.round(((y - V.hor) / H) * 5 * S)); for (let d = -g; d <= g; d += 1) if (x + d >= 0 && x + d < W && y < H) { const q = (y - Math.abs(d) * 0 - (Math.abs(d) === g ? 1 : 0)) * W + x + d; if (q > 0) px[q] = suma32(px[q], 0x605048); } }
}

// ---------- el cuadro
const LISTAS = new Map();
export function listaDe(m) { let l = LISTAS.get(m.id); if (!l) { l = cosasDe(m, barrera, inicioCurva(m, 3) - 250); LISTAS.set(m.id, l); } return l; }
export const capasDe = (m) => { const s = new Set(['nubes']); for (const [, z] of m.zonas) { if (ZONAS[z].lejos) s.add(ZONAS[z].lejos); if (ZONAS[z].cerca) s.add(ZONAS[z].cerca); } return [...s]; };
const IT = [], IZ = [], DENTRO = [], LEJOS = 12500;
let corre = 0;
// o: { m, dist, x, hora (0-1), t (pasos), autos: [...], quiere, pit, pitW (mi cajón), marcas, sacude, atras, vel, alerta (faltan pits), nitro }
export function escena(o) {
  const { m, dist } = o, S = M.S, T = tablas(m), am = ambiente(m, o.hora), H = am.H, ax = Math.abs(o.x), camX = o.camX === undefined ? o.x * (0.6 + 0.35 * suave((ax - 900) / 800)) : o.camX, atras = o.atras || 0;
  mirar(m, dist - atras, camX, (o.sacude || 0) * S, o.sube || 0); const cam = V.cam, t = o.t, noche = H.noche;
  // la vista gira con las curvas: el horizonte corre hacia el otro lado (exagerado, para que se sienta) y al cerrar la vuelta queda como empezó
  const L = T.L; corre = 95 * S * 2.4e-5 * (rumboDe(T, dist) - (dist / L) * T.rum[T.n]) * 1.05;
  const f = mod(dist + 1700, L) / L, Z = m.zonas, an = 1300 / L; let i = 0; while (i < Z.length - 1 && f >= Z[i + 1][0]) i += 1; const sig = (i + 1) % Z.length, b1 = sig ? Z[sig][0] : 1, b0 = Z[i][0]; let za = T.zonas[i], zb = za, mz = 0;
  if (b1 - f < an) { zb = T.zonas[sig]; mz = 0.5 - (b1 - f) / an / 2; } else if (f - b0 < an) { za = T.zonas[(i + Z.length - 1) % Z.length]; mz = 0.5 + (f - b0) / an / 2; }
  fondo({ H, horiz: V.hor, corre, t, pal: PAL, za, zb, mz, nuevo: am.nuevo });
  suelo({ quiere: o.quiere, pit: o.pit, t, luzAuto: o.mio === false ? null : { x: o.x, fuerza: o.faros === undefined ? 1 : o.faros }, marcas: o.marcas, calidad: o.calidad });
  // cosas a la vista, de cerca a lejos
  IT.length = 0; IZ.length = 0; const lista = listaDe(m); for (let v = Math.floor((cam + 80) / L), f = Math.floor((cam + LEJOS) / L); v <= f; v += 1) { const b = v * L - cam; for (const q of lista) { const z = q.w + b; if (z > 86 && z < LEJOS) { IT.push(q); IZ.push(z); } } }
  DENTRO.length = 0; for (const c of o.autos) if (c.z > 86 && c.z < 16000) DENTRO.push(c); for (const p of PARTES) { const z = p.w - cam; if (z > 86 && z < 6000) DENTRO.push({ z: z - 1, parte: p }); } DENTRO.sort((a, b) => a.z - b.z);
  let j = IT.length - 1, d = DENTRO.length - 1; const kj = (z) => muestraDe(z); let kI = j >= 0 ? kj(IZ[j]) : -1, kD = d >= 0 ? kj(DENTRO[d].z) : -1; const arcos = [];
  for (let k = V.n - 2; k >= 0; k -= 1) {
    arcos.length = 0; while (j >= 0 && kI >= k) { if (IT[j].arco) arcos.push(j); else pintaCosa(IT[j], IZ[j], t); j -= 1; kI = j >= 0 ? kj(IZ[j]) : -1; }
    if (V.z[k] < 9500) { valla(k, -1, PAL, noche); valla(k, 1, PAL, noche); }
    let a = 0; while (d >= 0 && kD >= k) { while (a < arcos.length && IZ[arcos[a]] > DENTRO[d].z) { pintaArco(IT[arcos[a]], IZ[arcos[a]], o); a += 1; } const c = DENTRO[d]; if (c.parte) pintaParte(c.parte); else if (c.mec) pintaMecanico(c); else pintaAuto(c, t); d -= 1; kD = d >= 0 ? kj(DENTRO[d].z) : -1; }
    for (; a < arcos.length; a += 1) pintaArco(IT[arcos[a]], IZ[arcos[a]], o);
  }
  if (m.id !== 'montana') for (const q of lista) if (q.arco === 'torrePuente') { const z = mod(q.w - cam + 2600, L) - 2600; if (z < 90 && z > -1900) { cables(-1, cam + z); cables(1, cam + z); } } // la torre ya pasó, pero sus cables siguen arriba
  if (o.nitro > 0) rayas(o.nitro, t, 0xffe8c0); if (H.lluvia > 0.05) lluvia(H.lluvia, t, o.vel || 0);
}
function pintaCosa(q, z, t) {
  const p0 = V.PZ / z, al = B.altoCosa(q.tipo, q.v, q.esp) * q.escala; if (al * p0 < 2.4) return; const r = proyectar(q.lat, z); if (!r) return; const { x, y, p, tapa } = r, h = al * p; if (y - h > tapa || y - h > M.H) return;
  const s = B.cosaLista(q.tipo, q.v, h, q.esp); if (!s) return; const w = (h * s.w) / s.h, x0 = x - (s.ax * w) / s.w; if (x0 > M.W || x0 + w < 0) { if (q.tipo !== 'farol') return; }
  const viento = q.tipo === 'palmera' ? Math.sin(t * 0.035 + q.w * 0.01) * h * 0.014 : q.tipo === 'bandera' ? Math.sin(t * 0.12 + q.w) * h * 0.006 : 0; pinta(s, x0, y - h, w, h, NIV[Math.min(15, Math.round(nieblaEn(z) * 15))], tapa, false, viento);
  if (q.tipo === 'farol') luzFarol(s, x0, y - h, w, h, p, y, tapa);
}
function pintaArco(q, z, o) {
  const tipo = `a_${q.arco}`, r = proyectar(0, z); if (!r) return; const { x, y, p, tapa } = r, h = B.altoCosa(tipo, q.dato, false) * p; if (h < 4 || y - h > tapa) return; if (q.arco === 'torrePuente') { cables(-1, V.cam + z); cables(1, V.cam + z); }
  const s = B.cosaLista(tipo, q.dato, h, false); if (!s) return; const w = (h * s.w) / s.h, n = Math.min(15, Math.round(nieblaEn(z) * 15)); pinta(s, x - w / 2, y - h, w, h, NIV[n], tapa);
  const no = A.H.noche; if (q.arco === 'neon' && no > 0.3) { const c = [rgb(255, 60, 200), rgb(60, 230, 240), rgb(150, 90, 255)][q.dato % 3]; for (let k = 1; k < 8; k += 1) { const a = (Math.PI * k) / 8; luz(x - Math.cos(a) * w * 0.45, y - h * 0.12 - Math.sin(a) ** 0.5 * h * 0.8, Math.max(4, 260 * p), c, 0.42, tapa); } }
  if ((q.arco === 'pits' || q.arco === 'pits3') && o.alerta) { const c = Math.floor(o.t / 10) % 2 ? rgb(255, 170, 40) : rgb(255, 60, 40); for (let k = 0; k < 7; k += 1) luz(x - w * 0.46 + (w * 0.92 * k) / 6, y - h * 0.94, Math.max(3, 150 * p), c, 0.9, tapa); } // luces que avisan: te toca parar
  if (q.arco === 'meta' && no > 0.2) for (let k = 0; k < 5; k += 1) luz(x - w * 0.42 + (w * 0.84 * k) / 4, y - h * 0.98, Math.max(3, 170 * p), rgb(255, 240, 200), 0.5 * no, tapa);
}
// Mecánicos en el cajón mientras te atienden: van en la lista de lo que está dentro de la ruta, así el auto los tapa o ellos al auto
const CUADRILLA = [[-330, 64, 0], [262, 58, 1], [-336, -46, 2], [268, -38, 3]].map(([dx, dz, v]) => ({ dx, dz, v, z: 0, mec: true }));
export function mecanicos(lista, w, cam, t, activo) { for (const q of CUADRILLA) { q.z = w - cam + q.dz; q.salto = activo ? Math.abs(Math.sin(t * 0.25 + q.v * 1.4)) * 26 : 0; q.tipo = activo && Math.floor(t / 7 + q.v) % 2 ? 'mecB' : 'mecA'; lista.push(q); } }
function pintaMecanico(q) { const r = proyectar(PIT_X + q.dx, q.z); if (!r) return; const h = 470 * r.p, s = B.cosaLista(q.tipo, q.v, h, false); if (!s) return; const w = (h * s.w) / s.h; pinta(s, r.x - w / 2, r.y - h - q.salto * r.p, w, h, NIV[0], r.tapa, q.dx > 0); }
export const corrimiento = () => corre;
export { CARROCERIAS, V, PJ };
