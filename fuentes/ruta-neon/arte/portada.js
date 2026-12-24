// Persever Z · el malecón de la portada, el letrero y el auto de exhibición (portada, garaje, podio y premios usan el mismo).
import * as M from './marco.js';
import { rgb, mez32, mod, TRAMA, luz } from './marco.js';
import * as B from './almacen.js';
import { ambiente, paletaActual, reflejo, faros, flamaEn, COLOR, COLOR2 } from './escena.js';
import { fondo } from './cielos.js';
import { ZONAS } from './escenarios.js';
import { paletaAuto, modeloDe } from './autos.js';
import { luzPiso } from './estilo.js';
import { trazosDe, ancho } from './letras.js';
import { C, CROMO, brillo, R, L, texto, entra, aparece } from './ui.js';
import { MAPAS, AUTOS } from '../datos.js';

export const CABECEO = 11, ANCHO_GARAJE = () => Math.round(104 * M.S);
const PAL = new Uint32Array(128);
// ---------- el malecón de la portada: cielo, mar, barda, piso mojado, palmeras y el auto estacionado de tres cuartos
const HOR = 296, ORILLA = 338, PISO = 350;
function mar(t) { // refleja el cielo, con olas y el camino de luz del sol
  const { W, S, px } = M, h0 = Math.round(HOR * S), h1 = Math.round(ORILLA * S), A = rgb(26, 26, 92), A2 = rgb(18, 16, 72), D = rgb(255, 226, 190);
  for (let y = h0; y < h1; y += 1) { const d = y - h0, u = d / (h1 - h0), ym = Math.max(0, h0 - 2 - Math.round(d * 2.1)), v = Math.imul(y * 7919 + Math.floor(t * 0.05 + y * 0.6), 0x27d4eb2d) >>> 0, corre = Math.round(Math.sin(t * 0.05 + d * 0.9) * (1 + u * 4) * S), fm = ym * W, f = y * W, c = v & 4 ? A : A2, k = 9 + Math.round(u * 8); for (let x = 0; x < W; x += 1) { const xs = x + corre; px[f + x] = mez32(px[fm + (xs < 0 ? 0 : xs >= W ? W - 1 : xs)], c, k); }
    const an = (16 + 60 * u) * S; for (let q = 0; q < 5; q += 1) { const r = Math.imul(v + q * 977, 0x9e3779b1) >>> 0, x = Math.round(W / 2 + (((r >>> 6) & 1023) / 1023 - 0.5) * 2 * an), l = 2 + ((r >>> 20) % Math.round(3 + 9 * u * S)); if (x > 0 && x + l < W) for (let i = 0; i < l; i += 1) px[f + x + i] = mez32(px[f + x + i], D, 18); } }
}
let PISO_B = null, pisoFila = 0; M.alCambiar(() => { PISO_B = null; }); // el piso ya pintado: cada cuadro se rehace una parte y lo demás se copia
function filasPiso(desde, hasta, y0) {
  const { W, S, px } = M, hor = Math.round(HOR * S), n = ambiente(MAPAS[0], horaPortada).H.amb, c0 = rgb(58 * n[0] | 0, 48 * n[1] | 0, 92 * n[2] | 0), c1 = rgb(76 * n[0] | 0, 62 * n[1] | 0, 112 * n[2] | 0), ra = rgb(214 * n[0] | 0, 204 * n[1] | 0, 238 * n[2] | 0);
  for (let y = desde; y < hasta; y += 1) {
    const z = 26000 / (y - hor), f = (y - y0) * W, tr = (y & 3) << 2, d = y - y0, ym = Math.max(0, hor - Math.round(d * 0.8) - 8 * S | 0), v = Math.imul(Math.floor(z * 0.6) ^ 0x51f3, 0x27d4eb2d) >>> 0, corre = ((v >> 6) & 7) - 3, refl = Math.max(0, 11 - Math.round(d / (13 * S))), fila = Math.floor(z / 46) & 1, paso = 1 / (((y - hor) / (300 * S)) * S), raya = z < 250 && z > 62; let u = (-W / 2) * paso;
    for (let x = 0; x < W; x += 1, u += paso) { const k = ((Math.floor(u / 58 + 100) + fila) & 1) * 6 + ((v >> (x & 7)) & 1) * 2; let c = TRAMA[tr | (x & 3)] < k ? c1 : c0; if (raya) { const m = (u + 3075) % 150; if (m < 5 || m > 145) c = ra; } if (refl) { const xs = x + corre; c = mez32(c, px[ym * W + (xs < 0 ? 0 : xs >= W ? W - 1 : xs)], refl); } PISO_B[f + x] = c; }
  }
}
function piso(t, cx, cy, luzC) { // explanada mojada con cajones pintados y el brillo del neón
  const { W, H, S, px } = M, y0 = Math.round(PISO * S), mg = rgb(255, 60, 190), n = Math.ceil((H - y0) / 12); if (!PISO_B || PISO_B.length !== (H - y0) * W) { PISO_B = new Uint32Array((H - y0) * W); filasPiso(y0, H, y0); } else { filasPiso(y0 + pisoFila, Math.min(H, y0 + pisoFila + n), y0); pisoFila = y0 + pisoFila + n >= H ? 0 : pisoFila + n; } px.set(PISO_B, y0 * W);
  luz(cx * S, cy * S, 150 * S, luzC, 0.5 + 0.06 * Math.sin(t * 0.06)); luz(cx * S, (cy + 4) * S, 100 * S, mg, 0.26);
  // barda del malecón con tubo de neón
  R(0, ORILLA - 3, 360, PISO - ORILLA + 4, rgb(64, 40, 96)); R(0, ORILLA - 3, 360, 1.4, rgb(196, 150, 214)); R(0, ORILLA + 2, 360, 1, rgb(40, 24, 70)); for (let k = 0; k < 13; k += 1) R(k * 30 + 6, ORILLA, 18, 9, rgb(48, 28, 78)); R(0, PISO, 360, 1.2, rgb(90, 240, 246)); for (let k = 0; k < 9; k += 1) brillo(k * 45, PISO, 26, C.cian, 0.24);
}
function dibujaCosa(tipo, v, x, yb, alto, esp, t, k = 0) { const S = M.S, h = alto * S, s = B.cosaLista(tipo, v, h, esp); if (!s) return; const w = (h * s.w) / s.h, x0 = x * S - (s.ax * w) / s.w; M.pinta(s, x0, yb * S - h, w, h, paletaActual(), M.H, false, k ? Math.sin(t * 0.03 + x) * h * 0.012 : 0); if (tipo === 'farol') { const lx = x0 + (s.luzX * w) / s.w, ly = yb * S - h + (s.luzY * h) / s.h; M.cono(lx, ly, yb * S, alto * 0.24 * S, rgb(255, 200, 110), 0.34); luz(lx, ly, alto * 0.12 * S, rgb(255, 210, 130), 0.9); } }
let horaPortada = 0.6; const horaDe = (t) => 0.62 + 0.1 * Math.sin(t * 0.0012);
// ---------- auto de exhibición: el dibujo más cercano de la vuelta completa, con las luces delanteras encendidas y su luz de piso
const pideVuelta = (id, an, cab, grados) => { const i = Math.round(mod(grados, 360) / 15) % 24; return { k: `V|${id}|${an}|${i}|${cab}`, t: 'auto', id, g: i * 15, a: an, c: cab }; };
export const modeloAuto = (k, look) => modeloDe(AUTOS[k].cuerpo, look);
function lucesDelanteras(s) { if (s.ld) return s.ld; const g = []; for (let y = 0, i = 0; y < s.h; y += 1) for (let x = 0; x < s.w; x += 1, i += 1) if (s.d[i] === 48 || s.d[i] === 49) { const q = g.find((v) => Math.abs(v[0] / v[2] - x) < s.w * 0.07 + 2); if (q) { q[0] += x; q[1] += y; q[2] += 1; } else g.push([x, y, 1]); } s.ld = g.filter((q) => q[2] > 3).map((q) => [q[0] / q[2], q[1] / q[2]]); return s.ld; }
// id: modelo; look: adornos (pintura, vinil, rines…). previo: modelo que se deja puesto mientras se forja el nuevo.
export function exhibe(id, look, grados, cx, cy, t, { ancho: an = ANCHO_GARAJE(), cab = CABECEO, amb = [0.86, 0.8, 1], luces = true, salto = 0, previo = null, sombra = true, espejo = 0, quema = -1 } = {}) {
  let s = B.vuelta(id, grados, an, cab); if (!s && previo) { B.pedir([pideVuelta(id, an, cab, grados)], true); s = B.vuelta(previo, grados, an, cab); } if (!s) { const j = pideVuelta(id, an, cab, grados); B.enSincronia(true); B.pedir([j]); B.enSincronia(false); s = B.listo(j.k); }
  const S = M.S, x = Math.round(cx * S - s.ax), y = Math.round((cy - salto) * S - s.ay), pal = paletaAuto(COLOR[look[0]], COLOR2[look[0]], { amb, luces: 0.8, freno: false, rin: look[2] || 0, cal: look[8] || 0, t }, PAL), a = s.w * 0.46, yy = cy * S, piso = luzPiso(look[5], t), q = an / (104 * S), e = 9 * q * S; if (piso) luz(cx * S, yy, s.w * 0.72, piso, 0.7);
  if (sombra) for (let j = -e * 0.8; j < e; j += 1) { const k = 1 - (j / e) ** 2; if (k > 0) { const d = a * Math.sqrt(k); M.rectA(cx * S - d + (s.w / 2 - s.ax), yy + j - e / 3, d * 2, 1, piso ? mez32(0xff18060c, piso, 9) : 0xff18060c, 21); } }
  if (espejo) reflejo(s, x, Math.round(cy * S) + 1, s.w, s.h, pal, M.H, 0, espejo); M.pinta(s, x, y, s.w, s.h, pal); if (piso) luz(cx * S, yy + e * 0.6, s.w * 0.4, piso, 0.4); if (quema >= 0) faros(s).e.forEach(([ex, ey], i) => flamaEn(x + ex, y + ey, an, t, i * 2, quema)); if (luces) for (const [lx, ly] of lucesDelanteras(s)) { const z = an / 104; luz(x + lx, y + ly, 25 * z, rgb(255, 240, 190), 0.92); luz(x + lx, y + ly, 9 * z, rgb(255, 255, 240), 1); M.rectA(x + lx - 32 * z, y + ly - 0.5 * S, 64 * z, Math.max(1, S), 0xffe0f4ff, 9); }
  return s;
}
// Un auto chico, solo si ya está dibujado; si no, lo pide y mientras tanto no aparece
export function mini(id, look, grados, cx, cy, an, t, { amb = [1, 0.97, 1.06], luces = false, urgente = true } = {}) { const j = pideVuelta(id, an, CABECEO, grados); if (!B.listo(j.k)) { B.pedir([j], urgente); return false; } exhibe(id, look, grados, cx, cy, t, { ancho: an, amb, luces }); return true; }
export const pedirPortada = () => { B.pedir([{ k: `C|nubes|${M.S}`, t: 'capa', n: 'nubes', S: M.S }, { k: `C|ciudad|${M.S}`, t: 'capa', n: 'ciudad', S: M.S }], true); B.pedirPista([{ tipo: 'palmera', v: 0 }, { tipo: 'palmera', v: 1 }, { tipo: 'palmera', v: 2 }, { tipo: 'farol', v: 0 }, { tipo: 'farol', v: 0, esp: true }], [], true); };

// Letrero: PERSEVER en cromo y una Z de neón que titila al encender y suelta chispas
const Z = trazosDe('Z'), INC = 0.18;
function zeta(x, y, u, on, t) {
  const px = (p) => [x + p[0] * u + (12 - p[1]) * INC * u, y + p[1] * u], l = (g, c) => { for (const q of Z) for (let k = 1; k < q.length; k += 1) { const [ax, ay] = px(q[k - 1]), [bx, by] = px(q[k]); L(ax, ay, bx, by, c, g); } };
  l(13 * u / 6.7, C.tinta); if (!on) { l(7, rgb(96, 34, 92)); l(2.4, rgb(150, 70, 140)); return; }
  for (const q of Z) for (let k = 1; k < q.length; k += 1) { const [ax, ay] = px(q[k - 1]), [bx, by] = px(q[k]); for (let s = 0; s <= 4; s += 1) brillo(ax + ((bx - ax) * s) / 4, ay + ((by - ay) * s) / 4, 3.3 * u, C.mag, 0.13); }
  l(9 * u / 6.7, rgb(226, 24, 156)); l(6 * u / 6.7, rgb(255, 96, 206)); l(2.4 * u / 6.7, rgb(255, 236, 250));
  if (mod(t, 96) < 14) { const v = Math.floor(t / 4); let [ax, ay] = px([8, 0]); for (let k = 1; k <= 7; k += 1) { const [bx0, by] = px([8 - (8 * k) / 7, (12 * k) / 7]), bx = bx0 + (((v * 7 + k * 13) % 9) - 4) * u * 0.32; L(ax, ay, bx, by, rgb(150, 230, 255), 2.2); L(ax, ay, bx, by, C.blanco, 0.9); ax = bx; ay = by; } }
}
export function letrero(t, y = 52, k = 1) {
  const e = entra(t, 4, 22), on = t > 74 || (t > 34 && [1, 0, 0, 1, 0, 1, 1, 0, 1, 1][Math.floor((t - 34) / 4) % 10]), falla = t > 200 && mod(t, 610) < 9 && Math.floor(t / 3) % 2;
  const o = { g: 0.23, i: 0.2 }; let ts = 50 * k; while (ancho('PERSEVER', { ...o, t: ts }) > 258 * k) ts -= 0.5;
  const w = ancho('PERSEVER', { ...o, t: ts }), u = (ts * 1.75) / 12, x0 = 180 - (w + u * (8 + 12 * INC)) / 2 + 1, y0 = y + 24, zx = x0 + w - 1, zy = y0 + ts - u * 12 + 10;
  texto('PERSEVER', x0 - (1 - e) * 330, y0, { ...o, t: ts, c: CROMO, b: C.tinta, bg: 3, so: rgb(46, 60, 190), sf: 4 });
  const a = aparece(t, 16, 24), ly = y0 + ts + 8, largo = (zx - x0) * a; R(zx - largo, ly - 1.5, largo, 8, C.tinta); R(zx - largo + 2, ly, largo, 2.4, C.mag); R(zx - largo + 2, ly + 3.6, largo, 2, C.cian);
  if (a > 0.9) for (let q = 0; q < 7; q += 1) brillo(x0 + 16 + (q * (zx - x0 - 24)) / 6, ly + 2, 18, C.cian, 0.15);
  zeta(zx, zy, u, on && !falla, t);
  if (t > 60) { const s = 'GRAN PREMIO AMÉRICA LATINA', p = { t: 10 * k, g: 0.18, e: 2.6 * k }; while (ancho(s, p) > 326 * k) p.e -= 0.1; texto(s, 180, ly + 17, { ...p, al: 'c', c: C.blanco, b: C.tinta, bg: 1.6 }); }
}
// auto: { modelo, look }. giro: grados del auto estacionado
export function malecon(t, auto, { giro = 214, previo = null } = {}) {
  horaPortada = horaDe(t); const am = ambiente(MAPAS[0], horaPortada), S = M.S, Z = ZONAS.puente, c = COLOR[auto.look[0]]; fondo({ H: am.H, horiz: HOR * S, corre: M.W * 0.06 + Math.sin(t * 0.002) * 6 * S, t, pal: paletaActual(), za: Z, zb: Z, mz: 0, nuevo: am.nuevo }); mar(t); piso(t, 182, 392, mez32(rgb(c[0], c[1], c[2]), C.cian, 12));
  dibujaCosa('farol', 0, 72, PISO + 6, 176, false, t); dibujaCosa('farol', 0, 288, PISO + 6, 176, true, t); dibujaCosa('palmera', 1, 34, PISO + 16, 236, false, t, 1); dibujaCosa('palmera', 0, 328, PISO + 18, 250, false, t, 1); dibujaCosa('palmera', 2, -6, PISO + 60, 330, false, t, 1); dibujaCosa('palmera', 1, 372, PISO + 66, 320, false, t, 1);
  exhibe(auto.modelo, auto.look, giro, 180, 398, t, { salto: Math.floor(t / 5) % 2 ? 0.4 : 0, previo });
}
