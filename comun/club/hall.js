// El hall: el interior de un edificio alto con calles, una plaza y una casa por guild. Cada casa se dibuja según su renombre
// (nivel 1 a 5) y los colores de su emblema; el tamaño de la guild no cambia el dibujo.
import { THREE, B, semilla, rnd, lerp, estrella, mz, TAU } from '../perfil3d/formas.js';
import { ambiente, toon, contorno, pieza, C3 } from '../perfil3d/toon.js';
import { ANCHO, LARGO, LADO, LOTES, PLAZA, HALL } from './mapa.js';
import { cielo, LUCES } from './sala.js';

const ORO = '#E9B04A'; const OROL = '#FFE28A'; const JADE = '#63D4AA'; const CORAL = '#FF8463'; const CREMA = '#F1E4D2'; const NOCHE = '#2A1A4E'; const LUZ = '#FFDDA0';
const PIEDRA = '#AC9CCB'; const PIEDRAO = '#8D7CB2'; const MURO = '#6B52A6'; const MUROB = '#54408A'; const PASTO = '#4C9C7E'; const PASTOB = '#5BAE8D';
const arco = (w, h, n = 10) => { const P = [[-w, 0], [-w, h]]; for (let k = 1; k < n; k++) { const a = Math.PI * (1 - k / n); P.push([Math.cos(a) * w, h + Math.sin(a) * w]); } P.push([w, h], [w, 0]); return P; };
const losa = (b, x0, z0, x1, z1, y, c) => b.superficie(1, 1, (u, v) => [lerp(x0, x1, u), y, lerp(z1, z0, v)], c);

function calles(b) {
  losa(b, -ANCHO, -LARGO, ANCHO, LARGO + 5, 0, '#3A2868');
  // Empedrado de las dos calles: hiladas de losas con juntas oscuras.
  semilla(9); const t = ['#8874B4', '#7F6BAC', '#917DBC', '#8470B0'];
  const via = (x0, z0, x1, z1, enX) => { const a = 1.5; const l = enX ? z1 - z0 : x1 - x0; const n = Math.round(l / a); const L = enX ? x1 - x0 : z1 - z0; for (let k = 0; k < n; k++) { let q = (k % 2) * -.9; while (q < L) { const w = rnd(1.5, 2.4); const p0 = Math.max(0, q); const p1 = Math.min(L, q + w); q += w; if (p1 - p0 < .15) continue; const c = t[Math.floor(rnd(4))]; const s0 = k * l / n; const s1 = (k + 1) * l / n; if (enX) losa(b, x0 + p0 + .03, z0 + s0 + .03, x0 + p1 - .03, z0 + s1 - .03, .02, c); else losa(b, x0 + s0 + .03, z0 + p0 + .03, x0 + s1 - .03, z0 + p1 - .03, .02, c); } } };
  via(-4.2, -LARGO + 1, 4.2, -PLAZA, false); via(-4.2, PLAZA, 4.2, LARGO + 4, false); via(-ANCHO + 1, -3, -PLAZA, 3, true); via(PLAZA, -3, ANCHO - 1, 3, true);
  // Guarnición de crema y coral
  const canto = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0); const n = Math.round(L / 1.1); const ry = Math.atan2(x1 - x0, z1 - z0); for (let k = 0; k < n; k++) { const q = (k + .5) / n; b.caja(.22, .12, L / n - .04, lerp(x0, x1, q), .06, lerp(z0, z1, q), k % 2 ? CREMA : '#D9735C', { ry, r: .02 }); } };
  for (const s of [-1, 1]) { for (const [z0, z1] of [[6.3, LARGO - 2], [-LARGO + 2, -6.3]]) canto(s * 4.35, z0, s * 4.35, z1); for (const z of [-3.15, 3.15]) canto(s * 6.6, z, s * (ANCHO - 1.4), z); }
  // La plaza
  const an = (r0, r1, n, c, y) => b.superficie(n, 1, (u, v) => { const a = u * TAU; const r = lerp(r1, r0, v); return [Math.sin(a) * r, y, -Math.cos(a) * r]; }, c, { inv: true });
  an(0, PLAZA + 1, 56, '#4A3682', .035); an(PLAZA + .55, PLAZA + .95, 56, '#2B7A66', .05); an(PLAZA - .3, PLAZA + .2, 56, ORO, .05);
  for (let k = 0; k < 16; k++) for (let q = 0; q < 2; q++) { const r0 = 2.5 + q * 1.35; b.superficie(4, 1, (u, v) => { const a = (k + lerp(.03, .97, u)) / 16 * TAU; const r = lerp(r0 + 1.28, r0, v); return [Math.sin(a) * r, .055, -Math.cos(a) * r]; }, (k + q) % 4 === 0 ? '#D9735C' : (k + q) % 4 === 2 ? '#4FA98A' : '#7A55B5', { inv: true }); }
  for (let k = 0; k < 28; k++) { const a = k / 28 * TAU; b.caja(.5, .02, .08, Math.sin(a) * (PLAZA + .75), .055, -Math.cos(a) * (PLAZA + .75), JADE, { ry: -a, r: 0, jit: 0 }); }
}

/* ---------- El edificio ---------- */
const PISO = 5.4;
function edificio(b, lado) { // un muro completo: 0 fondo, 1 izquierda, 2 derecha, 3 entrada
  const L = lado === 0 || lado === 3 ? ANCHO : LARGO; const n = Math.round(L * 2 / 4.8); const W = L / n;
  const [x, z, ry] = [[0, -LARGO, 0], [-ANCHO, 0, Math.PI / 2], [ANCHO, 0, -Math.PI / 2], [0, LARGO + 5.4, Math.PI]][lado]; b.entra(x, 0, z, 0, ry, 0); semilla(40 + lado);
  for (let p = 0; p < 5; p++) {
    const y = p * PISO; b.caja(L * 2, PISO, .3, 0, y + PISO / 2, -.3, p % 2 ? '#5F4899' : MURO, { r: 0 });
    b.caja(L * 2, .36, p ? 1.7 : .5, 0, y + PISO - .1, p < 4 ? .55 : .1, PIEDRA, { r: .04 }); b.caja(L * 2, .12, p ? 1.8 : .6, 0, y + PISO + .12, p < 4 ? .55 : .1, ORO, { r: .02, m: 2 });
    for (let k = 0; k < n; k++) {
      const cx = -L + W * (2 * k + 1); if (lado === 3 && p === 0 && Math.abs(cx) < 3) continue; if (lado === 0 && p === 0 && cx > -12 && cx < 6) continue;
      const luz = rnd() < .62; const w = W * .56; const h = p ? 1.7 : 1.9;
      b.placa(arco(w + .2, h, 8), .12, cx, y + .7, -.14, CREMA); b.placa(arco(w, h, 8), .1, cx, y + .75, -.08, luz ? ['#FFCF8E', '#FFB98A', '#FFDDA0'][Math.floor(rnd(3))] : '#3A2868', { m: luz ? 3 : 1 });
      b.barra(cx, y + .75, 0, cx, y + .75 + h + w, 0, .05, NOCHE, { seg: 4, m: 0 }); b.barra(cx - w, y + .75 + h, 0, cx + w, y + .75 + h, 0, .05, NOCHE, { seg: 4, m: 0 });
      if (p && rnd() < .5) for (let q = 0; q < 4; q++) b.bola(rnd(.22, .34), cx + rnd(-1.6, 1.6), y + .34, 1.1, q % 2 ? PASTO : q ? CORAL : PASTOB, { seg: 6, tapa: 5 });
    }
    for (let k = 0; k <= n; k++) { const cx = -L + W * 2 * k; b.caja(.6, PISO - .3, .5, cx, y + PISO / 2, -.05, PIEDRAO, { r: .05 }); }
    if (p) { b.caja(L * 2, .1, .12, 0, y + 1.22, 1.32, ORO, { r: .02, m: 2 }); for (let k = 0; k < n * 5; k++) b.barra(-L + (k + .5) * L * 2 / (n * 5), y + .2, 1.32, -L + (k + .5) * L * 2 / (n * 5), y + 1.2, 1.32, .035, CREMA, { seg: 4, m: 0 }); }
  }
  b.sale();
}
function techo(b) { // armadura de la cúpula: deja ver el cielo
  const y = PISO * 5; for (let k = -3; k <= 3; k++) { const z = k * 10; b.tubo(Array.from({ length: 13 }, (_, q) => { const a = Math.PI * q / 12; return [-Math.cos(a) * ANCHO, y + Math.sin(a) * 9, z]; }), .28, PIEDRAO, { seg: 6, m: 0 }); }
  for (const q of [2, 4, 6, 8, 10]) { const a = Math.PI * q / 12; b.barra(-Math.cos(a) * ANCHO, y + Math.sin(a) * 9, -LARGO, -Math.cos(a) * ANCHO, y + Math.sin(a) * 9, LARGO, .16, ORO, { seg: 5, m: 2 }); }
}
function fondo(b) { // tablero de renombre y ascensores
  b.entra(0, 0, -LARGO + .6);
  b.torno([[4.6, 0], [4.6, .16], [4.3, .16], [4.3, .3], [0, .3]], 0, 0, 2.2, PIEDRAO, { seg: 36 });
  b.placa(arco(3.6, 3.2, 16), .3, 0, .3, .1, NOCHE); b.placa(arco(3.36, 3.1, 16), .3, 0, .42, .16, '#3E2C72'); b.tubo(arco(3.6, 3.2, 20).map(([x, y]) => [x, y + .3, .3]), .13, ORO, { seg: 7, m: 2 });
  for (const [x, h, c] of [[-2.1, .8, '#C9D3E6'], [0, 1.25, ORO], [2.1, .55, '#D08A5C']]) { b.torno([[.85, .3], [.85, .3 + h], [.95, .34 + h], [.95, .46 + h], [0, .46 + h]], x, 0, 2.6, PIEDRA, { seg: 20 }); b.dona(.88, .05, x, .4 + h, 2.6, c, { rx: Math.PI / 2, a: 6, b: 24, m: 2 }); }
  b.sale();
  for (const x of [-10.1, -6.7]) { b.entra(x, 0, -LARGO + .3); b.placa(arco(1.3, 2.4, 12), .4, 0, 0, .1, CREMA); b.placa(arco(1.08, 2.36, 12), .3, 0, .06, .2, x < -8 ? ORO : '#FFE6B4', { m: x < -8 ? 2 : 3 }); if (x < -8) { b.barra(0, .1, .38, 0, 3.3, .38, .03, NOCHE, { seg: 4, m: 0 }); for (const s of [-1, 1]) b.placa(estrella(4, .34, .12), .05, s * .5, 1.5, .38, CREMA, { jit: 0 }); } else { b.caja(1.9, .1, 1.1, 0, .08, .6, '#C95A48', { r: .03 }); for (const s of [-1, 1]) b.barra(s * .95, .1, .5, s * .95, 2.3, .5, .04, ORO, { seg: 6, m: 2 }); } b.sale(); }
  b.caja(.3, .55, .1, -8.4, 1.4, -LARGO + .55, NOCHE, { r: .03 }); b.bola(.07, -8.4, 1.52, -LARGO + .62, JADE, { m: 3, seg: 8, tapa: 6 }); b.bola(.07, -8.4, 1.28, -LARGO + .62, CORAL, { m: 3, seg: 8, tapa: 6 });
}
function registro(b) { // el quiosco de la plaza, con Saturno encima
  b.torno([[2.3, 0], [2.3, .14], [2.1, .18], [0, .18]], 0, 0, 0, CREMA, { seg: 32 }); b.torno([[1.7, .18], [1.62, .3], [1.62, 1.02], [1.86, 1.08], [1.86, 1.2], [1.3, 1.2]], 0, 0, 0, (s, k) => (k === 1 ? (s % 4 < 2 ? '#2B7A66' : '#358B75') : k > 2 ? CREMA : NOCHE), { seg: 32 });
  for (let k = 0; k < 8; k++) { const a = (k + .5) / 8 * TAU; b.barra(Math.sin(a) * 1.72, 1.2, Math.cos(a) * 1.72, Math.sin(a) * 1.72, 2.72, Math.cos(a) * 1.72, .06, ORO, { seg: 7, m: 2 }); b.placa(estrella(4, .2, .08), .06, Math.sin(a - TAU / 16) * 1.66, .68, Math.cos(a - TAU / 16) * 1.66, OROL, { ry: a - TAU / 16, jit: 0 }); }
  b.torno([[2.3, 2.62], [2.34, 2.8], [2.1, 2.96], [1.5, 3.3], [.7, 3.56], [.26, 3.62]], 0, 0, 0, (s) => (s % 4 < 2 ? '#D9674C' : CREMA), { seg: 32 }); for (let k = 0; k < 16; k++) { const a = (k + .5) / 16 * TAU; b.bola(.17, Math.sin(a) * 2.28, 2.64, Math.cos(a) * 2.28, k % 2 ? CREMA : '#D9674C', { seg: 7, tapa: 5 }); }
  b.torno([[.24, 3.6], [.12, 3.72], [.1, 3.95]], 0, 0, 0, ORO, { seg: 10, m: 2 });
  b.entra(-.62, 1.2, 1.46, -.3, -.4, 0); b.caja(.56, .04, .4, 0, .03, 0, '#C95A48', { r: .01 }); b.caja(.5, .05, .35, 0, .06, 0, CREMA, { r: .01 }); b.sale(); b.torno([[.08, 1.2], [.1, 1.28], [.07, 1.4]], .6, 0, 1.46, JADE, { seg: 10 }); b.barra(.6, 1.35, 1.46, .72, 1.72, 1.4, .014, CREMA, { seg: 4, m: 0 });
}
/** Saturno con su luna, sobre el quiosco. Gira. */
function saturno() {
  const b = new B({ jit: 0, ao: false }); b.torno(Array.from({ length: 13 }, (_, k) => { const a = -Math.PI / 2 + k / 12 * Math.PI; return [Math.cos(a) * .72 + .001, Math.sin(a) * .72]; }), 0, 0, 0, (s, k) => ['#F2A978', '#FFCF9A', '#EE9270', '#FFC58C'][k % 4], { seg: 26 });
  for (const [r0, r1, c] of [[.94, 1.14, CREMA], [1.2, 1.42, '#C89AC0']]) for (const s of [0, 1]) b.superficie(44, 1, (u, v) => { const a = u * TAU; const r = lerp(r0, r1, s ? v : 1 - v); return [Math.sin(a) * r, s ? -.02 : .02, Math.cos(a) * r]; }, c); return b.geo();
}
const farol = (b, x, z) => { b.torno([[.24, 0], [.24, .1], [.1, .2], [.06, .4], [.06, 2.7]], x, 0, z, NOCHE, { seg: 10 }); b.dona(.09, .03, x, 2.2, z, ORO, { rx: Math.PI / 2, a: 5, b: 12, m: 2 }); for (const s of [-1, 1]) { b.barra(x, 2.62, z, x + s * .34, 2.7, z, .03, NOCHE, { seg: 5, m: 0 }); b.bola(.17, x + s * .36, 2.56, z, LUZ, { m: 3, seg: 9, tapa: 7 }); } b.bola(.08, x, 2.78, z, ORO, { m: 2, seg: 7, tapa: 5 }); };

/* ---------- La casa de una guild ---------- */
const flores = (b, x0, x1, y, z, n, c) => { for (let k = 0; k < n; k++) b.bola(rnd(.07, .1), lerp(x0, x1, (k + .5) / n), y + rnd(.05), z + rnd(-.04, .04), k % 3 ? c : PASTOB, { seg: 6, tapa: 5 }); };
function ventana(b, x, y, z, c, w = .4, h = .56) { b.placa(arco(w + .1, h, 8), .08, x, y, z, CREMA); b.placa(arco(w, h, 8), .06, x, y + .05, z + .04, '#FFD79A', { m: 3 }); b.barra(x, y + .05, z + .09, x, y + h + w, z + .09, .022, NOCHE, { seg: 4, m: 0 }); b.barra(x - w, y + h * .75, z + .09, x + w, y + h * .75, z + .09, .022, NOCHE, { seg: 4, m: 0 }); b.caja(w * 2 + .34, .1, .22, x, y - .02, z + .06, c, { r: .02 }); }
const aguas = (b, w, d, y, h, c, vuelo = .3) => { // techo de cuatro aguas con hiladas de teja
  const W = w / 2 + vuelo; const D = d / 2 + vuelo; const n = 5; for (let k = 0; k < n; k++) { const f0 = k / n; const f1 = (k + 1) / n; const q = 1 - f0 * .82; const r = 1 - f1 * .82; const y0 = y + f0 * h; const y1 = y + f1 * h + .05; const col = k % 2 ? mz(c, '#170A2C', .12) : c; for (const [ux, uz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const A = ux ? D : W; const Z = ux ? W : D; const P = (s, k2, yy) => (ux ? [ux * Z * k2, yy, -ux * s * A * k2] : [uz * s * A * k2, yy, uz * Z * k2]); b.superficie(1, 1, (u, v) => P(u * 2 - 1, v ? r : q, v ? y1 : y0), col); } }
  b.caja(W * 2, .12, D * 2, 0, y - .02, 0, CREMA, { r: .03 });
};
export function casa(b, nivel, { fondo: F, tinta: T }) {
  const pared = mz(F, '#F6EAD8', .62); const teja = F === '#F3EAFF' ? '#9C86C8' : F; const marco = T === F ? CREMA : T; const n = nivel;
  // Jardín del lote y su camino
  b.caja(LADO - .5, .14, LADO - .5, 0, .07, 0, PASTO, { r: .03 }); b.caja(1.5, .05, 2.2, 0, .15, 2.4, CREMA, { r: .02 }); for (let k = 0; k < 3; k++) b.caja(1.3, .02, .06, 0, .18, 1.8 + k * .6, PIEDRA, { r: 0 });
  const cerca = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0); const m = Math.max(2, Math.round(L / .62)); for (let k = 0; k < m; k++) { const q = (k + .5) / m; b.esf(.36, .3, .36, lerp(x0, x1, q), .32, lerp(z0, z1, q), k % 2 ? '#3E8A6E' : '#47987A', { seg: 7, tapa: 5 }); } };
  cerca(-3.3, -3.2, -3.3, 3.2); cerca(3.3, -3.2, 3.3, 3.2); cerca(-3.2, 3.25, -1.2, 3.25); cerca(1.2, 3.25, 3.2, 3.25);
  b.entra(0, .12, -.55);
  const w = 4.3; const d = 3.5; const h = 2.7; const Z = d / 2;
  b.caja(w + .3, .3, d + .3, 0, .15, 0, PIEDRAO, { r: .04 }); b.caja(w, h, d, 0, h / 2 + .1, 0, pared, { r: .04 }); for (const s of [-1, 1]) for (const t of [-1, 1]) b.caja(.3, h, .3, s * w / 2, h / 2 + .1, t * Z, marco, { r: .04 });
  // Puerta en arco
  b.placa(arco(.72, 1.25, 10), .16, 0, .1, Z + .04, CREMA); b.placa(arco(.56, 1.2, 10), .1, 0, .12, Z + .1, mz(teja, '#170A2C', .45)); b.barra(0, .14, Z + .16, 0, 1.84, Z + .16, .02, NOCHE, { seg: 4, m: 0 }); for (const s of [-1, 1]) b.bola(.05, s * .12, .82, Z + .18, ORO, { m: 2, seg: 7, tapa: 5 }); b.caja(1.7, .14, .6, 0, .12, Z + .3, CREMA, { r: .03 });
  for (const s of [-1, 1]) ventana(b, s * 1.42, .85, Z + .02, marco);
  if (n >= 2) { // toldo, faroles y flores
    for (let k = 0; k < 8; k++) b.superficie(1, 3, (u, v) => { const x = -1.1 + (k + u) * .275; const a = v * 1.2; return [x, 2.52 - Math.sin(a) * .1 - v * .34, Z + .06 + Math.sin(a) * .72]; }, k % 2 ? CREMA : teja, { grosor: .03, inv: true }); for (const s of [-1, 1]) { b.barra(s * 1, 2.1, Z + .04, s * 1, 2.1, Z + .3, .025, NOCHE, { seg: 4, m: 0 }); b.bola(.13, s * 1, 1.94, Z + .3, LUZ, { m: 3, seg: 9, tapa: 7 }); b.caja(.98, .16, .26, s * 1.42, .78, Z + .2, '#B5623F', { r: .02 }); flores(b, s * 1.42 - .42, s * 1.42 + .42, .92, Z + .2, 7, s > 0 ? CORAL : OROL); }
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { b.bola(.24, s * (1.1 + k * .5), .2, Z + 1.7, k % 2 ? '#47987A' : '#5BAE8D', { seg: 7, tapa: 5 }); flores(b, s * (1.1 + k * .5) - .15, s * (1.1 + k * .5) + .15, .4, Z + 1.75, 3, k % 2 ? OROL : CORAL); }
  }
  if (n < 3) { aguas(b, w, d, h + .14, 1.35, teja); b.caja(.42, .9, .42, 1.3, h + 1, -.5, '#B5623F', { r: .03 }); b.caja(.54, .12, .54, 1.3, h + 1.48, -.5, CREMA, { r: .03 }); b.torno([[.09, 0], [.12, .1], [.03, .34]], 0, h + 1.52, 0, ORO, { seg: 8, m: 2 }); }
  else { // segundo piso con balcón
    b.caja(w + .5, .2, d + .5, 0, h + .16, 0, CREMA, { r: .04 }); const w2 = 3.5; const d2 = 2.7; const h2 = 2.1; const y = h + .2; b.caja(w2, h2, d2, 0, y + h2 / 2, -.25, pared, { r: .04 }); for (const s of [-1, 1]) b.caja(.24, h2, .24, s * w2 / 2, y + h2 / 2, d2 / 2 - .25, marco, { r: .03 });
    for (const s of [-1, 1]) ventana(b, s * 1.12, y + .5, d2 / 2 - .23, marco, .34, .5);
    b.barra(-w / 2 - .1, y + .66, Z + .1, w / 2 + .1, y + .66, Z + .1, .045, ORO, { seg: 6, m: 2 }); for (let k = 0; k <= 12; k++) b.barra(-w / 2 - .05 + k * (w + .1) / 12, y + .05, Z + .1, -w / 2 - .05 + k * (w + .1) / 12, y + .66, Z + .1, .025, CREMA, { seg: 4, m: 0 });
    if (n < 5) { b.entra(0, 0, -.25); aguas(b, w2, d2, y + h2 + .04, 1.2, teja); b.torno([[.09, 0], [.12, .1], [.03, .4]], 0, y + h2 + 1.24, 0, ORO, { seg: 8, m: 2 }); b.sale(); }
    else { b.entra(0, 0, -.25); b.caja(w2 + .4, .2, d2 + .4, 0, y + h2 + .06, 0, CREMA, { r: .04 }); b.torno([[1.24, 0], [1.24, .3], [1.34, .36], [1.36, .5]], 0, y + h2 + .12, 0, PIEDRA, { seg: 22 }); b.torno([[1.32, 0], [1.42, .42], [1.3, .98], [.92, 1.5], [.42, 1.86], [.1, 2.04]], 0, y + h2 + .6, 0, (s) => (s % 2 ? ORO : '#F4C566'), { seg: 22, m: 2 }); for (let k = 0; k < 8; k++) { const a = (k + .5) / 8 * TAU; b.caja(.26, .24, .06, Math.sin(a) * 1.25, y + h2 + .3, Math.cos(a) * 1.25, '#FFD79A', { ry: a, m: 3, r: .01 }); } b.torno([[.12, 0], [.16, .12], [.05, .3], [.03, .7]], 0, y + h2 + 2.6, 0, OROL, { seg: 8, m: 2 }); b.sale(); }
  }
  if (n >= 4) { // torre con cúpula y arco del jardín
    const x = w / 2 + .1; const z = -Z + .55; const H = 6.1; b.torno([[.86, 0], [.86, .3], [.74, .4], [.7, H - .3], [.86, H - .1], [.9, H + .1], [0, H + .1]], x, 0, z, pared, { seg: 16 }); b.dona(.75, .06, x, H * .5, z, marco, { rx: Math.PI / 2, a: 6, b: 20, m: 0 }); for (const yy of [1.6, 4]) for (const a of [0, .95]) { b.entra(x, 0, z, 0, a, 0); b.placa(arco(.2, .46, 7), .1, 0, yy, .7, '#FFD79A', { m: 3 }); b.sale(); }
    b.torno([[.92, 0], [1, .3], [.84, .82], [.44, 1.24], [.08, 1.5]], x, H + .1, z, teja, { seg: 16, m: 1 }); b.torno([[.09, 0], [.13, .12], [.03, .5]], x, H + 1.56, z, ORO, { seg: 8, m: 2 });
    for (const s of [-1, 1]) { b.torno([[.24, 0], [.24, .14], [.13, .22], [.11, 2.2], [.2, 2.32]], s * 1.15, 0, 3.7, CREMA, { seg: 10 }); } b.tubo(Array.from({ length: 13 }, (_, k) => { const a = Math.PI * (1 - k / 12); return [Math.cos(a) * 1.15, 2.34 + Math.sin(a) * .8, 3.7]; }), .09, marco, { seg: 6, m: 0 }); for (let k = 0; k < 9; k++) { const a = Math.PI * (k + .5) / 9; b.bola(.14, Math.cos(a) * 1.17, 2.34 + Math.sin(a) * .84, 3.74, k % 2 ? CORAL : PASTOB, { seg: 6, tapa: 5 }); }
  }
  if (n >= 5) for (const s of [-1, 1]) { b.torno([[.3, 0], [.3, .16], [.2, .24], [.2, .62], [.3, .7], [0, .7]], s * 2.35, 0, 2.6, PIEDRA, { seg: 12 }); b.placa(estrella(5, .34, .15), .1, s * 2.35, 1.08, 2.6, ORO, { m: 2, jit: 0 }); }
  b.sale();
}
/** Dónde va el emblema en la fachada, según el nivel. */
export const EMBLEMA_EN = (n) => (n >= 3 ? [0, 4.05, 1.3, 1.1] : [0, 3.02, 1.5, 1.15]);
function lote(b) { // libre: cuerda y letrero
  b.caja(LADO - .5, .1, LADO - .5, 0, .05, 0, '#6FA98A', { r: .03 }); b.caja(LADO - 1.4, .04, LADO - 1.4, 0, .11, 0, '#7DB696', { r: .02 }); const e = 2.9; for (const [x, z] of [[-e, -e], [e, -e], [-e, e], [e, e], [0, -e], [-e, 0], [e, 0]]) { b.cil(.06, .08, .7, x, .42, z, '#9A5B3F', { seg: 7 }); b.bola(.09, x, .8, z, OROL, { seg: 7, tapa: 5 }); }
  for (const [x0, z0, x1, z1] of [[-e, e, -e, 0], [-e, 0, -e, -e], [-e, -e, 0, -e], [0, -e, e, -e], [e, -e, e, 0], [e, 0, e, e]]) b.tubo(Array.from({ length: 7 }, (_, k) => { const t = k / 6; return [lerp(x0, x1, t), .7 - Math.sin(t * Math.PI) * .18, lerp(z0, z1, t)]; }), .03, CORAL, { seg: 5, m: 0 });
  for (const s of [-1, 1]) b.cil(.06, .07, 1.5, s * .7, .8, 1.6, '#9A5B3F', { seg: 7 }); b.caja(2, .9, .12, 0, 1.4, 1.64, CREMA, { r: .04 }); b.caja(1.8, .72, .04, 0, 1.4, 1.71, '#2B7A66', { r: .02 }); b.caja(.12, .42, .04, 0, 1.4, 1.75, CREMA, { r: .01, jit: 0 }); b.caja(.42, .12, .04, 0, 1.4, 1.75, CREMA, { r: .01, jit: 0 });
}

/** Arma el hall. guilds: hasta 12, en orden de lote: { nivel, colores: { fondo, tinta } } o null si está libre. */
export function hall({ linea = true, guilds = [] } = {}) {
  semilla(2027); const G = new THREE.Group(); const A = ambiente({ ...LUCES, sol: [.35, .86, .42], nie: '#8A5A96', nd: [40, 120] }); const mat = toon(A); const lin = contorno(A, { g: .022, min: 1 });
  const pon = (f, { con = linea, sombra = true, en = G } = {}) => { const b = new B({ jit: .012 }); f(b); const p = pieza(b.geo(), mat, con ? lin : null, { sombra }); en.add(p); return p; };
  pon(calles, { con: false, sombra: false }); for (let k = 0; k < 4; k++) pon((b) => edificio(b, k), { con: false, sombra: false }); pon(techo, { con: false, sombra: false }); pon(fondo); pon(registro);
  pon((b) => { for (const [x, z, r] of HALL.bultos) if (r === .3) farol(b, x, z); });
  const S = pieza(saturno(), mat, linea ? lin : null, { sombra: false }); S.position.set(0, 4.75, 0); S.rotation.z = .38; const giro = new THREE.Group(); giro.add(S); G.add(giro);
  const luna = pieza((() => { const b = new B({ jit: 0, ao: false }); b.bola(.2, 0, 0, 0, '#F3EAFF', { seg: 12, tapa: 9 }); return b.geo(); })(), mat, linea ? lin : null, { sombra: false }); G.add(luna);
  const casas = LOTES.map((l, k) => { const H = new THREE.Group(); H.position.set(l.x, 0, l.z); H.rotation.y = l.ry; G.add(H); return { H, l, k }; });
  /** Dibuja (o vuelve a dibujar) un lote. */
  const levanta = (k, guild) => { const c = casas[k]; for (const o of [...c.H.children]) { c.H.remove(o); o.traverse((m) => m.geometry && m.geometry.dispose()); } semilla(500 + k); pon((b) => (guild ? casa(b, guild.nivel, guild.colores) : lote(b)), { en: c.H }); c.guild = guild; return c; };
  casas.forEach((c, k) => levanta(k, guilds[k] || null)); G.add(cielo());
  const F = [[0, 3.4, 2.2, 6, '#FFB870'], [0, 3, 15, 7, '#FFB870'], [0, 3, -15, 7, '#FFB870'], [-13, 3, 0, 7, '#FFB870'], [13, 3, 0, 7, '#FFB870'], [0, 3, -27, 7, '#FFC98A']]; F.forEach(([x, y, z, r, c], k) => { A.uFP.value[k].set(x, y, z, r); A.uFC.value[k].copy(C3(c)).multiplyScalar(.5); });
  return { G, A, mat, lin, casas, levanta, vive(t) { S.rotation.y = t * .35; luna.position.set(Math.sin(t * .5) * 1.9, 4.95 + Math.sin(t * .5) * .4, Math.cos(t * .5) * 1.9); } };
}
export { MUROB, PISO };
