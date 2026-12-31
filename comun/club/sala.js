// El salón del club: media rotonda abierta a un atardecer violeta. Aquí está lo que no se mueve, más los estandartes y las luces.
// Usa las mismas formas y la misma pintura de línea gruesa que tu personaje en 3D (comun/perfil3d).
import { THREE, B, semilla, rnd, lerp, estrella, mz, suave, TAU } from '../perfil3d/formas.js';
import { ambiente, toon, contorno, pieza, C3, U } from '../perfil3d/toon.js';
import { RADIO, PISTA, MESA, SILLAS, MAQUINAS, CACERIAS, polar } from './mapa.js';

const g = Math.PI / 180;
const ORO = '#E9B04A'; const OROL = '#FFE28A'; const JADE = '#63D4AA'; const CORAL = '#FF8463'; const CREMA = '#F1E4D2';
const MURO = '#6B52A6'; const MUROB = '#54408A'; const PIEDRA = '#AC9CCB'; const PIEDRAO = '#8D7CB2'; const NOCHE = '#2A1A4E'; const MADERA = '#9A5B3F'; const LUZ = '#FFDDA0';
export const LUCES = { sol: [-.45, .82, .5], luz: '#FFF0DC', som: '#2C1556', hon: '#1E0B3E', bri: '#FFE6C4', nie: '#7D4C8E', nd: [34, 95], rim: '#FFA77E', kr: .22, ks: .4 };
// Hacia el centro desde un ángulo: el frente de la pieza (+z) mira a la pista.
const aqui = (b, grados, r, y = 0, giro = 0) => { const [x, z] = polar(grados, r); return b.entra(x, y, z, 0, -grados * g + giro, 0); };
const arco = (w, h, n = 14) => { const P = [[-w, 0], [-w, h]]; for (let k = 1; k < n; k++) { const a = Math.PI * (1 - k / n); P.push([Math.cos(a) * w, h + Math.sin(a) * w]); } P.push([w, h], [w, 0]); return P; };

function piso(b, color) {
  // Losas en anillos: dos tonos por gajo, con una greca de jade a media sala.
  const anillo = (r0, r1, n, col, y = 0, arcoG = TAU) => b.superficie(n, 1, (u, v) => { const a = u * arcoG; const r = lerp(r1, r0, v); return [Math.sin(a) * r, y, -Math.cos(a) * r]; }, col, { inv: true });
  const losas = [[RADIO + .1, 10.1, 36, '#4A3682', '#433078'], [9.4, 7.7, 30, '#513C8C', '#493580'], [7.7, 6, 24, '#4A3682', '#433078'], [6, 4.6, 20, '#513C8C', '#493580']];
  for (const [r1, r0, n, c1, c2] of losas) for (let k = 0; k < n; k++) { const a0 = k / n * TAU; const a1 = (k + 1) / n * TAU; b.superficie(3, 1, (u, v) => { const a = lerp(a0 + .012 / r1 * 3, a1 - .012 / r1 * 3, u); const r = lerp(r1 - .02, r0 + .02, v); return [Math.sin(a) * r, .012, -Math.cos(a) * r]; }, k % 2 ? c1 : c2, { inv: true }); }
  anillo(0, RADIO + 1.6, 64, '#2D1D55', 0);
  anillo(9.4, 10.1, 72, '#2B7A66', .014); // la greca
  for (let k = 0; k < 40; k++) { const a = k / 40 * 360; b.entra(...(() => { const [x, z] = polar(a, 9.75); return [x, .02, z, 0, -a * g, 0]; })()); const e = .62; for (const [w, d, x, z] of [[e, .07, 0, .2], [.07, .3, -e / 2 + .03, .06], [.36, .07, -.1, -.08], [.07, .15, .06, 0], [e * .72, .07, .24, -.22]]) b.caja(w, .012, d, x, 0, z, JADE, { r: 0, jit: 0 }); b.sale(); }
  // La pista: tablero de 12 gajos alrededor de una estrella.
  b.torno([[PISTA + .5, 0], [PISTA + .5, .09], [PISTA + .12, .13], [PISTA, .13]], 0, 0, 0, ORO, { seg: 48, m: 2 });
  const tonos = ['#7A55B5', '#5E43A0', '#8A63C4', '#5E43A0'];
  for (let k = 0; k < 24; k++) for (let q = 0; q < 3; q++) { const r0 = [1.35, 2.15, 2.95][q]; const r1 = r0 + .76; b.superficie(3, 1, (u, v) => { const a = (k + lerp(.03, .97, u)) / 24 * TAU; const r = lerp(r1, r0, v); return [Math.sin(a) * r, .1, -Math.cos(a) * r]; }, (k + q) % 6 === 0 ? '#D9735C' : (k + q) % 6 === 3 ? '#4FA98A' : tonos[(k + q) % 4], { inv: true }); }
  anillo(0, PISTA, 48, '#2D1D55', .085);
  b.placa(estrella(8, 1.25, .62), .03, 0, .1, 0, ORO, { rx: -Math.PI / 2, m: 2, jit: 0 }); b.placa(estrella(8, .86, .42), .03, 0, .115, 0, CREMA, { rx: -Math.PI / 2, m: 0, jit: 0 }); b.cil(.26, .26, .05, 0, .12, 0, CORAL, { seg: 20, m: 1, jit: 0 });
  // Alfombra de la entrada a la pista y de la pista a los estandartes.
  for (const [z0, z1] of [[4.5, 11.6], [-8.3, -4.5]]) { b.caja(2.3, .03, z1 - z0, 0, .03, (z0 + z1) / 2, color, { r: .01, jit: 0 }); for (const s of [-1, 1]) b.caja(.1, .034, z1 - z0, s * 1.02, .034, (z0 + z1) / 2, ORO, { r: 0, m: 2, jit: 0 }); }
}

function muro(b, k) {
  const a = k * 20; const W = RADIO * Math.tan(10 * g) + .04; const H = 5.1; const solido = [-1, 0, 1, -4].includes(k);
  aqui(b, a, RADIO + .18);
  b.caja(W * 2, .5, .5, 0, .25, 0, PIEDRAO, { r: .05 }); b.caja(W * 2, .1, .58, 0, .53, 0, ORO, { r: .02, m: 2 });
  if (solido) {
    b.caja(W * 2, H - .5, .36, 0, .5 + (H - .5) / 2, 0, MURO, { r: .02 });
    if (k !== -4) { b.placa(arco(1.62, 2.7), .08, 0, .62, .2, MUROB); } else b.placa(arco(1.5, 2.4), .08, 0, .62, .2, MUROB);
  } else {
    // Ventana en arco, abierta al cielo.
    const w = 1.32; const s = .95; const h = 2; const arr = arco(w, h, 14).reverse(); const P = [[-W, 0], [-w, 0], ...arr.slice().reverse().slice(1, -1), [w, 0], [W, 0], [W, H - s - .1], [-W, H - s - .1]];
    b.caja(W * 2, s - .48, .36, 0, .5 + (s - .48) / 2, 0, MURO, { r: .02 }); b.placa(P, .36, 0, s, 0, MURO); b.caja(w * 2 + .3, .12, .56, 0, s + .02, .02, CREMA, { r: .03 });
    b.tubo(arco(w, h, 16).map(([x, y]) => [x, y + s, .2]), .07, CREMA, { seg: 6, m: 0 });
    b.barra(0, s, 0, 0, s + h + w, 0, .035, NOCHE, { seg: 5, m: 0 }); b.barra(-w, s + h, 0, w, s + h, 0, .035, NOCHE, { seg: 5, m: 0 }); b.dona(.42, .035, 0, s + h, 0, NOCHE, { a: 5, b: 20, m: 0 });
    b.bola(.1, 0, s + h + w + .02, .22, ORO, { m: 2, seg: 8, tapa: 6 });
  }
  // Cornisa con dentículos
  b.caja(W * 2, .34, .62, 0, H + .1, .02, PIEDRA, { r: .05 }); b.caja(W * 2, .12, .74, 0, H + .32, .04, ORO, { r: .03, m: 2 }); for (let q = 0; q < 9; q++) b.caja(.2, .16, .12, -W + .24 + q * (W * 2 - .48) / 8, H - .1, .3, CREMA, { r: .02 });
  b.sale();
}
function columna(b, a) {
  aqui(b, a, RADIO - .02);
  b.caja(.82, .34, .82, 0, .17, 0, PIEDRAO, { r: .05 }); b.torno([[.4, .34], [.34, .46], [.29, .56], [.26, 2.4], [.28, 4.3], [.36, 4.48], [.42, 4.62]], 0, 0, 0, PIEDRA, { seg: 14 }); b.dona(.3, .05, 0, .6, 0, ORO, { rx: Math.PI / 2, a: 6, b: 18, m: 2 }); b.dona(.31, .05, 0, 4.32, 0, ORO, { rx: Math.PI / 2, a: 6, b: 18, m: 2 }); b.caja(.92, .3, .92, 0, 4.77, 0, PIEDRA, { r: .05 });
  // Farol
  b.barra(0, 3.1, .26, 0, 3.24, .62, .03, NOCHE, { seg: 5, m: 0 }); b.cil(.05, .15, .1, 0, 3.12, .62, ORO, { seg: 8, m: 2 }); b.bola(.15, 0, 2.95, .62, LUZ, { m: 3, seg: 10, tapa: 8 }); b.cil(.12, .05, .08, 0, 2.79, .62, ORO, { seg: 8, m: 2 });
  // Remate sobre la cornisa
  b.caja(.7, .3, .7, 0, 5.6, 0, PIEDRA, { r: .05 }); b.torno([[.3, 5.75], [.34, 5.95], [.24, 6.2], [.1, 6.42], [.04, 6.62]], 0, 0, 0, CORAL, { seg: 12, m: 1 }); b.bola(.09, 0, 6.68, 0, OROL, { m: 2, seg: 8, tapa: 6 });
  b.sale();
}
function recepcion(b) {
  aqui(b, -80, 9.4);
  // Mostrador curvo de madera con su cubierta
  const c = (r0, r1, y0, y1, col, m = 0) => { const A = 58 * g; b.superficie(16, 1, (u, v) => { const a = lerp(-A, A, u); return [Math.sin(a) * r1, lerp(y0, y1, v), Math.cos(a) * r1 - .75]; }, col, { m }); b.superficie(16, 1, (u, v) => { const a = lerp(-A, A, u); const r = lerp(r1, r0, v); return [Math.sin(a) * r, y1, Math.cos(a) * r - .75]; }, col, { m }); b.superficie(16, 1, (u, v) => { const a = lerp(A, -A, u); return [Math.sin(a) * r0, lerp(y0, y1, v), Math.cos(a) * r0 - .75]; }, col, { m }); for (const s of [-1, 1]) { const a = s * A; b.superficie(1, 1, (u, v) => { const r = s > 0 ? lerp(r1, r0, u) : lerp(r0, r1, u); return [Math.sin(a) * r, lerp(y0, y1, v), Math.cos(a) * r - .75]; }, col, { m }); } };
  c(1.45, 2.02, 0, .16, NOCHE); c(1.5, 1.94, .16, .98, MADERA); c(1.36, 2.1, .98, 1.1, CREMA);
  for (let k = -3; k <= 3; k++) { const a = k * 16 * g; b.entra(Math.sin(a) * 1.95, .57, Math.cos(a) * 1.95 - .75, 0, a, 0); b.placa([[-.2, -.28], [.2, -.28], [.2, .28], [-.2, .28]], .05, 0, 0, 0, mz(MADERA, '#170A2C', .22)); b.placa(estrella(4, .17, .07), .06, 0, 0, .02, k % 2 ? JADE : ORO, { m: k % 2 ? 1 : 2, jit: 0 }); b.sale(); }
  // Campanita, libro de visitas y flores
  b.domo(.12, .11, .62, 1.12, 1.02, ORO, { m: 2 }); b.cil(.14, .14, .025, .62, 1.115, 1.02, NOCHE, { seg: 14 }); b.bola(.025, .62, 1.245, 1.02, ORO, { m: 2, seg: 6, tapa: 5 });
  b.entra(-.1, 1.12, 1.13, -.25, 0, 0); b.caja(.52, .035, .36, 0, .02, 0, '#C95A48', { r: .01 }); b.caja(.23, .04, .31, -.12, .05, 0, CREMA, { r: .01, rz: .06 }); b.caja(.23, .04, .31, .12, .05, 0, CREMA, { r: .01, rz: -.06 }); b.sale();
  b.torno([[.09, 1.1], [.13, 1.22], [.08, 1.36], [.1, 1.4]], -1.02, 0, .72, JADE, { seg: 12, m: 1 }); for (let k = 0; k < 9; k++) { const a = k * 2.4; const r = .05 + k * .014; b.bola(.06, -1.02 + Math.cos(a) * r, 1.52 + (k % 3) * .07, .72 + Math.sin(a) * r, k % 3 ? CORAL : OROL, { seg: 7, tapa: 6 }); }
  // Repisa de trofeos al fondo y letrero
  for (const y of [1.55, 2.35]) b.caja(2.5, .09, .34, 0, y, -2.08, CREMA, { r: .02 });
  const copa = (x, y, e, col) => { b.torno([[.1 * e, 0], [.1 * e, .05 * e], [.03 * e, .09 * e], [.03 * e, .19 * e], [.13 * e, .3 * e], [.16 * e, .46 * e]], x, y, -2.05, col, { seg: 12, m: 2 }); for (const s of [-1, 1]) b.dona(.07 * e, .018 * e, x + s * .17 * e, y + .37 * e, -2.05, col, { a: 5, b: 12, m: 2 }); };
  copa(-.85, 1.6, 1, ORO); copa(0, 1.6, 1.25, OROL); copa(.85, 1.6, 1, '#C9D3E6'); copa(-.45, 2.4, .85, '#D08A5C'); copa(.45, 2.4, .85, ORO); for (const x of [-1, 1]) { b.caja(.3, .4, .12, x * .98, 2.6, -2.06, x < 0 ? JADE : CORAL, { r: .02 }); b.placa(estrella(5, .11, .05), .04, x * .98, 2.6, -1.98, CREMA, { jit: 0 }); }
  b.sale();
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
function sillon(b, a, r, col) { aqui(b, a, r); b.caja(1.9, .3, .86, 0, .3, 0, col, { r: .1 }); b.caja(1.9, .72, .26, 0, .62, -.4, col, { r: .1 }); for (const s of [-1, 1]) { b.caja(.26, .52, .86, s * .92, .42, 0, mz(col, '#170A2C', .12), { r: .1 }); b.caja(.78, .16, .66, s * .41, .5, .04, mz(col, '#ffffff', .14), { r: .06 }); b.cil(.05, .04, .16, s * .8, .08, .3, ORO, { seg: 8, m: 2 }); } b.caja(.42, .36, .14, -.5, .78, -.18, OROL, { r: .05, rx: -.25, rz: .2 }); b.sale(); }
function cacerias(b) { // tablero de madera con carteles y la silueta de un monstruo
  b.entra(CACERIAS.x, 0, CACERIAS.z, 0, -CACERIAS.grados * g, 0); for (const s of [-1, 1]) { b.cil(.09, .11, 2.7, s * 1.1, 1.35, 0, MADERA, { seg: 8 }); b.bola(.13, s * 1.1, 2.76, 0, ORO, { m: 2, seg: 8, tapa: 6 }); }
  b.caja(2.3, 1.6, .12, 0, 1.55, 0, MADERA, { r: .03 }); b.caja(2.06, 1.36, .06, 0, 1.55, .06, '#3A2868', { r: .02 }); b.caja(2.5, .16, .34, 0, 2.42, .04, '#C94B5B', { r: .04 });
  b.caja(.92, 1.12, .03, -.46, 1.56, .11, CREMA, { r: .01, rz: .03 }); const mono = [[-.3, -.3], [-.34, .02], [-.26, .2], [-.36, .4], [-.16, .28], [0, .33], [.16, .28], [.36, .4], [.26, .2], [.34, .02], [.3, -.3], [.18, -.22], [.06, -.32], [-.06, -.22], [-.18, -.32]]; b.placa(mono, .03, -.46, 1.62, .13, '#7A3F8E', { jit: 0 }); for (const s of [-1, 1]) b.bola(.05, -.46 + s * .12, 1.68, .15, OROL, { m: 3, seg: 8, tapa: 6 }); b.placa([[-.1, 0], [.1, 0], [.06, -.08], [.02, -.02], [-.02, -.08], [-.06, -.02]], .02, -.46, 1.55, .16, CREMA, { jit: 0 });
  for (const [x, y, c, r] of [[.42, 1.86, '#FFD9A8', -.05], [.8, 1.5, '#CFEBDC', .06], [.36, 1.22, '#F7C6B5', .03]]) { b.caja(.4, .46, .02, x, y, .11, c, { rz: r, r: .01 }); b.bola(.03, x, y + .19, .13, '#C94B5B', { seg: 6, tapa: 5, m: 1 }); for (let k = 0; k < 3; k++) b.caja(.26 - k * .05, .03, .01, x - .02, y + .06 - k * .09, .125, NOCHE, { r: 0, rz: r }); }
  b.sale();
}
function maceta(b, a, r) { aqui(b, a, r); b.torno([[.3, 0], [.42, .1], [.5, .44], [.54, .5], [.46, .54], [0, .5]], 0, 0, 0, '#C9674A', { seg: 16 }); b.dona(.47, .03, 0, .3, 0, OROL, { rx: Math.PI / 2, a: 5, b: 20, m: 0 }); for (let k = 0; k < 11; k++) { const t = k * 2.4; const l = .7 + (k % 4) * .16; b.mechon([[0, .5, 0], [Math.cos(t) * .16, .5 + l * .6, Math.sin(t) * .16], [Math.cos(t) * (.34 + .05 * (k % 3)), .5 + l, Math.sin(t) * (.34 + .05 * (k % 3))], [Math.cos(t) * .56, .42 + l, Math.sin(t) * .56]], .085, k % 2 ? '#3E9C7C' : '#2F7F68', { seg: 5, n: 6, m: 0, plano: .35 }); } b.sale(); }

// Papel picado y focos que cuelgan de columna a columna, sobre la sala.
function guirnaldas(b, telas) {
  const col = [CORAL, OROL, JADE, '#B79BEA', CREMA]; const cuerda = (a0, a1, y, baja, n) => Array.from({ length: n + 1 }, (_, k) => { const [x0, z0] = polar(a0, RADIO - .5); const [x1, z1] = polar(a1, RADIO - .5); const t = k / n; return [lerp(x0, x1, t), y - Math.sin(t * Math.PI) * baja, lerp(z0, z1, t)]; });
  for (const [a0, a1, y, baja] of [[-50, 50, 5, .75], [-110, -10, 5, .8], [10, 110, 5, .8]]) { const P = cuerda(a0, a1, y, baja, 26); b.tubo(P, .014, NOCHE, { seg: 4, m: 0 }); P.forEach(([x, yy, z], k) => { if (k % 2 && k < 26) { b.cil(.03, .045, .06, x, yy - .05, z, NOCHE, { seg: 6 }); b.bola(.075, x, yy - .13, z, LUZ, { m: 3, seg: 8, tapa: 6 }); } }); }
  let c = 0; for (const [a0, a1, y, baja] of [[-90, 90, 4.7, .5], [-70, 30, 5.2, .5], [-30, 70, 5.2, .5]]) { const n = 24; const P = cuerda(a0, a1, y, baja, n); telas.tubo(P, .01, CREMA, { seg: 4, m: 0 }); for (let k = 0; k < n; k++) { const A = P[k]; const Z = P[k + 1]; const q = col[c++ % 5]; telas.superficie(6, 3, (u, v) => { const t = .08 + u * .84; const pico = Math.abs(((u * 3) % 1) - .5) * .13; return [lerp(A[0], Z[0], t), lerp(A[1], Z[1], t) - .02 - v * (.42 - pico), lerp(A[2], Z[2], t)]; }, q, { m: 5, grosor: .006 }); } }
}
function afuera(b) { // terraza de la entrada y lo que se ve a lo lejos
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const a = 180 - s * (13 + k * 8.2); aqui(b, a, RADIO + .2); b.torno([[.13, 0], [.16, .08], [.09, .2], [.14, .42], [.08, .62], [.13, .72]], 0, 0, 0, PIEDRA, { seg: 8 }); b.caja(1.8, .12, .3, 0, .78, 0, CREMA, { r: .03 }); b.caja(1.8, .1, .34, 0, .05, 0, PIEDRAO, { r: .02 }); b.sale(); }
  for (let k = 0; k < 4; k++) b.caja(4.2 + k * .5, .16, .5, 0, -.1 - k * .16, RADIO + .4 + k * .42, k % 2 ? PIEDRA : PIEDRAO, { r: .03 });
  for (const s of [-1, 1]) { b.caja(.7, 1, .7, s * 2.45, .5, RADIO + .1, PIEDRA, { r: .06 }); b.torno([[.24, 1], [.3, 1.12], [.18, 1.24]], s * 2.45, 0, RADIO + .1, ORO, { seg: 12, m: 2 }); b.bola(.24, s * 2.45, 1.44, RADIO + .1, LUZ, { m: 3, seg: 12, tapa: 9 }); }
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

/** Arma el salón. linea: con contorno (se quita en teléfonos lentos). Devuelve el grupo y lo que se mueve. */
export function sala({ linea = true, color = '#C95A48' } = {}) {
  semilla(2026); const G = new THREE.Group(); const A = ambiente(LUCES); const mat = toon(A); const lin = contorno(A, { g: .02, min: 1.1 });
  const pon = (f, { con = linea, sombra = true } = {}) => { const b = new B({ jit: .012 }); f(b); const p = pieza(b.geo(), mat, con ? lin : null, { sombra }); G.add(p); return p; };
  pon((b) => piso(b, color), { con: false, sombra: false });
  // Por gajos: lo que queda fuera de la vista no se dibuja.
  const gajo = (k0, k1) => pon((b) => { for (let k = k0; k <= k1; k++) muro(b, k); for (let k = k0; k <= k1 + (k1 === 6 ? 1 : 0); k++) columna(b, k * 20 - 10); }); gajo(-6, -4); gajo(-3, -2); gajo(-1, 1); gajo(2, 3); gajo(4, 6);
  pon(recepcion); pon(mesa); for (const s of [-1, 1]) pon((b) => { MAQUINAS.forEach((q, k) => { if (q.a * s > 0) maquinita(b, q, COLOR_MAQ[k]); }); sillon(b, s * 147, 9.9, s > 0 ? '#C9674A' : '#3E8E9C'); if (s < 0) maceta(b, -41, 10.7); else cacerias(b); });
  pon((b) => { b.torno([[4.4, 0], [4.4, .14], [4.1, .14], [4.1, .26], [0, .26]], 0, 0, -RADIO - .6, '#8D7CB2', { seg: 44 }); });
  pon(afuera); const telas = new B({ jit: 0, ao: false }); pon((b) => guirnaldas(b, telas), { sombra: false }); const t = pieza(telas.geo(), toon(A, { lado: THREE.DoubleSide }), null, { sombra: false }); G.add(t);
  pon(lejos, { con: false, sombra: false }); G.add(cielo());
  // Los faroles y las guirnaldas tiñen lo que tienen cerca.
  const F = [[...polar(-80, 9.6), 2.7, 5, '#FFB870'], [MESA.x, MESA.z, 3, 4.4, '#FFC98A'], [...polar(-14, 10.4), 3.2, 4.6, '#FFB870'], [...polar(14, 10.4), 3.2, 4.6, '#FFB870'], [0, 0, 3.4, 5.4, '#FF9C86'], [0, 10.4, 1.8, 4.4, '#FFB870']];
  F.forEach(([x, z, y, r, c], k) => { A.uFP.value[k].set(x, y, z, r); A.uFC.value[k].copy(C3(c)).multiplyScalar(.55); });
  return { G, A, mat, lin };
}

/** Los estandartes del muro: seis lugares, dos por arco. textura: lienzo con el emblema ya dibujado. */
export const PUESTOS = [-26, -15, -5.4, 5.4, 15, 26].map((a) => { const r = RADIO - .22; const [x, z] = polar(a, r); return { a, x, z, y: 3.55, ry: -a * g }; });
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
