// El club por dentro: una tienda en miniatura abierta al frente, como un book nook. Aquí está lo que no se mueve, más los estandartes y las luces.
// Usa las mismas formas y la misma pintura de línea gruesa que tu personaje en 3D (comun/perfil3d).
import { THREE, B, semilla, rnd, lerp, estrella, mz, suave, TAU } from '../perfil3d/formas.js';
import { ambiente, toon, contorno, pieza, C3, U } from '../perfil3d/toon.js';
import { SALA, MESA, SILLAS, MAQUINAS, CACERIAS, MOSTRADOR } from './mapa.js';
import { tonos, maceta, azulejos, bugambilia, arco } from './casas.js';
import { temaDe, llena, estante, huacal, colgante, gato, pieza3 } from './minis.js';

const g = Math.PI / 180;
const ORO = '#E9B04A'; const OROL = '#FFE28A'; const JADE = '#63D4AA'; const CORAL = '#FF8463'; const CREMA = '#F1E4D2';
const MURO = '#6B52A6'; const MUROB = '#54408A'; const PIEDRA = '#AC9CCB'; const PIEDRAO = '#8D7CB2'; const NOCHE = '#2A1A4E'; const MADERA = '#9A5B3F'; const LUZ = '#FFDDA0';
export const LUCES = { sol: [-.45, .82, .5], luz: '#FFF0DC', som: '#2C1556', hon: '#1E0B3E', bri: '#FFE6C4', nie: '#7D4C8E', nd: [34, 95], rim: '#FFA77E', kr: .22, ks: .4 };
const P0 = { r: 0 }; const ROBLE = '#A8663F'; const NOGAL = '#7A452A';
const aqui = (b, grados, r, y = 0) => b.entra(Math.sin(grados * g) * r, y, -Math.cos(grados * g) * r, 0, -grados * g, 0);

/** Pisos, paredes, vigas y tapanco. La caja de la miniatura, con su canto de madera a la vista. */
function cascaron(b, { pared, contra, claro }) {
  const { x: X, fondo: F, frente: Z, alto: H, tapanco: T } = SALA; const L = Z - F; const zc = (Z + F) / 2; const alta = mz(pared, '#FFF1DA', .7); const alta2 = mz(pared, '#FFF1DA', .62); const lam = mz(contra, '#3A1A3A', .12);
  semilla(31); b.caja(X * 2 + .6, .3, L + .5, 0, -.17, zc, NOGAL, { r: .03 }); const n = 24; for (let k = 0; k < n; k++) { const w = X * 2 / n; let z = F; while (z < Z) { const l = Math.min(rnd(1.6, 3.4), Z - z); b.caja(w - .02, .03, l - .02, -X + (k + .5) * w, 0, z + l / 2, ['#B87A48', '#C58A55', '#AD6F40', '#BE8350'][Math.floor(rnd(4))], P0); z += l; } }
  // Orilla de talavera y tapete de la entrada
  for (let k = 0; k < 44; k++) for (const q of [Z - .22, F + .9]) if (q > 0 || Math.abs(k - 21.5) > 5) b.caja(.38, .034, .38, -X + .42 + k * .397, .006, q, [TALAV, CREMA, '#3F7CC4', CREMA][k % 4], P0);
  b.caja(2.4, .035, 1.3, 0, .02, 6.2, contra, P0); b.caja(2.1, .036, 1, 0, .024, 6.2, mz(contra, '#FFE3B0', .3), P0);
  // Paredes: lambrín de madera abajo, papel tapiz arriba
  const muro = (cx, cz, l, ry) => { b.entra(cx, 0, cz, 0, ry, 0); const m = Math.round(l / .5); for (let k = 0; k < m; k++) { const w = l / m; const x = -l / 2 + (k + .5) * w; b.caja(w + .004, H, .3, x, H / 2, -.15, k % 2 ? alta : alta2, P0); b.caja(w - .05, 1.02, .05, x, .62, .02, lam, P0); } b.caja(l, .14, .1, 0, .07, .04, NOGAL, P0); b.caja(l, .09, .14, 0, 1.18, .05, ROBLE, P0); b.caja(l, .18, .2, 0, H - .02, .02, ROBLE, P0); b.caja(l, .06, .26, 0, H + .09, .04, ORO, { r: 0, m: 2 }); b.sale(); };
  muro(0, F, X * 2, 0); muro(-X, zc, L, Math.PI / 2); muro(X, zc, L, -Math.PI / 2);
  for (const s of [-1, 1]) { b.caja(.42, H + .5, .42, s * (X + .1), H / 2 + .1, Z, ROBLE, { r: .04 }); b.caja(.56, .3, .56, s * (X + .1), .14, Z, NOGAL, { r: .04 }); b.bola(.2, s * (X + .1), H + .5, Z, ORO, { m: 2, seg: 10, tapa: 7 }); b.caja(.5, .12, L, s * (X + .1), H + .2, zc, ROBLE, P0); }
  // Vigas con focos
  for (const z of [-3.4, .2, 3.8]) b.caja(X * 2 + .3, .26, .26, 0, H + .02, z, NOGAL, { r: .02 }); for (const x of [-3.2, 3.2]) b.caja(.2, .2, L, x, H + .2, zc, NOGAL, { r: .02 });
  // Tapanco en los dos lados del fondo, con barandal
  for (const s of [-1, 1]) { const c = s * 5.9; const w = 6; b.caja(w, .16, 2.1, c, T, F + 1.05, ROBLE, P0); b.caja(w, .3, .1, c, T - .06, F + 2.1, contra, P0); for (let k = 0; k < 12; k++) b.caja(.3, .12, .05, c - w / 2 + .25 + k * .5, T - .24, F + 2.12, k % 2 ? CREMA : contra, P0); b.barra(c - w / 2, T + .82, F + 2.05, c + w / 2, T + .82, F + 2.05, .045, ORO, { seg: 6, m: 2 }); for (let k = 0; k <= 16; k++) b.barra(c - w / 2 + k * w / 16, T + .08, F + 2.05, c - w / 2 + k * w / 16, T + .8, F + 2.05, .024, NOCHE, { seg: 4, m: 0 }); b.caja(.24, T, .24, s * 3.05, T / 2, F + 2, ROBLE, { r: .02 }); b.caja(.34, .2, .34, s * 3.05, .1, F + 2, NOGAL, { r: .02 }); b.tubo([[s * 3.05, T - .7, F + 2], [s * 3.3, T - .3, F + 2], [s * 3.75, T - .1, F + 2]], .06, ROBLE, { seg: 5, m: 0 }); }
  // Ventanas redondas a la noche
  for (const s of [-1, 1]) { b.entra(s * (X - .02), 3.3, -1.2, 0, -s * Math.PI / 2, 0); b.cil(.86, .86, .06, 0, 0, .02, '#3A2A78', { seg: 24, rx: Math.PI / 2 }); b.bola(.2, .28, .26, .04, '#FFE9B8', { seg: 10, tapa: 7, m: 3 }); for (let k = 0; k < 9; k++) b.caja(.035, .035, .02, rnd(-.55, .55), rnd(-.3, .6), .07, OROL, { r: 0, m: 3, rz: .8 }); b.placa([[-.8, -.3], [-.4, -.02], [-.1, -.24], [.3, .06], [.8, -.28], [.6, -.6], [0, -.84], [-.6, -.6]], .02, 0, 0, .06, '#5B3E96'); b.dona(.9, .1, 0, 0, .06, ROBLE, { a: 6, b: 26 }); b.barra(-.86, 0, .1, .86, 0, .1, .03, ROBLE, { seg: 4, m: 0 }); b.barra(0, -.86, .1, 0, .86, .1, .03, ROBLE, { seg: 4, m: 0 }); b.caja(1.5, .1, .3, 0, -1, .12, ROBLE, P0); b.sale(); }
}
const TALAV = '#2F63A8';
/** Escalera de caracol recta al tapanco, con libros en los peldaños. */
function escalera(b) { const { fondo: F, tapanco: T } = SALA; const n = 10; for (let k = 0; k < n; k++) { const y = (k + 1) / n * T; const z = -.5 - k * .36; b.caja(1.05, .08, .42, -8.35, y - .04, z, ROBLE, P0); b.caja(1.05, T / n - .08, .05, -8.35, y - T / n / 2 - .04, z + .17, k % 2 ? TALAV : CREMA, P0); if (k % 3 === 1) llena(b, -8.8, -8.4, y, z, ['pila', 'planta', 'vela'], { alto: 1.2, hueco: 0 }); } b.placa([[.32, 0], [4, T], [4, T - .3], [.75, 0]], .08, -7.78, 0, 0, NOGAL, { ry: Math.PI / 2 }); b.barra(-7.78, .9, -.4, -7.78, T + .85, -4.1, .04, ORO, { seg: 5, m: 2 }); for (let k = 0; k < 6; k++) b.barra(-7.78, .3 + k * .56, -.6 - k * .66, -7.78, 1.05 + k * .58, -.6 - k * .66, .02, NOCHE, { seg: 4, m: 0 }); }
/** Lo que llena el fondo: repisas con la mercancía del tema, chimenea, libreros y el tapanco habitado. */
function mercancia(b, t, { contra, pared }, nivel) {
  const { fondo: F, tapanco: T } = SALA; semilla(61); const osc = mz(NOGAL, '#FFB870', .2);
  // Detrás del mostrador
  estante(b, -6.55, .1, F + .3, 2.7, 2.85, 5, t.minis, { madera: ROBLE, fondo: osc, prof: .42, alto: 1.45 }); estante(b, -4.1, .1, F + .3, 1.9, 2.85, 5, t.minis, { madera: ROBLE, fondo: osc, prof: .42, alto: 1.45 });
  // Chimenea con el altar de la guild
  b.torno([[2.3, 0], [2.3, .09], [2.1, .13], [0, .13]], 0, 0, F + .4, '#8D7CB2', { seg: 36 }); b.caja(2.9, 1.9, .7, 0, .95, F + .36, CREMA, { r: .03 }); for (const y of [.25, .5, .75, 1, 1.25, 1.5]) for (const s of [-1, 1]) azulejos(b, s > 0 ? .92 : -1.4, s > 0 ? 1.4 : -.92, y + .02, F + .73, .24, .03); b.placa(arco(.8, .7, 10), .1, 0, .14, F + .7, '#3A1A22'); b.caja(3.2, .14, .95, 0, 1.94, F + .42, ROBLE, { r: .02 });
  for (let k = 0; k < 4; k++) b.cil(.07, .07, .8, -.12 + k * .08, .24 + (k % 2) * .1, F + .84, NOGAL, { seg: 6, rz: Math.PI / 2 + (k - 1.5) * .2 }); for (let k = 0; k < 5; k++) b.cono(.13 - Math.abs(k - 2) * .02, .55 - Math.abs(k - 2) * .13, -.28 + k * .14, .56 - Math.abs(k - 2) * .05, F + .82, k % 2 ? '#FFD36A' : '#FF9A4E', { seg: 5, m: 3 });
  llena(b, -1.5, -.62, 2.01, F + .45, ['copa', 'vela', 'planta'], { alto: 1.6, hueco: 0 }); llena(b, .62, 1.5, 2.01, F + .45, ['vela', 'copa', 'figura'], { alto: 1.6, hueco: 0 }); b.cil(.86, .86, .1, 0, 3.6, F + .1, ROBLE, { seg: 28, rx: Math.PI / 2 }); b.dona(.86, .07, 0, 3.6, F + .16, ORO, { a: 6, b: 32, m: 2 }); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; b.bola(.05, Math.sin(a) * .86, 3.6 + Math.cos(a) * .86, F + .22, OROL, { seg: 6, tapa: 4, m: 3 }); }
  // Libreros del lado derecho, con el tablero de cacerías al frente, y un rincón para leer
  estante(b, 5.55, .1, F + .3, .9, 2.85, 5, ['libros', 'libros', 'pila', 'figura'], { madera: NOGAL, fondo: osc, prof: .42, alto: 1.45 }); estante(b, 7.5, .1, F + .3, 2.8, 2.85, 5, ['libros', 'libros', 'libros', 'cuadro', 'planta', 'pila'], { madera: NOGAL, fondo: osc, prof: .42, alto: 1.45, hueco: .06 }); b.entra(6.55, 0, F + .95, -.17, 0, 0); for (const s of [-1, 1]) b.barra(s * .22, 0, 0, s * .22, 2.7, 0, .03, ROBLE, { seg: 5, m: 0 }); for (let k = 0; k < 8; k++) b.barra(-.22, .3 + k * .31, 0, .22, .3 + k * .31, 0, .022, ROBLE, { seg: 4, m: 0 }); b.sale();
  // Arriba, en el tapanco
  for (const s of [-1, 1]) { estante(b, s * 4.3, T + .08, F + .26, 2, 1.6, 3, s < 0 ? t.minis : ['libros', 'pila', 'reloj', 'cuadro'], { madera: ROBLE, fondo: osc, prof: .34, alto: 1.35 }); b.caja(1.5, .24, .9, s * 7.4, T + .2, F + .8, ROBLE, P0); b.caja(1.46, .2, .84, s * 7.4, T + .4, F + .8, contra, { r: .06 }); for (const q of [-1, 1]) b.caja(.42, .3, .16, s * 7.4 + q * .4, T + .62, F + .5, q > 0 ? OROL : '#D9674C', { r: .05, rx: -.25 }); huacal(b, s * 5.7, T + .08, F + 1.5, t.minis, .2 * s); maceta(b, s * 3.4, T + .08, F + 1.7, .8, '#F07AB0'); }
  gato(b, -7.2, T + .5, F + .95, '#E9A25A', 1.5, .4); for (let k = 0; k < 14; k++) for (const s of [-1, 1]) { const x = s * (3.3 + k * .42); b.bola(rnd(.1, .16), x, T + .02 - (k % 3) * .1, F + 2.2, k % 4 ? (k % 2 ? '#3E8A6E' : '#5BAE8D') : '#D9488E', { seg: 5, tapa: 4 }); if (k % 3 === 0) b.tubo([[x, T, F + 2.2], [x + .03, T - .3, F + 2.24], [x - .02, T - .3 - rnd(.2, .5), F + 2.22]], .03, '#3E8A6E', { seg: 4, m: 0 }); }
  // Repisas altas en los costados
  for (const s of [-1, 1]) { b.entra(s * (SALA.x - .2), 0, 3.05, 0, -s * Math.PI / 2, 0); for (const y of [3.05, 3.8]) { b.caja(5.2, .08, .4, 0, y, 0, ROBLE, P0); llena(b, -2.5, 2.5, y + .04, .02, y < 3.5 ? t.minis : ['libros', 'frasco', 'copa', 'planta', 'cuadro', 'reloj', 'farolito'], { alto: 1.5, hueco: .14 }); for (const q of [-2, 0, 2]) b.placa([[0, 0], [0, -.3], [.3, 0]], .05, q, y - .03, -.1, NOGAL, { ry: -Math.PI / 2 }); } b.sale(); b.caja(1.7, .1, 5.6, s * 8.15, .05, 3.05, NOGAL, P0); }
  // Lámparas
  for (const [x, z, l] of [[-6.4, -3.6, 1.7], [-4.4, -3.6, 1.7], [MESA.x, MESA.z + 2, 1.9], [-3.2, .2, 1.4], [-1.2, 3.8, 1.2], [1.6, 3.8, 1.4]]) { const c = [contra, ORO, '#C94B5B'][Math.abs(Math.round(x)) % 3]; b.entra(x, SALA.alto, z); b.estira(2.1, 1, 2.1); b.barra(0, 0, 0, 0, -l, 0, .01, NOCHE, { seg: 4, m: 0 }); b.torno([[.17, -.26], [.12, -.1], [.03, 0], [0, .02]], 0, -l, 0, c, { seg: 12 }); b.bola(.08, 0, -l - .23, 0, LUZ, { seg: 8, tapa: 6, m: 3 }); b.sale(); b.sale(); }
}
function recepcion(b, t, { contra }) { // mostrador con vitrina llena
  const { x, z, w, h } = MOSTRADOR; semilla(44); b.entra(x, 0, z); b.caja(w * 2, .16, h * 2 + .1, 0, .08, 0, NOGAL, P0); b.caja(w * 2 - .1, .2, h * 2, 0, .26, 0, contra, P0); b.caja(w * 2 - .16, .56, .05, 0, .64, -.3, '#E8C89A', P0); for (const s of [-1, 0, 1]) b.caja(.08, .6, h * 2, s * (w - .09), .66, 0, contra, P0); b.caja(w * 2 - .16, .03, h * 2 - .1, 0, .64, 0, '#E8C89A', P0); for (const y of [.37, .67]) llena(b, -w + .2, w - .2, y, .2, t.minis, { alto: y < .5 ? .85 : .75, hueco: .04 }); b.caja(w * 2 + .1, .1, h * 2 + .16, 0, 1, 0, ROBLE, { r: .03 }); b.caja(w * 2 + .14, .03, h * 2 + .2, 0, .95, 0, ORO, { r: 0, m: 2 });
  b.entra(-1.15, 1.05, 0); b.estira(1.25, 1.25, 1.25); pieza3(b, t.id, 0, 0, 0); b.sale(); b.sale(); b.domo(.12, .11, .2, 1.05, .2, ORO, { m: 2 }); b.bola(.025, .2, 1.18, .2, ORO, { m: 2, seg: 6, tapa: 5 }); b.entra(.75, 1.06, .1, -.2, .15, 0); b.caja(.52, .035, .36, 0, .02, 0, '#C95A48', P0); for (const s of [-1, 1]) b.caja(.23, .04, .31, s * .12, .05, 0, CREMA, { r: 0, rz: -s * .06 }); b.sale(); llena(b, 1.15, 1.85, 1.05, .05, ['ramo', 'dulces', 'vela'], { alto: 1.3, hueco: 0 }); b.sale();
}
function mesa(b) {
  b.entra(MESA.x, 0, MESA.z);
  b.torno([[2.75, 0], [2.75, .05], [2.6, .08], [0, .08]], 0, 0, 0, '#33216A', { seg: 40 }); b.dona(2.62, .05, 0, .08, 0, ORO, { rx: Math.PI / 2, a: 6, b: 48, m: 2 });
  b.torno([[.42, .08], [.36, .16], [.16, .26], [.14, .58], [.34, .68]], 0, 0, 0, NOCHE, { seg: 16 }); b.torno([[.95, .68], [1, .72], [1, .78], [.94, .81], [0, .81]], 0, 0, 0, MADERA, { seg: 32 }); b.torno([[.84, .815], [0, .815]], 0, 0, 0, '#2B7A66', { seg: 28 });
  // El tablero de la mesa: cuatro colores, uno por jugador, y una copa al centro
  ['#FF8463', '#63D4AA', '#F0CF8E', '#9B7BE0'].forEach((col, k) => { const a = (45 + k * 90) * g; b.superficie(8, 1, (u, v) => { const t = a + lerp(-.6, .6, u); const r = lerp(.76, .56, v); return [Math.sin(t) * r, .828, Math.cos(t) * r]; }, col); b.caja(.16, .02, .22, Math.sin(a) * .42, .835, Math.cos(a) * .42, CREMA, { ry: a, r: .005 }); });
  b.torno([[.12, 0], [.12, .04], [.03, .08], [.03, .16], [.13, .27], [.16, .42]], 0, .82, 0, ORO, { seg: 14, m: 2 });
  b.sale();
  SILLAS.forEach((s, k) => { const col = ['#D9674C', '#3E9C7C', '#C99A3E', '#7A55B5'][k]; b.entra(s.x, .08, s.z, 0, s.ry, 0); b.torno([[.26, 0], [.26, .04], [.06, .08], [.06, .3]], 0, 0, 0, NOCHE, { seg: 12 }); b.torno([[.3, .3], [.36, .34], [.36, .42], [.3, .46], [0, .46]], 0, 0, 0, col, { seg: 20 }); b.superficie(12, 5, (u, v) => { const a = lerp(-1.25, 1.25, u); return [Math.sin(a) * .4, .4 + v * (.52 + .1 * Math.cos(a)), -Math.cos(a) * .4]; }, col, { grosor: .08, dentro: mz(col, '#ffffff', .12), inv: true }); b.sale(); });
}
export const COLOR_MAQ = ['#3E9C7C', '#D9674C', '#7A55B5', '#C99A3E', '#3B6FA8', '#C94B5B'];
/** Una máquina del Salón. La pantalla y el letrero van aparte, con la imagen del juego. */
export function maquinita(b, { a, x, z, ry }, col) {
  if (ry === undefined) aqui(b, a, 10.3); else b.entra(x, .1, z, 0, ry, 0); const o = mz(col, '#170A2C', .28); const l = mz(col, '#ffffff', .2);
  const lado = [[-.5, 0], [.42, 0], [.42, .92], [.56, 1.0], [.5, 1.12], [.16, 1.2], [.02, 1.86], [.3, 1.98], [.3, 2.3], [-.5, 2.3]];
  for (const s of [-1, 1]) { b.placa(lado, .1, s * .52, 0, 0, col, { ry: -Math.PI / 2 }); b.placa([[-.3, .3], [.2, .3], [.2, .42], [-.1, .8], [-.3, .8]], .12, s * .52, .1, 0, l, { ry: -Math.PI / 2 }); }
  b.caja(.94, .94, .78, 0, .47, -.02, o, { r: .03 }); b.caja(.94, 1.2, .3, 0, 1.6, -.32, o, { r: .02 }); b.caja(.94, .36, .74, 0, 2.12, -.1, o, { r: .03 }); b.caja(1.16, .07, .86, 0, 2.33, -.1, ORO, { r: .02, m: 2 });
  b.caja(.94, .08, .5, 0, 1.05, .28, NOCHE, { r: .02, rx: .2 }); b.barra(-.24, 1.08, .32, -.24, 1.25, .34, .02, '#C9D3E6', { seg: 6, m: 2 }); b.bola(.058, -.24, 1.27, .34, '#E2503E', { m: 1, seg: 9, tapa: 7 }); [CORAL, JADE, OROL].forEach((c, k) => b.cil(.045, .045, .035, .02 + k * .14, 1.1, .33, c, { seg: 10, m: 1, rx: .2 }));
  b.caja(.34, .24, .03, 0, .62, .385, NOCHE, { r: .01 }); for (const x of [-.07, .07]) b.caja(.05, .1, .02, x, .64, .405, '#FFB870', { m: 3, r: 0 });
  b.sale();
}
const img = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
const plano = (T, w, h, sua = false) => { T.colorSpace = THREE.NoColorSpace; T.anisotropy = 4; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ transparent: sua, uniforms: { uE: { value: T }, uT: U.uT }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform sampler2D uE; varying vec2 u; void main(){ gl_FragColor=texture2D(uE,u); if(gl_FragColor.a<.02) discard; }' })); };
/** La pantalla y el letrero de cada máquina. juegos: { id, nombre, imagen } en el orden de MAQUINAS. */
export async function pantallas(G, juegos, maquinas = MAQUINAS) {
  await Promise.all(maquinas.map(async (q, k) => { const j = juegos[k]; if (!j) return; const h = new THREE.Group(); h.position.set(q.x, q.ry === undefined ? 0 : .1, q.z); h.rotation.y = q.ry === undefined ? -q.a * g : q.ry; G.add(h);
    const l = document.createElement('canvas'); l.width = 256; l.height = 72; const x = l.getContext('2d'); x.fillStyle = '#FFE6B4'; x.fillRect(0, 0, 256, 72); x.fillStyle = '#3A1D5C'; x.font = "700 40px Rubik,system-ui,sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(j.nombre, 128, 38, 236); const c = plano(new THREE.CanvasTexture(l), .86, .24); c.position.set(0, 2.13, .285); h.add(c);
    const i = await img(j.imagen); const p = document.createElement('canvas'); p.width = 256; p.height = 192; const y = p.getContext('2d'); y.fillStyle = '#170A2C'; y.fillRect(0, 0, 256, 192); if (i) y.drawImage(i, 6, 6, 244, 180); const s = plano(new THREE.CanvasTexture(p), .82, .615); s.position.set(0, 1.53, .02); s.rotation.x = -.21; h.add(s); }));
}
function cacerias(b) { // tablero de madera con carteles y la silueta de un monstruo
  b.entra(CACERIAS.x, 0, CACERIAS.z, 0, 0, 0); for (const s of [-1, 1]) { b.cil(.09, .11, 2.7, s * 1.1, 1.35, 0, MADERA, { seg: 8 }); b.bola(.13, s * 1.1, 2.76, 0, ORO, { m: 2, seg: 8, tapa: 6 }); }
  b.caja(2.3, 1.6, .12, 0, 1.55, 0, MADERA, { r: .03 }); b.caja(2.06, 1.36, .06, 0, 1.55, .06, '#3A2868', { r: .02 }); b.caja(2.5, .16, .34, 0, 2.42, .04, '#C94B5B', { r: .04 });
  b.caja(.92, 1.12, .03, -.46, 1.56, .11, CREMA, { r: .01, rz: .03 }); const mono = [[-.3, -.3], [-.34, .02], [-.26, .2], [-.36, .4], [-.16, .28], [0, .33], [.16, .28], [.36, .4], [.26, .2], [.34, .02], [.3, -.3], [.18, -.22], [.06, -.32], [-.06, -.22], [-.18, -.32]]; b.placa(mono, .03, -.46, 1.62, .13, '#7A3F8E', { jit: 0 }); for (const s of [-1, 1]) b.bola(.05, -.46 + s * .12, 1.68, .15, OROL, { m: 3, seg: 8, tapa: 6 }); b.placa([[-.1, 0], [.1, 0], [.06, -.08], [.02, -.02], [-.02, -.08], [-.06, -.02]], .02, -.46, 1.55, .16, CREMA, { jit: 0 });
  for (const [x, y, c, r] of [[.42, 1.86, '#FFD9A8', -.05], [.8, 1.5, '#CFEBDC', .06], [.36, 1.22, '#F7C6B5', .03]]) { b.caja(.4, .46, .02, x, y, .11, c, { rz: r, r: .01 }); b.bola(.03, x, y + .19, .13, '#C94B5B', { seg: 6, tapa: 5, m: 1 }); for (let k = 0; k < 3; k++) b.caja(.26 - k * .05, .03, .01, x - .02, y + .06 - k * .09, .125, NOCHE, { r: 0, rz: r }); }
  b.sale();
}
/** Papel picado y focos, de costado a costado. */
function guirnaldas(b, telas) { const col = [CORAL, OROL, JADE, '#B79BEA', CREMA, '#E5508F']; let c = 0; const X = SALA.x - .3; const Y = SALA.alto - .1;
  for (const [z0, z1, baja] of [[5.6, 5.6, .55], [-1.4, 2.4, .7], [2.4, -1.4, .7]]) { const n = 26; const P = Array.from({ length: n + 1 }, (_, k) => { const t = k / n; return [lerp(-X, X, t), Y - Math.sin(t * Math.PI) * baja, lerp(z0, z1, t)]; }); b.tubo(P, .012, CREMA, { seg: 4, m: 0 }); for (let k = 0; k < n; k++) { const A = P[k]; const Z = P[k + 1]; const q = col[c++ % 6]; const en = (u, v) => [lerp(A[0], Z[0], .06 + u * .88), lerp(A[1], Z[1], u) - .02 - v * .4, lerp(A[2], Z[2], .06 + u * .88)]; for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) if (!(j === 1 && i % 2)) telas.superficie(1, 1, (u, v) => en((i + u) / 5, (j + v) / 3.5), q, { m: 5 }); for (let i = 0; i < 5; i += 2) telas.superficie(1, 1, (u, v) => en((i + lerp(u, .5, v * .8)) / 5, (3 + v * .5) / 3.5), q, { m: 5 }); } }
  for (const z of [3.8, .2, -3.4]) for (let k = 0; k < 17; k++) { const x = -8 + k; b.barra(x, Y, z, x, Y - .16, z, .008, NOCHE, { seg: 3, m: 0 }); b.bola(.06, x, Y - .2, z, LUZ, { m: 3, seg: 6, tapa: 5 }); } }
function afuera(b) { // la calle, para cuando miras hacia la salida
  b.caja(40, .2, 22, 0, -.42, 18.6, '#8E7DB4', P0); for (let k = 0; k < 20; k++) b.caja(1.9, .03, .9, -19 + k * 2, -.3, 9 + (k % 2) * .5, k % 2 ? '#A08BC0' : '#937FB6', P0); b.caja(4, .16, .9, 0, -.24, SALA.frente + .75, CREMA, { r: .02 });
  for (const s of [-1, 1]) { for (const q of [3.4, 7.6]) { b.torno([[.3, 0], [.3, .14], [.2, .24], [.12, .9], [.07, 1.1], [.06, 3.2]], s * q * 1.6, -.3, 13, NOCHE, { seg: 8 }); b.bola(.28, s * q * 1.6, 3.1, 13, LUZ, { m: 3, seg: 9, tapa: 7 }); } maceta(b, s * 2.6, -.3, 8.4, 2, s > 0 ? CORAL : '#F07AB0'); }
}
function lejos(b) {
  // Una ciudad de cúpulas sobre islas que flotan: solo se ve por los arcos.
  semilla(77);
  for (const [a, r, y, e] of [[-46, 46, -7, 1.3], [-22, 62, -4, 1.7], [18, 58, -6, 1.6], [44, 44, -8, 1.2], [68, 50, -5, 1.4], [-72, 52, -6, 1.5], [100, 46, -8, 1.2], [-104, 46, -7, 1.2]]) {
    aqui(b, a, r, y); b.estira(e, e, e); b.torno([[.5, -7], [2.6, -4.4], [5.4, -1.6], [7.4, -.3], [7.2, 0], [0, .1]], 0, 0, 0, '#7B5AA6', { seg: 12, liso: false });
    for (let k = 0; k < 7; k++) { const x = rnd(-5, 5); const z = rnd(-2.4, 2.8); const h = rnd(2, 6.4); const w = rnd(.7, 1.25); const t = ['#A57CC4', '#C58BB4', '#8F6DBB'][k % 3]; b.cil(w * .86, w, h, x, h / 2, z, t, { seg: 10 }); b.torno([[w * 1.05, h], [w * 1.12, h + w * .5], [w * .7, h + w * 1.2], [.08, h + w * 1.9]], x, 0, z, k % 2 ? '#FF9A76' : '#E9B04A', { seg: 10 }); for (let q = 0; q < 3; q++) b.caja(w * .34, .5, .1, x + (q - 1) * w * .5, h * .62, z + w * .86, '#FFDDA0', { m: 3, r: 0 }); }
    b.sale(); b.sale();
  }
}

/** El cielo: degradado de atardecer, estrellas y Saturno. */
export function cielo() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uT: U.uT }, vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 d; uniform float uT; float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
    void main(){ vec3 v=normalize(d); float y=v.y; vec3 c=mix(vec3(1.,.62,.47),vec3(.78,.40,.60),smoothstep(-.06,.12,y)); c=mix(c,vec3(.40,.24,.58),smoothstep(.08,.34,y)); c=mix(c,vec3(.15,.09,.33),smoothstep(.3,.85,y));
    float nb=smoothstep(.45,.75,.5+.5*sin(v.x*7.+sin(y*30.+v.x*4.)*.8))*smoothstep(.2,.05,abs(y-.1)); c=mix(c,vec3(1.,.78,.62),nb*.28);
    vec2 q=vec2(atan(v.x,-v.z)*24.,y*40.); vec2 i=floor(q); float r=h(i); vec2 f=fract(q)-.5-vec2(h(i+3.)-.5,h(i+7.)-.5)*.6; float e=step(.86,r)*smoothstep(.12*r,.02,length(f))*smoothstep(.14,.4,y); c+=vec3(1.,.93,.8)*e*(.7+.3*sin(uT*2.+r*40.));
    vec3 S=normalize(vec3(-.30,.42,-1.)); vec3 R=normalize(cross(S,vec3(0.,1.,0.))),T=cross(R,S); vec2 p=vec2(dot(v,R),dot(v,T))/.115; p=mat2(.93,.36,-.36,.93)*p; if(dot(v,S)>0.){ float l=length(p); float el=length(p*vec2(1.,3.6)); float an=smoothstep(1.32,1.36,el)*(1.-smoothstep(2.05,2.1,el)); float hue=smoothstep(1.62,1.65,el)*(1.-smoothstep(1.72,1.75,el)); float dt=smoothstep(1.,.985,l); vec3 pl=mix(vec3(1.,.80,.55),vec3(.93,.52,.42),smoothstep(-.4,.7,-p.x*.7-p.y*.7)); pl=mix(pl,pl*.9,step(.5,fract(p.y*3.2+.2))); vec3 ani=mix(vec3(1.,.90,.72),vec3(.72,.48,.68),step(.5,fract(el*4.))); float frente=step(p.y,0.); c=mix(c,ani,an*(1.-hue)*(1.-frente)*(1.-dt)); c=mix(c,pl,dt); c=mix(c,ani,an*(1.-hue)*frente); }
    gl_FragColor=vec4(c,1.); }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 20), m); o.frustumCulled = false; o.renderOrder = -1; return o;
}

/** Arma el club. linea: con contorno (se quita en teléfonos lentos). colores: los de la guild y su tema. */
export function sala({ linea = true, colores = { fondo: '#C95A48', tinta: '#F1E4D2' } } = {}) {
  const G = new THREE.Group(); const A = ambiente({ ...LUCES, sol: [.18, .8, .57], som: '#7A3A52', hon: '#3E1A46', nie: '#7D4C8E', ks: .34, kr: .12 }); const mat = toon(A); const lin = contorno(A, { g: .018, min: 1 }); const c = tonos(colores.fondo, colores.tinta); const t = temaDe(colores.tema);
  const pon = (f, { con = linea, sombra = true } = {}) => { semilla(2026); const b = new B({ jit: .012 }); f(b); const p = pieza(b.geo(), mat, con ? lin : null, { sombra }); G.add(p); return p; };
  pon((b) => cascaron(b, c), { sombra: false }); pon((b) => mercancia(b, t, c), { con: false, sombra: false }); pon((b) => { recepcion(b, t, c); escalera(b); }, { con: false }); pon((b) => { mesa(b); cacerias(b); }); for (const s of [-1, 1]) pon((b) => MAQUINAS.forEach((q, k) => { if (q.x * s > 0) maquinita(b, q, COLOR_MAQ[k]); }));
  pon(afuera, { con: false, sombra: false }); const telas = new B({ jit: 0, ao: false }); const papeles = [pon((b) => guirnaldas(b, telas), { sombra: false, con: false })]; papeles.push(pieza(telas.geo(), toon(A, { lado: THREE.DoubleSide }), null, { sombra: false })); G.add(papeles[1]);
  pon(lejos, { con: false, sombra: false }); G.add(cielo());
  const F = [[-5.4, 3, -3.4, 5.4, '#FFB870'], [MESA.x, 3, MESA.z + .8, 4.8, '#FFC98A'], [0, 1, SALA.fondo + 1.4, 4.6, '#FF9A5E'], [-1.2, 3.4, 3.8, 6, '#FFC98A'], [6.6, 4.4, -5.4, 4.4, '#FFB870'], [-6.6, 4.4, -5.4, 4.4, '#FFB870']];
  F.forEach(([x, y, z, r, q], k) => { A.uFP.value[k].set(x, y, z, r); A.uFC.value[k].copy(C3(q)).multiplyScalar(.5); }); return { G, A, mat, lin, papeles };
}
/** Los estandartes, en el orden en que se cuelgan: dos junto al altar y dos por costado. y: de dónde cuelgan. */
export const PUESTOS = [[-SALA.x + .12, 5, -2.9, 1], [-SALA.x + .12, 5, .4, 1], [-1.95, 5.1, SALA.fondo + .1, 0], [1.95, 5.1, SALA.fondo + .1, 0], [SALA.x - .12, 5, .4, -1], [SALA.x - .12, 5, -2.9, -1]].map(([x, y, z, s]) => ({ x, y, z, ry: s * Math.PI / 2 }));
/** Dónde va el emblema sobre la chimenea. */
export const ALTAR = [0, 3.6, SALA.fondo + .2, 1.2];
export function estandarte(A, lienzo, { color, tinta }) {
  const G = new THREE.Group(); const b = new B({ jit: 0, ao: false }); b.barra(-.72, 0, .06, .72, 0, .06, .035, ORO, { seg: 7, m: 2 }); for (const s of [-1, 1]) b.bola(.07, s * .74, 0, .06, OROL, { m: 2, seg: 8, tapa: 6 }); b.barra(-.6, 0, .06, 0, .34, .02, .012, CREMA, { seg: 4, m: 0 }); b.barra(.6, 0, .06, 0, .34, .02, .012, CREMA, { seg: 4, m: 0 });
  const tela = new B({ jit: 0, ao: false }); const forma = (u, v) => { const x = lerp(-.6, .6, u); const pico = v * (Math.abs(u - .5) * 2 < 1 ? (1 - Math.abs(Math.abs(u - .5) * 2)) * .3 : 0); return [x, -.02 - v * 1.72 - pico, .05 + Math.sin(u * 9 + v * 3) * .03 * v]; };
  tela.superficie(14, 12, forma, (u, v) => (u < .07 || u > .93 || v > .93 ? tinta : v < .05 ? mz(color, '#170A2C', .3) : color), { m: 5, grosor: .02, inv: true });
  const cuerpo = toon(A, { lado: THREE.DoubleSide }); G.add(pieza(b.geo(), cuerpo, contorno(A, { g: .012 }), { sombra: false })); G.add(pieza(tela.geo(), cuerpo, contorno(A, { g: .014 }), { sombra: false }));
  const T = new THREE.CanvasTexture(lienzo); T.colorSpace = THREE.NoColorSpace; T.anisotropy = 4;
  const e = new THREE.Mesh(new THREE.PlaneGeometry(.92, .92), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uE: { value: T }, uT: U.uT }, vertexShader: 'varying vec2 u; uniform float uT; void main(){ u=uv; vec4 w=modelMatrix*vec4(position,1.); w.xyz+=vec3(.3*sin(uT*2.1+w.x*2.3),0.,sin(uT*2.6+w.x*3.1+w.y*4.))*.035; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'uniform sampler2D uE; varying vec2 u; void main(){ gl_FragColor=texture2D(uE,u); if(gl_FragColor.a<.02) discard; }' })); e.position.set(0, -.86, .13); G.add(e);
  return G;
}
/** Un aro en el piso que marca dónde se usa cada lugar. */
export function aro(radio = .62) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: U.uT, uC: { value: C3(OROL) }, uK: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform float uT,uK; uniform vec3 uC; void main(){ float r=length(u),a=atan(u.y,u.x); float d=smoothstep(.97,.93,r)*smoothstep(.80,.84,r)*(.55+.45*step(.35,fract(a/6.2832*12.+uT*.12))); float p=smoothstep(.7,.0,r)*(.16+.1*sin(uT*2.4)); gl_FragColor=vec4(uC,(d*.95+p)*(.65+.35*uK)); }' })); m.scale.setScalar(radio); return m;
}
export { suave };
