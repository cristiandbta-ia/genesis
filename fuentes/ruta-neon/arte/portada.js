// Persever Z · el malecón de la portada, el letrero y el auto de exhibición (portada, garaje, podio y premios usan el mismo).
import * as M from './marco.js';
import { rgb, mez32, mod, TRAMA, luz } from './marco.js';
import * as B from './almacen.js';
import { ambiente, paletaActual, reflejo, faros, flamaEn, sombra as pisa, COLOR, COLOR2 } from './escena.js';
import { fondo } from './cielos.js';
import { ZONAS } from './escenarios.js';
import { paletaAuto, modeloDe } from './autos.js';
import { luzPiso } from './estilo.js';
import { ancho } from './letras.js';
import { C, CROMO, brillo, R, L, texto, entra, aparece } from './ui.js';
import { MAPAS, AUTOS } from '../datos.js';

export const CABECEO = 11, ANCHO_GARAJE = () => Math.round(104 * M.S);
const PAL = new Uint32Array(192);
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
  const S = M.S, x = Math.round(cx * S - s.ax), y = Math.round((cy - salto) * S - s.ay), pal = paletaAuto(COLOR[look[0]], COLOR2[look[0]], { amb, luces: 0.8, freno: false, rin: look[2] || 0, cal: look[8] || 0, t }, PAL), piso = luzPiso(look[5], t), h = s.huella[0], px = x + (h[0] + h[2] + h[4] + h[6]) / 4, py = y + salto * S + (h[1] + h[3] + h[5] + h[7]) / 4; // px, py: el centro del auto en el piso
  if (sombra) pisa(s, x, y + salto * S, s.w, s.h, false, 0, M.H, piso ? mez32(0xff18060c, piso, 6) : 0xff18060c); if (piso) luz(px, py, s.w * 0.66, piso, 0.7);
  if (sombra) pisa(s, x, y + salto * S, s.w, s.h, false, 1, M.H, 0xff18060c);
  if (espejo) reflejo(s, x, Math.round(cy * S) + 1, s.w, s.h, pal, M.H, 0, espejo); M.pinta(s, x, y, s.w, s.h, pal); if (quema >= 0) faros(s).e.forEach(([ex, ey], i) => flamaEn(x + ex, y + ey, an, t, i * 2, quema)); if (luces) for (const [lx, ly] of lucesDelanteras(s)) { const z = an / 104; luz(x + lx, y + ly, 25 * z, rgb(255, 240, 190), 0.92); luz(x + lx, y + ly, 9 * z, rgb(255, 255, 240), 1); M.rectA(x + lx - 32 * z, y + ly - 0.5 * S, 64 * z, Math.max(1, S), 0xffe0f4ff, 9); }
  return s;
}
// Un auto chico, solo si ya está dibujado; si no, lo pide y mientras tanto no aparece
export function mini(id, look, grados, cx, cy, an, t, { amb = [1, 0.97, 1.06], luces = false, urgente = true } = {}) { const j = pideVuelta(id, an, CABECEO, grados); if (!B.listo(j.k)) { B.pedir([j], urgente); return false; } exhibe(id, look, grados, cx, cy, t, { ancho: an, amb, luces }); return true; }
export const pedirPortada = () => { B.pedir([{ k: `C|nubes|${M.S}`, t: 'capa', n: 'nubes', S: M.S }, { k: `C|ciudad|${M.S}`, t: 'capa', n: 'ciudad', S: M.S }], true); B.pedirPista([{ tipo: 'palmera', v: 0 }, { tipo: 'palmera', v: 1 }, { tipo: 'palmera', v: 2 }, { tipo: 'farol', v: 0 }, { tipo: 'farol', v: 0, esp: true }], [], true); };

// Letrero: PERSEVER en cromo y la Z de la pantalla de carga (carga.webp): bloque con canto, marco de cromo, vidrio magenta y rayos que la recorren.
// ZF: contorno de su cara, en décimas de unidad · ZR: rayos [ancho, color, puntos…]; los de afuera se salen de la letra
const ZF = [[290, 0], [857, 0], [367, 570], [777, 570], [627, 727], [0, 727], [504, 155], [147, 155]], ZW = 85.7, ZH = 72.7, FONDO = [2.2, 5];
const ZR = [[1, [[700, 78], [610, 170], [570, 200], [552, 290], [470, 350], [350, 420], [300, 510], [282, 560], [165, 618], [140, 680]]], [1, [[290, 128], [345, 65], [452, 112], [530, 62], [600, 40], [630, -20], [664, -62], [712, -46], [792, -106]]], [1, [[300, 688], [370, 660], [438, 632], [520, 664], [600, 590], [690, 488], [742, 508], [828, 426]]], [2, [[250, 418], [232, 362], [330, 296], [470, 330], [520, 400], [600, 412], [640, 356], [700, 340], [682, 240]]]];
function mete(l, d) { // el mismo contorno, d hacia adentro (negativo: hacia afuera)
  const n = l.length, q = l.map((a, i) => { const b = l[(i + 1) % n], x = b[0] - a[0], y = b[1] - a[1], g = Math.hypot(x, y); return [-y / g, x / g, (a[0] * -y + a[1] * x) / g + d]; });
  return l.map((_, i) => { const a = q[(i + n - 1) % n], b = q[i], D = a[0] * b[1] - a[1] * b[0]; return [(a[2] * b[1] - a[1] * b[2]) / D, (a[0] * b[2] - a[2] * b[0]) / D]; });
}
const ZC = [-13, 0, 24, 34, 44, 54].map((d) => mete(ZF, d).map((p) => [p[0] / 10, p[1] / 10]));
const PLATA_Z = [rgb(250, 252, 255), rgb(206, 226, 255), rgb(150, 170, 232), rgb(226, 236, 255), rgb(176, 150, 226), rgb(236, 226, 255)];
function zeta(x, y, k, on, t) { // (x, y): esquina de arriba a la izquierda de su cara; k: tamaño
  const S = M.S, cara = (n, c, dx = 0, dy = 0) => { const l = []; for (const p of ZC[n]) l.push((x + (p[0] + dx) * k) * S, (y + (p[1] + dy) * k) * S); M.poligono(l, c); }, n = Math.ceil(FONDO[1] * k * S);
  if (on) { const u = 0.13 + 0.03 * Math.sin(t * 0.1); for (const [a, b] of [[34, 8], [52, 8], [70, 8], [56, 24], [44, 38], [30, 52], [14, 65], [34, 65], [54, 65]]) brillo(x + a * k, y + b * k, 25 * k, C.mag, u); }
  for (let i = 0; i <= n; i += 1) cara(0, C.tinta, (FONDO[0] * i) / n, (FONDO[1] * i) / n); // orilla oscura
  for (let i = n; i > 0; i -= 1) { const v = i / n; cara(1, v > 0.86 ? (on ? rgb(255, 86, 200) : rgb(120, 50, 130)) : v > 0.7 ? rgb(122, 34, 142) : v > 0.3 ? rgb(66, 34, 124) : rgb(96, 66, 168), FONDO[0] * v, FONDO[1] * v); } // canto
  { const { W, px } = M, alto = ZH * k * S, corre = Math.floor(t * 0.05); cara(1, PLATA_Z[0]); for (let j = 0; j < alto; j += 1) { const f = (Math.round(y * S) + j) * W, c = PLATA_Z[Math.min(5, Math.floor((j / alto) * 6))], c2 = PLATA_Z[(Math.floor((j / alto) * 12) + corre) % 6]; if (f < 0 || f >= px.length) continue; for (let i = Math.max(0, Math.round(x * S)), fin = Math.min(W, Math.round((x + ZW * k) * S)); i < fin; i += 1) if (px[f + i] === PLATA_Z[0]) px[f + i] = (i + j) % 7 === 0 ? c2 : c; } } // marco de cromo
  cara(2, rgb(74, 18, 92)); cara(3, on ? rgb(255, 128, 216) : rgb(122, 52, 128)); cara(4, on ? rgb(196, 24, 134) : rgb(84, 26, 92)); if (!on) return; cara(5, rgb(232, 44, 160));
  for (const [a, b] of [[62, 11], [42, 38], [18, 62]]) brillo(x + a * k, y + b * k, 13 * k, rgb(255, 120, 200), 0.34);
  // rayos: cambian de forma cada 5 pasos y uno descansa a la vez
  const v = Math.floor(t / 5); ZR.forEach(([tipo, l], r) => { if ((v + r * 3) % 11 < 2) return; const q = l.map((p, i) => { const h = Math.imul(v * 31 + r * 977 + i * 131, 0x9e3779b1) >>> 0; return [x + (p[0] / 10 + ((h & 7) - 3.5) * 0.28) * k, y + (p[1] / 10 + (((h >> 5) & 7) - 3.5) * 0.28) * k]; }), c = tipo === 2 ? rgb(90, 214, 255) : rgb(255, 122, 226);
    for (let i = 0; i < q.length; i += 1) brillo(q[i][0], q[i][1], 6 * k, c, 0.42); for (let i = 1; i < q.length; i += 1) L(q[i - 1][0], q[i - 1][1], q[i][0], q[i][1], tipo === 2 ? rgb(130, 228, 255) : rgb(255, 190, 240), 1.5 * k); for (let i = 1; i < q.length; i += 1) L(q[i - 1][0], q[i - 1][1], q[i][0], q[i][1], C.blanco, 0.7 * k); });
}
export function letrero(t, y = 52, k = 1) {
  const e = entra(t, 4, 22), on = t > 74 || (t > 34 && [1, 0, 0, 1, 0, 1, 1, 0, 1, 1][Math.floor((t - 34) / 4) % 10]), falla = t > 200 && mod(t, 610) < 9 && Math.floor(t / 3) % 2;
  const o = { g: 0.23, i: 0.2 }; let ts = 50 * k; while (ancho('PERSEVER', { ...o, t: ts }) > 254 * k) ts -= 0.5;
  const w = ancho('PERSEVER', { ...o, t: ts }), z = ts / 42, x0 = 180 - (w + (ZW - 15) * z) / 2 + 1, y0 = y + 24, zx = x0 + w - 15 * z, zy = y0 - 22 * z;
  texto('PERSEVER', x0 - (1 - e) * 330, y0, { ...o, t: ts, c: CROMO, b: C.tinta, bg: 3, so: rgb(46, 60, 190), sf: 4 });
  const a = aparece(t, 16, 24), ly = y0 + ts + 8, largo = (zx - x0 - 3 * z) * a; const fin = zx - 3 * z; R(fin - largo, ly - 1.5, largo, 8, C.tinta); R(fin - largo + 2, ly, largo - 4, 2.4, C.mag); R(fin - largo + 2, ly + 3.6, largo - 4, 2, C.cian);
  if (a > 0.9) for (let q = 0; q < 7; q += 1) brillo(x0 + 16 + (q * (zx - x0 - 24)) / 6, ly + 2, 18, C.cian, 0.15);
  zeta(zx, zy, z, on && !falla, t);
  if (t > 60) { const s = 'GRAN PREMIO AMÉRICA LATINA', p = { t: 10 * k, g: 0.18, e: 2.6 * k }; while (ancho(s, p) > 326 * k) p.e -= 0.1; texto(s, 180, ly + 17, { ...p, al: 'c', c: C.blanco, b: C.tinta, bg: 1.6 }); }
}
// auto: { modelo, look }. giro: grados del auto estacionado
export function malecon(t, auto, { giro = 214, previo = null } = {}) {
  horaPortada = horaDe(t); const am = ambiente(MAPAS[0], horaPortada), S = M.S, Z = ZONAS.puente, c = COLOR[auto.look[0]]; fondo({ H: am.H, horiz: HOR * S, corre: M.W * 0.06 + Math.sin(t * 0.002) * 6 * S, t, pal: paletaActual(), za: Z, zb: Z, mz: 0, nuevo: am.nuevo }); mar(t); piso(t, 182, 392, mez32(rgb(c[0], c[1], c[2]), C.cian, 12));
  dibujaCosa('farol', 0, 72, PISO + 6, 176, false, t); dibujaCosa('farol', 0, 288, PISO + 6, 176, true, t); dibujaCosa('palmera', 1, 34, PISO + 16, 236, false, t, 1); dibujaCosa('palmera', 0, 328, PISO + 18, 250, false, t, 1); dibujaCosa('palmera', 2, -6, PISO + 60, 330, false, t, 1); dibujaCosa('palmera', 1, 372, PISO + 66, 320, false, t, 1);
  exhibe(auto.modelo, auto.look, giro, 180, 398, t, { salto: Math.floor(t / 5) % 2 ? 0.4 : 0, previo });
}
