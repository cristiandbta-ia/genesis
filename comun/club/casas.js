// Las casas de las guilds: casas de barrio latino, con azotea, rejas, macetas y bugambilias. Crecen en cinco niveles según su renombre
// y toman los colores del emblema. El tamaño de la guild no cambia el dibujo.
import { rnd, lerp, estrella, mz, TAU } from '../perfil3d/formas.js';
import { temaDe, llena, estante, huacal, colgante, gato, pieza3, ICONO, MINI } from './minis.js';
import { LADO } from './mapa.js';

export const ORO = '#E9B04A'; export const OROL = '#FFE28A'; export const JADE = '#63D4AA'; export const CORAL = '#FF8463'; export const CREMA = '#F6EAD8'; export const NOCHE = '#2A1A4E'; export const LUZ = '#FFDDA0';
export const HOJA = '#3E8A6E'; export const HOJAB = '#5BAE8D'; export const BUGA = '#D9488E'; export const BUGAB = '#F07AB0'; export const TALA = '#2F63A8'; export const BARRO = '#B5623F'; const PIEDRA = '#B9A9D3';
export const arco = (w, h, n = 10) => { const P = [[-w, 0], [-w, h]]; for (let k = 1; k < n; k++) { const a = Math.PI * (1 - k / n); P.push([Math.cos(a) * w, h + Math.sin(a) * w]); } P.push([w, h], [w, 0]); return P; };
// El color que acompaña a cada pared: puertas, toldos y macetas.
const CONTRA = { '#FF8463': '#2B7A66', '#63D4AA': '#C94B5B', '#F0CF8E': '#3B6FA8', '#7A55B5': '#F0B94E', '#3B6FA8': '#FF8463', '#C94B5B': '#F0CF8E', '#2B7A66': '#FF9C6B', '#241645': '#F0B94E', '#F3EAFF': '#3B6FA8', '#D98A2B': '#2B7A66' };
const PARED = { '#241645': '#4B3C98', '#F3EAFF': '#F7EEDF', '#F0CF8E': '#F5C75F' };

/** Mata de bugambilia que sigue una línea. */
export function bugambilia(b, pts, n, ancho = .3) { for (let k = 0; k < n; k++) { const t = rnd(pts.length - 1.001); const i = Math.floor(t); const f = t - i; const p = [0, 1, 2].map((q) => lerp(pts[i][q], pts[i + 1][q], f)); const r = rnd(.13, .24); b.bola(r, p[0] + rnd(-ancho, ancho), p[1] + rnd(-ancho, ancho), p[2] + rnd(0, .16), k % 5 < 2 ? (k % 2 ? HOJA : HOJAB) : k % 3 ? BUGA : BUGAB, { seg: 6, tapa: 4 }); } }
export function maceta(b, x, y, z, s = 1, flor = CORAL) { b.torno([[.13 * s, 0], [.19 * s, .3 * s], [.22 * s, .3 * s], [.22 * s, .38 * s], [0, .38 * s]], x, y, z, BARRO, { seg: 9 }); for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + x * 3; b.bola(.15 * s, x + Math.sin(a) * .12 * s, y + .5 * s + (k % 2) * .07, z + Math.cos(a) * .12 * s, k % 2 ? HOJAB : HOJA, { seg: 6, tapa: 4 }); } for (let k = 0; k < 3; k++) b.bola(.07 * s, x + (k - 1) * .13 * s, y + .66 * s, z + .1 * s, flor, { seg: 6, tapa: 4 }); }
/** Azulejos de talavera en fila. */
export function azulejos(b, x0, x1, y, z, lado = .3, prof = .04) { const n = Math.max(1, Math.round((x1 - x0) / lado)); const w = (x1 - x0) / n; for (let k = 0; k < n; k++) { const x = x0 + (k + .5) * w; b.caja(w - .02, lado, prof, x, y, z, k % 2 ? TALA : CREMA, { r: 0, jit: 0 }); b.caja(w * .42, lado * .42, prof, x, y, z + .012, k % 2 ? OROL : TALA, { r: 0, jit: 0, rz: Math.PI / 4 }); } }

function reja(b, x, y, z, w, h, contra) { // ventana alta con reja de fierro
  b.caja(w + .34, h + .34, .12, x, y + h / 2, z, CREMA, { r: .03 }); b.caja(w, h, .08, x, y + h / 2, z + .05, '#FFD28E', { m: 3, r: 0 }); b.caja(.06, h, .05, x, y + h / 2, z + .1, contra, { r: 0 }); b.caja(w, .06, .05, x, y + h * .66, z + .1, contra, { r: 0 });
  const Z = z + .3; for (let k = 0; k <= 5; k++) b.barra(x - w / 2 + k * w / 5, y - .02, Z, x - w / 2 + k * w / 5, y + h, Z, .022, NOCHE, { seg: 4, m: 0 }); for (const q of [.03, .5, .97]) b.barra(x - w / 2 - .04, y + h * q, Z, x + w / 2 + .04, y + h * q, Z, .026, NOCHE, { seg: 4, m: 0 }); b.caja(w + .4, .09, .4, x, y - .1, z + .16, CREMA, { r: 0 });
}
const fachada = (w, h) => { const e = w / 2; const c = (s) => Array.from({ length: 6 }, (_, k) => { const a = k / 5 * Math.PI / 2; return [s * (e * .74 - Math.sin(a) * e * .26), h * .5 + (1 - Math.cos(a)) * h * .5]; }); return [[-e, 0], [-e, h * .5], ...c(-1), [-e * .42, h * 1.12], [e * .42, h * 1.12], ...c(1).reverse(), [e, h * .5], [e, 0]]; };
function pretil(b, w, y, z, pared, contra) { b.caja(w + .34, .2, .5, 0, y, z - .1, CREMA, { r: .03 }); const p = fachada(w, .95); b.placa(p, .26, 0, y + .1, z - .2, pared); b.tubo(p.slice(1, -1).map(([x, q]) => [x, q + y + .12, z - .06]), .075, CREMA, { seg: 5, m: 0 }); for (const s of [-1, 1]) b.torno([[.13, 0], [.2, .14], [.09, .26], [.17, .4], [0, .56]], s * (w / 2 - .14), y + .58, z - .06, contra, { seg: 8 }); }
export function cupula(b, x, y, z, r, oro) { b.torno([[r * 1.12, 0], [r * 1.12, .12], [r, .16], [r, .42], [r * 1.08, .46]], x, y, z, CREMA, { seg: 16 }); b.torno(Array.from({ length: 7 }, (_, k) => { const a = k / 6 * Math.PI / 2; return [Math.cos(a) * r * 1.02 + .02, .46 + Math.sin(a) * r * 1.15]; }), x, y, z, oro ? (s) => (s % 2 ? ORO : '#F8CF70') : (s, k) => ((s + k) % 3 === 0 ? CREMA : (s + k) % 3 === 1 ? TALA : '#3F7CC4'), { seg: 18, m: oro ? 2 : 1 }); b.torno([[.1 * r, 0], [.17 * r, .16 * r], [.06 * r, .3 * r], [.03, .75 * r]], x, y + .44 + r * 1.15, z, OROL, { seg: 8, m: 2 }); }

const H1 = 3.6; const H2 = 2.75; const Z = 2.05; // alto de cada piso y dónde queda la fachada
/** El color de pared y su pareja, para que la tienda de adentro combine. */
export const tonos = (F, T) => { const pared = PARED[F] || F; return { pared, contra: CONTRA[F] || T, zoc: mz(pared, '#2A1036', .38), claro: mz(pared, '#FFF3DC', .3) }; };
const VX0 = -2.85; const VX1 = 1.08; const HONDO = 2.1; // la vitrina: de dónde a dónde, y qué tan honda es la tienda
/** La tienda de adentro, con luz cálida propia: repisas, mostrador, focos y lo que se asoma a la vitrina. */
export function tienda(b, nivel, { fondo: F, tinta: T, tema }) {
  const t = temaDe(tema); const { pared, contra } = tonos(F, T); const zf = Z - HONDO + .02; const w = 6.3; const papel = mz(pared, '#FFE3B0', .55); const papel2 = mz(pared, '#FFE3B0', .4); const M = '#A8663F'; const MO = '#7A452A';
  for (let k = 0; k < 19; k++) b.caja(6.06 / 19, 3, .04, -3.03 + (k + .5) * 6.06 / 19, 1.75, zf, k % 2 ? papel : papel2, { r: 0 }); b.caja(6.06, .08, .06, 0, 1.2, zf + .03, M, { r: 0 }); b.caja(6.06, .9, .05, 0, .75, zf + .02, mz(contra, '#FFE3B0', .15), { r: 0 });
  for (let k = 0; k < 9; k++) b.caja(6.06, .05, HONDO / 9 - .012, 0, .3, zf + (k + .5) * HONDO / 9, k % 2 ? '#C58A55' : '#B87A48', { r: 0 }); b.caja(6.06, .05, HONDO, 0, 3.24, zf + HONDO / 2, '#D9A066', { r: 0 }); for (let k = 0; k < 4; k++) b.caja(.12, .12, HONDO, -2.4 + k * 1.6, 3.12, zf + HONDO / 2, MO, { r: 0 }); for (const s of [-1, 1]) b.caja(.04, 2.9, HONDO, s * 3.0, 1.75, zf + HONDO / 2, papel2, { r: 0 });
  // Repisas del fondo y de los lados
  estante(b, -1.62, .32, zf + .22, 2.3, 2.55, 5, t.minis, { madera: M, fondo: mz(MO, '#FFB870', .25), alto: 1.2 }); estante(b, .52, 1.42, zf + .2, 1.66, 1.45, 3, t.minis, { madera: M, fondo: mz(MO, '#FFB870', .25), alto: 1.2 });
  b.entra(-2.82, .32, zf + 1.2, 0, Math.PI / 2, 0); estante(b, 0, 0, 0, 1.3, 2, 4, t.minis, { madera: MO, fondo: M, prof: .26, alto: 1.15 }); b.sale();
  b.entra(2.84, 1.2, zf + 1.1, 0, -Math.PI / 2, 0); for (const y of [0, .55, 1.1]) { b.caja(1.2, .05, .28, 0, y, 0, M, { r: 0 }); llena(b, -.56, .56, y + .025, .02, t.minis, { alto: 1.15 }); } b.sale(); b.caja(.9, 1.1, .34, 2.05, .85, zf + .22, contra, { r: 0 }); b.caja(1, .06, .42, 2.05, 1.42, zf + .22, M, { r: 0 }); llena(b, 1.62, 2.5, 1.45, zf + .22, t.minis, { alto: 1.4, hueco: 0 }); b.caja(.7, .5, .04, 2.05, 2.35, zf + .04, '#E9B04A', { r: 0 }); b.caja(.58, .38, .05, 2.05, 2.35, zf + .05, ['#5FC0D6', '#F2A1C0', '#3E9C7C', '#FFB98A'][nivel % 4], { r: 0 }); b.bola(.08, 2.1, 2.42, zf + .06, '#FFE28A', { seg: 7, tapa: 5 });
  // Mostrador con la pieza grande
  b.caja(2.2, .72, .5, -.35, .68, zf + 1.1, contra, { r: 0 }); for (let k = 0; k < 4; k++) b.caja(.44, .5, .03, -1.18 + k * .55, .68, zf + 1.36, mz(contra, '#FFE3B0', .3), { r: 0 }); b.caja(2.36, .08, .62, -.35, 1.08, zf + 1.1, M, { r: 0 }); llena(b, -1.45, -.75, 1.12, zf + 1.12, t.minis, { alto: 1.25, hueco: 0 }); llena(b, -.1, .75, 1.12, zf + 1.05, t.minis, { alto: 1.25 });
  // Repisa de la vitrina, a la calle
  b.caja(VX1 - VX0, .07, .56, (VX0 + VX1) / 2, .9, Z - .34, M, { r: 0 }); b.entra(-.9 + .02, .935, Z - .34); b.estira(1.45, 1.45, 1.45); pieza3(b, t.id, 0, 0, 0); b.sale(); b.sale(); llena(b, VX0 + .1, -1.5, .935, Z - .3, t.minis, { alto: 1.55, hueco: .06 }); llena(b, -.3, nivel % 2 ? .95 : .35, .935, Z - .3, t.minis, { alto: 1.55, hueco: .06 }); if (nivel % 2 === 0) gato(b, .7, .935, Z - .34, ['#E9A25A', '#4A3A5C', '#F1E4D2'][nivel % 3], 1.35, -.5);
  for (const x of [-2.1, -.35, 1.95]) colgante(b, x, 3.08, zf + 1.35, [contra, '#E9B04A', '#C94B5B'][x > 1 ? 2 : x > -1 ? 1 : 0], .32);
}
export function casa(b, nivel, { fondo: F, tinta: T, tema }) {
  const n = nivel; const t = temaDe(tema); const { pared, contra, zoc, claro } = tonos(F, T); const w = 6.3; const d = 5.2; const cz = Z - d / 2; const VC = (VX0 + VX1) / 2; const VW = VX1 - VX0;
  // Banqueta con azulejos
  b.caja(LADO - .1, .16, LADO - .1, 0, .08, 0, '#8E7DB4', { r: .03 }); b.caja(LADO - .1, .06, 1.62, 0, .17, 2.86, PIEDRA, { r: .02 }); azulejos(b, -3.6, 3.6, .1, LADO / 2 - .03, .2, .04); for (const x of [-2.4, 0, 2.4]) b.caja(.04, .02, 1.6, x, .205, 2.86, '#8E7DB4', { r: 0 });
  // Planta baja: un cascarón con el frente abierto
  b.caja(w, H1, d - HONDO, 0, H1 / 2 + .16, cz - HONDO / 2, pared, { r: .04 }); for (const s of [-1, 1]) b.caja(.12, H1, HONDO, s * (w / 2 - .06), H1 / 2 + .16, Z - HONDO / 2, pared, { r: 0 }); b.caja(w, .5, HONDO, 0, H1 - .09, Z - HONDO / 2, pared, { r: 0 });
  for (const s of [-1, 1]) { b.caja(.06, .95, d + .06, s * w / 2, .63, cz, zoc, { r: 0 }); b.caja(.1, .08, d + .1, s * w / 2, 1.13, cz, CREMA, { r: 0 }); }
  for (const [x, a] of [[-3, .32], [1.22, .28], [2.95, .42]]) { b.caja(a, H1, .22, x, H1 / 2 + .16, Z - .06, claro, { r: .02 }); b.caja(a + .06, .95, .26, x, .63, Z - .06, zoc, { r: .02 }); } b.caja(w, .9, .22, 0, H1 - .3, Z - .06, pared, { r: 0 }); b.caja(VW, .7, .22, VC, .5, Z - .06, zoc, { r: 0 }); for (const y of [.36, .62]) azulejos(b, VX0 + .02, VX1 - .02, y, Z + .06, .26, .03);
  // Marco grueso de madera de la vitrina
  b.caja(VW + .1, .12, .34, VC, .88, Z + .02, contra, { r: .02 }); b.caja(VW + .1, .12, .3, VC, 2.86, Z, contra, { r: .02 }); for (const x of [VX0, VX1]) b.caja(.13, 2, .3, x, 1.86, Z, contra, { r: .02 }); for (const q of [1 / 3, 2 / 3]) b.caja(.06, 1.94, .1, VX0 + VW * q, 1.86, Z + .04, contra, { r: 0 }); b.caja(VW, .06, .1, VC, 2.42, Z + .04, contra, { r: 0 });
  // Puerta de madera y vidrio, entornada
  b.caja(1.42, .1, .5, 2.07, .22, Z + .2, CREMA, { r: .02 }); for (const x of [1.42, 2.72]) b.caja(.12, 2.62, .28, x, 1.5, Z, contra, { r: .02 }); b.caja(1.42, .12, .28, 2.07, 2.82, Z, contra, { r: .02 }); b.entra(1.48, .22, Z + .06, 0, -.62, 0); for (const x of [.06, 1.1]) b.caja(.12, 2.5, .07, x, 1.27, 0, contra, { r: 0 }); for (const y of [.42, 1.12, 2.46]) b.caja(1.16, y < .5 ? .76 : .12, .07, .58, y, 0, contra, { r: 0 }); b.caja(.8, .4, .03, .58, .44, .04, mz(contra, '#170A2C', .2), { r: 0 }); b.caja(.05, 1.3, .05, .58, 1.8, 0, contra, { r: 0 }); b.bola(.05, 1.06, 1.2, .07, ORO, { m: 2, seg: 7, tapa: 5 }); b.caja(.42, .26, .02, .58, 1.6, .05, CREMA, { r: 0, rz: .06 }); b.sale();
  // Letrero de fachada (el nombre va pintado aparte) y letrero que sobresale, apenas chueco
  b.caja(4.1, .62, .14, VC, 3.2, Z + .13, mz(contra, '#170A2C', .12), { r: .03 }); b.caja(4.2, .07, .2, VC, 3.53, Z + .13, ORO, { r: .02, m: 2 }); b.caja(4.2, .07, .2, VC, 2.89, Z + .15, ORO, { r: .02, m: 2 });
  b.tubo([[2.95, 3.28, Z + .05], [2.95, 3.32, Z + .5], [2.95, 3.3, Z + 1.02]], .035, NOCHE, { seg: 5, m: 0 }); b.tubo([[2.95, 2.9, Z + .05], [2.95, 3.02, Z + .3], [2.95, 3.28, Z + .6]], .022, NOCHE, { seg: 4, m: 0 }); b.entra(2.95, 2.78, Z + .68, 0, Math.PI / 2, .05); b.barra(-.14, .5, 0, -.14, .3, 0, .01, NOCHE, { seg: 3, m: 0 }); b.barra(.14, .5, 0, .14, .3, 0, .01, NOCHE, { seg: 3, m: 0 }); b.cil(.33, .33, .07, 0, 0, 0, CREMA, { seg: 18, rx: Math.PI / 2 }); b.dona(.33, .035, 0, 0, 0, ORO, { a: 5, b: 18, m: 2 }); for (const s of [-1, 1]) { b.entra(0, 0, 0, 0, s > 0 ? 0 : Math.PI, 0); ICONO[t.id](b, .07); b.sale(); } b.sale();
  // Lo que sale a la banqueta
  huacal(b, -2.3, .2, 2.62, t.minis, .08); b.entra(-1.42, .2, 2.66, .16, -.1, 0); huacal(b, 0, .02, 0, t.minis); b.sale(); if (n > 1) { b.caja(.72, .3, .44, -2.26, .35, 3.12, '#C08A4E', { r: 0, ry: .1 }); }
  b.entra(.42, .2, 2.78, -.14, .22, 0); b.caja(.62, .86, .05, 0, .5, 0, '#A8663F', { r: 0 }); b.caja(.52, .7, .02, 0, .54, .03, '#2F4A46', { r: 0 }); for (let k = 0; k < 3; k++) b.caja(.34 - k * .07, .035, .01, -.03 + k * .02, .7 - k * .13, .045, [CREMA, OROL, BUGAB][k], { r: 0, rz: .04 }); b.sale();
  maceta(b, -3.2, .2, 3.2, 1.15, OROL); maceta(b, 3.2, .2, 2.75, 1, CORAL); maceta(b, 1.2, .2, 2.5, .8, BUGAB);
  for (const s of [-1, 1]) { b.entra(s * (w / 2 + .02), 0, cz - .75, 0, s * Math.PI / 2, 0); b.caja(1.3, 1.6, .08, 0, 2.1, 0, CREMA, { r: 0 }); b.caja(1, 1.3, .06, 0, 2.1, .04, '#FFD28E', { m: 3, r: 0 }); for (const q of [-1, 1]) b.caja(.42, 1.4, .06, q * .88, 2.1, .03, contra, { r: 0 }); b.caja(1, .06, .05, 0, 2.2, .08, contra, { r: 0 }); b.caja(.06, 1.3, .05, 0, 2.1, .08, contra, { r: 0 }); b.caja(1.4, .3, .36, 0, 1.24, .16, BARRO, { r: 0 }); for (let k = 0; k < 4; k++) b.bola(.16, -.48 + k * .32, 1.46, .2, k % 2 ? HOJAB : [CORAL, BUGAB][k >> 1], { seg: 6, tapa: 4 }); b.sale(); }
  if (n >= 2) { // toldo, faroles y bugambilia
    const N = 12; for (let k = 0; k < N; k++) { const a = VW + .1; b.superficie(1, 3, (u, v) => { const x = VX0 - .05 + (k + u) * a / N; const q = v * 1.2; return [x, 2.84 - Math.sin(q) * .05 - v * .3, Z + .16 + Math.sin(q) * .74]; }, k % 2 ? CREMA : contra, { grosor: .03, inv: true }); b.bola(.13, VX0 - .05 + (k + .5) * a / N, 2.48, Z + .85, k % 2 ? CREMA : contra, { seg: 6, tapa: 4 }); }
    for (const x of [-3.02, 1.22]) { b.tubo([[x, 2.1, Z + .06], [x, 2.36, Z + .3], [x, 2.22, Z + .4]], .025, NOCHE, { seg: 4, m: 0 }); b.torno([[.06, -.06], [.14, 0], [.16, .24], [.05, .3]], x, 1.92, Z + .4, LUZ, { seg: 7, m: 3 }); }
    bugambilia(b, [[3.2, .4, Z + .1], [3.22, 2, Z + .12], [3.1, 3, Z + .16], [2, 3.5, Z + .2]], 30, .2); maceta(b, 3.25, .2, 3.35, 1.3, BUGAB);
  }
  let y = H1 + .22; let fz = Z; let W = w;
  if (n >= 3) { // segundo piso con balcón corrido
    b.caja(w + .36, .2, .9, 0, y - .04, Z, CREMA, { r: .03 }); const D2 = 4.5; W = 6; fz = Z - .5; b.caja(W, H2, D2, 0, y + H2 / 2, fz - D2 / 2, n > 3 ? claro : pared, { r: .04 }); for (const s of [-1, 1]) b.caja(.3, H2, .14, s * (W / 2 - .1), y + H2 / 2, fz + .02, CREMA, { r: 0 });
    for (const x of [-1.9, 0, 1.9]) { b.placa(arco(.62, 1.3, 9), .12, x, y + .06, fz + .02, CREMA); b.placa(arco(.48, 1.28, 9), .08, x, y + .08, fz + .08, '#FFD28E', { m: 3 }); b.barra(x, y + .08, fz + .14, x, y + 1.8, fz + .14, .028, contra, { seg: 4, m: 0 }); b.barra(x - .48, y + 1.1, fz + .14, x + .48, y + 1.1, fz + .14, .028, contra, { seg: 4, m: 0 }); for (const s of [-1, 1]) b.caja(.3, 1.5, .05, x + s * .8, y + .86, fz + .1, contra, { r: 0 }); }
    for (const s of [-1, 1]) { b.entra(s * (W / 2 + .02), y, fz - D2 / 2, 0, s * Math.PI / 2, 0); b.placa(arco(.62, 1.1, 8), .08, 0, .5, 0, CREMA); b.placa(arco(.48, 1.08, 8), .06, 0, .56, .04, '#FFD28E', { m: 3 }); b.caja(.06, 1.5, .05, 0, 1.32, .08, contra, { r: 0 }); b.caja(1.5, .12, .3, 0, .46, .12, CREMA, { r: 0 }); b.sale(); }
    const B = Z + .36; b.barra(-w / 2 - .1, y + .86, B, w / 2 + .1, y + .86, B, .045, ORO, { seg: 6, m: 2 }); for (let k = 0; k <= 20; k++) b.barra(-w / 2 - .06 + k * (w + .12) / 20, y + .06, B, -w / 2 - .06 + k * (w + .12) / 20, y + .86, B, .02, NOCHE, { seg: 4, m: 0 }); for (let k = 0; k < 6; k++) b.dona(.15, .02, -2.6 + k * 1.04, y + .46, B + .01, ORO, { a: 4, b: 10, m: 2 });
    for (let k = 0; k < 9; k++) { const x = -2.8 + k * .7; b.bola(.2, x, y + .16, B + .08, k % 2 ? HOJA : HOJAB, { seg: 6, tapa: 4 }); b.bola(.1, x + .1, y + .26, B + .16, [CORAL, BUGAB, OROL][k % 3], { seg: 6, tapa: 4 }); if (k % 2) b.esf(.08, .24, .08, x, y - .1, B + .12, HOJAB, { seg: 5, tapa: 5 }); }
    y += H2 + .06;
  }
  pretil(b, W, y, fz + .02, pared, contra);
  // La azotea: tinaco, ropa tendida y macetas
  if (n < 5) b.torno([[.5, 0], [.5, .72], [.42, .82], [.42, .9], [.2, 1.04], [.2, 1.12], [0, 1.12]], -W / 2 + .9, y + .1, fz - 2.9, NOCHE, { seg: 14 });
  if (n < 4) { const q = fz - 2.4; for (const x of [.2, W / 2 - .3]) b.barra(x, y, q, x, y + 1.5, q, .03, BARRO, { seg: 4, m: 0 }); b.barra(.2, y + 1.42, q, W / 2 - .3, y + 1.42, q, .014, CREMA, { seg: 4, m: 0 }); for (const [x, c, l] of [[.7, CREMA, .7], [1.3, contra, .5], [1.86, CORAL, .62], [2.35, '#7FB6D9', .46]]) b.caja(.44, l, .03, x, y + 1.42 - l / 2, q, c, { r: 0 }); }
  if (n >= 4) { // mirador con cúpula de azulejo
    const x = W / 2 - 1.05; const q = fz - 1.25; b.caja(1.9, .16, 1.9, x, y + .1, q, CREMA, { r: .03 }); for (const s of [-1, 1]) for (const t of [-1, 1]) b.caja(.3, 1.5, .3, x + s * .72, y + .9, q + t * .72, pared, { r: .03 }); b.bola(.22, x, y + 1.02, q, LUZ, { m: 3, seg: 9, tapa: 7 }); b.caja(1.8, .34, 1.8, x, y + 1.72, q, pared, { r: .03 }); b.caja(2, .14, 2, x, y + 1.94, q, CREMA, { r: .03 }); cupula(b, x, y + 1.98, q, .86, false);
    bugambilia(b, [[-W / 2 + .1, y - 2.6, fz + .1], [-W / 2 + .2, y - .4, fz + .12], [-1.2, y + .1, fz + .14]], 30);
  }
  if (n >= 5) { // cúpula dorada
    const x = -.85; const q = fz - 2.35; b.torno([[1.6, 0], [1.6, .24], [1.42, .3], [1.42, 1.3], [1.6, 1.38]], x, y + .02, q, claro, { seg: 20 }); for (let k = 0; k < 8; k++) { const a = (k + .5) / 8 * TAU; b.entra(x + Math.sin(a) * 1.42, y + .42, q + Math.cos(a) * 1.42, 0, a, 0); b.placa(arco(.24, .4, 6), .08, 0, 0, 0, '#FFD28E', { m: 3 }); b.sale(); } cupula(b, x, y + 1.36, q, 1.42, true);
    
  }
}
/** Dónde va el emblema en la fachada: x, y, z y tamaño. */
/** Dónde va pintado el nombre de la guild: x, y, z, ancho y alto. */
export const LETRERO_EN = [(VX0 + VX1) / 2, 3.21, Z + .21, 3.9, .5];
export const EMBLEMA_EN = (n) => (n >= 3 ? [0, H1 + H2 + .98, Z - .5 + .13, 1.02] : [0, H1 + .92, Z + .13, 1.02]);
/** Un lote libre: terreno con cuerda, letrero y flores silvestres. */
export function lote(b) {
  b.caja(LADO - .1, .16, LADO - .1, 0, .08, 0, '#8E7DB4', { r: .03 }); b.caja(LADO - .5, .06, LADO - .5, 0, .17, -.1, '#5FA587', { r: 0 }); azulejos(b, -3.6, 3.6, .1, LADO / 2 - .03, .2, .04); const e = 2.9; for (const [x, z] of [[-e, -e], [e, -e], [-e, e], [e, e], [0, -e], [-e, 0], [e, 0]]) { b.cil(.06, .08, .8, x, .56, z, '#9A5B3F', { seg: 7 }); b.bola(.1, x, 1, z, LUZ, { seg: 7, tapa: 5, m: 3 }); }
  for (const [x0, z0, x1, z1] of [[-e, e, -e, 0], [-e, 0, -e, -e], [-e, -e, 0, -e], [0, -e, e, -e], [e, -e, e, 0], [e, 0, e, e]]) b.tubo(Array.from({ length: 7 }, (_, k) => { const t = k / 6; return [lerp(x0, x1, t), .84 - Math.sin(t * Math.PI) * .2, lerp(z0, z1, t)]; }), .03, CORAL, { seg: 5, m: 0 });
  for (let k = 0; k < 26; k++) { const x = rnd(-2.6, 2.6); const z = rnd(-2.6, 2.4); b.bola(rnd(.09, .2), x, .26, z, k % 3 ? (k % 2 ? HOJA : HOJAB) : [CORAL, OROL, BUGAB][Math.floor(k / 3) % 3], { seg: 6, tapa: 4 }); }
  for (const s of [-1, 1]) b.cil(.06, .07, 1.6, s * .8, .9, 1.7, '#9A5B3F', { seg: 7 }); b.caja(2.2, 1, .12, 0, 1.6, 1.74, CREMA, { r: .04 }); b.caja(2, .8, .04, 0, 1.6, 1.81, TALA, { r: 0 }); b.caja(.12, .46, .04, 0, 1.6, 1.85, CREMA, { r: .01, jit: 0 }); b.caja(.46, .12, .04, 0, 1.6, 1.85, CREMA, { r: .01, jit: 0 });
}
