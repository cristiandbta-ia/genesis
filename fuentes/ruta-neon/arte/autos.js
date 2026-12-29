// Persever Z · autos. Siete carrocerías propias modeladas por código (curvas a lo largo del auto) y forjadas como pixel art.
// Números de color: 1-8 pintura · 9-12 franja · 13-18 vidrio · 19-23 negro · 24-27 metal · 29-31 luz roja · 32 ámbar · 34 blanca · 35-36 placa
// 38-40 costado de la llanta · 41-42 rin · 128 en adelante: lo que gira de la rueda (ver llanta y rodar) · 43 escape · 46 sombra · 47-49 faro · 50-53 pintura iluminada por las luces · 45 contorno · 64 en adelante: colores fijos de los adornos (adornos.js).
// Un modelo es la carrocería y, si lleva adornos que cambian su dibujo, «cuerpo~vinil.alerón.techo.calcomanía».
import { curva, malla, forjar } from './forja.js';
import { MATS_ADORNO, vinil, calca, ponerAleron, ponerTecho, coloresAdorno, matiz } from './adornos.js';
import { rgb, comp, TRAMA, mez32 } from './marco.js';

const P = 1, FR = 2, V = 3, N = 4, MT = 5, RJ = 6, NU = 7, RO = 8, AM = 9, BL = 10, PL = 11, PT = 12, LL = 13, RI = 14, ES = 15, SO = 16, FO = 17, FN = 18, LN = 19, NC = 21, VC = 22;
const MATS = [null,
  { i: 1, n: 8, tipo: 'pintura' }, { i: 9, n: 4, tipo: 'pintura' }, { i: 13, n: 6, tipo: 'vidrio' }, { i: 19, n: 4, tipo: 'mate', trama: 0.4 }, { i: 24, n: 4, tipo: 'metal' },
  { i: 30, n: 1, tipo: 'luz', peso: 1.7 }, { i: 31, n: 1, tipo: 'luz', peso: 2 }, { i: 29, n: 1, tipo: 'luz', peso: 1.2 }, { i: 32, n: 1, tipo: 'luz', peso: 1.3 }, { i: 34, n: 1, tipo: 'luz', peso: 1.3 },
  { i: 35, n: 1, tipo: 'luz' }, { i: 36, n: 1, tipo: 'luz' }, { i: 38, n: 3, tipo: 'mate', trama: 0.3 }, { i: 41, n: 2, tipo: 'metal' }, { i: 43, n: 1, tipo: 'luz' }, { i: 46, n: 1, tipo: 'luz' },
  { i: 48, n: 1, tipo: 'luz', peso: 1.4 }, { i: 49, n: 1, tipo: 'luz', peso: 1.7 }, { i: 2, n: 1, tipo: 'luz', peso: 0.8 }, { i: 1, n: 4, tipo: 'pintura' }, { i: 22, n: 2, tipo: 'mate', trama: 0.2 }, { i: 16, n: 2, tipo: 'vidrio', trama: 0.3 }, ...MATS_ADORNO];
// Ruedas que giran sin volver a forjar: el labrado y los rayos se dibujan en 6 pasos, cada uno con sus propios números de color, y rodar() los va corriendo en la paleta.
const PASOS_R = 6, HU = MATS.length, RY = HU + PASOS_R; for (let k = 0; k < PASOS_R; k += 1) MATS.push({ i: 128 + k * 3, n: 3, tipo: 'mate', trama: 0.35 }); for (let k = 0; k < PASOS_R; k += 1) MATS.push({ i: 146 + k * 2, n: 2, tipo: 'metal', trama: 0.4 });
export const VUELTA_R = PASOS_R * 3; // el labrado repite cada 6 pasos y los rayos, tres veces más separados, cada 18
export function rodar(pal, fase) { // fase: cuántos pasos ha girado (crece hacia adelante)
  const f = ((Math.floor(fase) % VUELTA_R) + VUELTA_R) % VUELTA_R, g = Math.floor(f / 3);
  for (let k = 0; k < PASOS_R; k += 1) { const a = (k - f + VUELTA_R) % PASOS_R, b = (k - g + PASOS_R) % PASOS_R, de = a < 3 ? 160 : 163, ry = b < 3 ? 41 : 166; for (let q = 0; q < 3; q += 1) pal[128 + k * 3 + q] = pal[de + q]; pal[146 + k * 2] = pal[ry]; pal[147 + k * 2] = pal[ry + 1]; }
  return pal;
}
// Una rueda completa: costado de adentro, piso labrado en flecha, hombro redondo, costado de afuera y el rin hundido, para que el hule siempre lo tape de canto.
// lado: -1 izquierda, 1 derecha · x: cara de afuera · an: ancho · hondo: cuánto se mete el rin · tacos: dibujos del labrado en la vuelta (los rayos son la tercera parte)
function llanta(M, lado, x, y, z, r, an, hondo, tacos, nseg) {
  const h = an * 0.17, P = [[an, 0.3], [an, 0.9], [an - h, 1], [h, 1], [0, 0.9], [0, 0.7], [h * 0.5, 0.61], [hondo, 0.55], [hondo, 0.2], [hondo * 0.6, 0]], n = P.length - 1, vta = Math.PI * 2;
  const taco = (a, q) => { const v = (a * tacos) / vta + Math.abs(q - 0.5) * 1.1; return HU + Math.floor((v - Math.floor(v)) * PASOS_R); };
  M.superficie((a, t) => { const i = Math.min(n - 1, Math.floor(t)), u = t - i, d = P[i][0] + (P[i + 1][0] - P[i][0]) * u, k = (P[i][1] + (P[i + 1][1] - P[i][1]) * u) * r; return [lado * (x - d), y + Math.cos(a) * k, z + Math.sin(a) * k]; }, nseg, n, (a, t) => {
    if (t < 1) return N; if (t < 2) return taco(a, 0); if (t < 3) return Math.abs(t - 2.5) < 0.035 ? N : taco(a, t - 2); if (t < 4) return taco(a, 1);
    if (t < 6) return LL; if (t < 7) return t < 6.6 ? RI : SO; if (t > 8.2) return RI; const v = (a * tacos) / 3 / vta; return RY + Math.floor((v - Math.floor(v)) * PASOS_R);
  }, [0, vta, 0, n], lado < 0);
}

const lin = (p) => (t) => { if (t <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i += 1) if (t <= p[i][0]) return p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * (t - p[i - 1][0])) / (p[i][0] - p[i - 1][0]); return p[p.length - 1][1]; };
const placa = (x, y, w = 0.25, h = 0.065, y0 = 0.465) => (x < w && Math.abs(y - y0) < h ? (Math.abs(y - y0) < h * 0.45 && x < w * 0.8 && Math.floor((x + 0.02) * 26) % 3 !== 2 ? PT : PL) : 0);

// Diseños. Curvas: [[z, valor], …] de la cola (z negativa) a la trompa. aB/yB zócalo, aM/yM parte más ancha, aH/yH hombro, aT/yT orilla de la tapa, yC centro.
// tras: perfil trasero [[y, z, medio ancho], …] de abajo a arriba; atras(x, y) y frente(x, y) dicen el material de cada punto.
const DISENOS = {
  neon: { // cuña ancha de motor central: barra de luz a todo lo ancho y alerón delgado
    aB: [[-2.1, 0.8], [-1.35, 0.9], [0, 0.86], [1.35, 0.88], [2.15, 0.62]], yB: [[-2.1, 0.26], [-1.3, 0.18], [1.6, 0.16], [2.15, 0.2]],
    aM: [[-2.1, 0.92], [-1.75, 0.97], [-1.3, 0.985], [-0.7, 0.93], [0, 0.89], [0.8, 0.9], [1.35, 0.95], [1.8, 0.88], [2.15, 0.66]], yM: [[-2.1, 0.55], [-1.3, 0.56], [0, 0.45], [1.35, 0.46], [2.15, 0.34]],
    aH: [[-2.1, 0.86], [-1.3, 0.9], [-0.5, 0.84], [0, 0.8], [1.35, 0.85], [1.8, 0.76], [2.15, 0.54]], yH: [[-2.1, 0.8], [-1.3, 0.86], [-0.5, 0.8], [0, 0.74], [1.35, 0.66], [1.8, 0.54], [2.15, 0.4]],
    aT: [[-2.1, 0.74], [-1.3, 0.7], [0, 0.66], [1.35, 0.62], [2.15, 0.4]], yT: [[-2.1, 0.86], [-1.3, 0.91], [-0.5, 0.87], [0, 0.8], [1.35, 0.66], [2.15, 0.42]], yC: [[-2.1, 0.87], [-1.3, 0.92], [-0.5, 0.88], [0, 0.82], [1.35, 0.68], [2.15, 0.43]],
    tras: [[0.17, -1.96, 0.78], [0.33, -2.12, 0.9], [0.35, -2.18, 0.94], [0.5, -2.21, 0.955], [0.59, -2.17, 0.95], [0.61, -2.1, 0.93], [0.79, -2.09, 0.9], [0.8, -2.16, 0.88], [0.87, -2.12, 0.8]],
    atras(x, y) {
      if (y > 0.795) return y < 0.815 ? LN : P;
      if (y > 0.605) { if (y > 0.64 && y < 0.765 && x > 0.3 && x < 0.89) return y > 0.685 && y < 0.725 ? NU : RJ; if (x < 0.27 && y > 0.688 && y < 0.722) return RJ; return x < 0.27 && y > 0.64 && y < 0.765 ? N : LN; }
      if (y > 0.34) { const q = placa(x, y); if (q) return q; if (x < 0.3 && y > 0.385 && y < 0.545) return N; if (x > 0.62 && x < 0.84 && y > 0.4 && y < 0.435) return RO; if (x > 0.62 && x < 0.86 && y > 0.5 && y < 0.53) return LN; return P; }
      return (x * 7.2) % 1 < 0.22 && x < 0.7 ? NC : N;
    },
    escapes: [[-0.34, 0.27, 0.062], [-0.19, 0.27, 0.062], [0.19, 0.27, 0.062], [0.34, 0.27, 0.062]],
    frente(x, y) { if (y > 0.3 && y < 0.39 && x > 0.32 && x < 0.58) return y > 0.33 ? FN : FO; if (y < 0.29 && x < 0.5) return N; if (y < 0.22) return N; return P; },
    cab: { z: [-1.4, -0.42, 0.12, 1.06], b: 0.71, t: 0.5, y: 1.13, lama: true }, aleron: { y: 1.05, z: -1.92, a: 0.94, c: 0.24, e: 0.035, x: 0.62 }, tomas: true },
  ligero: { // deportivo chico y redondo: cuatro calaveras redondas y cola de pato
    aB: [[-1.85, 0.74], [-1.2, 0.84], [0, 0.82], [1.2, 0.83], [1.9, 0.6]], yB: [[-1.85, 0.28], [-1.2, 0.2], [1.4, 0.18], [1.9, 0.24]],
    aM: [[-1.85, 0.82], [-1.5, 0.91], [-1.15, 0.935], [-0.6, 0.88], [0.2, 0.86], [0.8, 0.87], [1.2, 0.91], [1.6, 0.83], [1.9, 0.62]], yM: [[-1.85, 0.56], [0, 0.52], [1.9, 0.44]],
    aH: [[-1.85, 0.74], [-1.2, 0.83], [0, 0.78], [1.2, 0.8], [1.9, 0.5]], yH: [[-1.85, 0.78], [-1.2, 0.86], [0, 0.82], [1.2, 0.78], [1.6, 0.68], [1.9, 0.54]],
    aT: [[-1.85, 0.6], [-1.2, 0.64], [0, 0.62], [1.2, 0.58], [1.9, 0.36]], yT: [[-1.85, 0.86], [-1.2, 0.93], [0, 0.89], [1.2, 0.83], [1.6, 0.73], [1.9, 0.57]], yC: [[-1.85, 0.88], [-1.2, 0.95], [0, 0.92], [1.2, 0.86], [1.6, 0.75], [1.9, 0.58]],
    tras: [[0.2, -1.76, 0.7], [0.32, -1.88, 0.8], [0.36, -1.95, 0.84], [0.5, -1.99, 0.87], [0.62, -1.97, 0.865], [0.72, -1.93, 0.84], [0.82, -1.91, 0.8], [0.86, -1.97, 0.74], [0.9, -1.92, 0.66]],
    atras(x, y) {
      for (let k = 0; k < 2; k += 1) { const cx = k ? 0.415 : 0.66, r = k ? 0.095 : 0.112, d = Math.hypot(x - cx, y - 0.665); if (d < r) return d < r * 0.42 ? NU : d < r * 0.8 ? RJ : RO; if (d < r + 0.028) return MT; }
      const q = placa(x, y, 0.23, 0.062, 0.47); if (q) return q; if (y > 0.835 && y < 0.852) return LN; if (y < 0.33) return N; if (x < 0.27 && y > 0.4 && y < 0.54) return LN; if (y > 0.38 && y < 0.395 && x > 0.3) return LN; if (x > 0.6 && x < 0.76 && y > 0.43 && y < 0.465) return AM; return P;
    },
    escapes: [[0, 0.3, 0.075]],
    frente(x, y) { const d = Math.hypot(x - 0.45, y - 0.52); if (d < 0.1) return d < 0.06 ? FN : FO; if (y < 0.4 && x < 0.32) return N; if (y < 0.26) return N; return P; },
    cab: { z: [-1.45, -0.62, 0.1, 0.92], b: 0.68, t: 0.52, y: 1.24 }, cola: true, franja: 0.17 },
  pesado: { // muscle ancho: tres luces verticales por lado, alerón grande y toma en el cofre
    aB: [[-2.3, 0.84], [-1.4, 0.94], [0, 0.93], [1.5, 0.94], [2.35, 0.8]], yB: [[-2.3, 0.3], [-1.4, 0.22], [1.6, 0.2], [2.35, 0.26]],
    aM: [[-2.3, 0.94], [-1.9, 1.0], [-1.4, 1.03], [-0.7, 0.97], [0, 0.95], [0.9, 0.97], [1.5, 1.01], [2, 0.96], [2.35, 0.86]], yM: [[-2.3, 0.6], [0, 0.56], [2.35, 0.5]],
    aH: [[-2.3, 0.88], [-1.4, 0.94], [0, 0.88], [1.5, 0.92], [2.35, 0.76]], yH: [[-2.3, 0.88], [-1.4, 0.94], [-0.4, 0.9], [1.5, 0.86], [2.1, 0.8], [2.35, 0.7]],
    aT: [[-2.3, 0.78], [-1.4, 0.76], [0, 0.74], [1.5, 0.72], [2.35, 0.62]], yT: [[-2.3, 0.95], [-1.4, 0.99], [-0.4, 0.96], [1.5, 0.9], [2.1, 0.84], [2.35, 0.73]], yC: [[-2.3, 0.96], [-1.4, 1.0], [-0.4, 0.98], [1.5, 0.93], [2.1, 0.86], [2.35, 0.74]],
    tras: [[0.22, -2.18, 0.84], [0.34, -2.32, 0.94], [0.38, -2.42, 0.99], [0.54, -2.45, 1.0], [0.58, -2.38, 0.98], [0.6, -2.3, 0.96], [0.87, -2.27, 0.93], [0.88, -2.36, 0.9], [0.96, -2.3, 0.82]],
    atras(x, y) {
      if (y > 0.872) return y < 0.89 ? LN : P;
      if (y > 0.595) { for (const cx of [0.44, 0.62, 0.8]) if (Math.abs(x - cx) < 0.066 && y > 0.65 && y < 0.83) return Math.abs(x - cx) < 0.026 && y > 0.68 && y < 0.8 ? NU : RJ; if (x < 0.3 && y > 0.66 && y < 0.82) return Math.abs(y - 0.74) < 0.012 ? MT : N; return x < 0.92 && y > 0.62 && y < 0.855 ? N : P; }
      if (y > 0.36) { const q = placa(x, y, 0.27, 0.066, 0.47); if (q) return q; if (y > 0.525 && y < 0.55) return MT; if (x > 0.66 && x < 0.88 && y > 0.41 && y < 0.45) return RO; return P; }
      return (x * 5.4) % 1 < 0.2 && x < 0.8 ? NC : N;
    },
    escapes: [[-0.62, 0.3, 0.085], [-0.42, 0.3, 0.085], [0.42, 0.3, 0.085], [0.62, 0.3, 0.085]],
    frente(x, y) { if (y > 0.54 && y < 0.7 && x < 0.74) { for (const cx of [0.62, 0.42]) { const d = Math.hypot(x - cx, y - 0.62); if (d < 0.075) return d < 0.045 ? FN : FO; } return N; } if (y < 0.44 && x < 0.5) return N; if (y < 0.3) return N; return P; },
    cab: { z: [-1.72, -0.85, 0.02, 0.86], b: 0.78, t: 0.57, y: 1.33 }, aleron: { y: 1.24, z: -2.08, a: 0.98, c: 0.3, e: 0.05, x: 0.7 }, franja: 0.3, cofre: true },
  sedan: { // sedán de calle arreglado: calaveras envolventes y alerón discreto
    aB: [[-2.2, 0.76], [-1.35, 0.86], [0, 0.86], [1.4, 0.86], [2.2, 0.68]], yB: [[-2.2, 0.28], [-1.35, 0.2], [1.5, 0.19], [2.2, 0.24]],
    aM: [[-2.2, 0.85], [-1.8, 0.91], [-1.35, 0.93], [0, 0.89], [1.4, 0.92], [1.9, 0.87], [2.2, 0.74]], yM: [[-2.2, 0.6], [0, 0.55], [2.2, 0.46]],
    aH: [[-2.2, 0.8], [-1.35, 0.85], [0, 0.82], [1.4, 0.83], [2.2, 0.64]], yH: [[-2.2, 0.88], [-1.3, 0.93], [0, 0.9], [1.4, 0.82], [2.2, 0.64]],
    aT: [[-2.2, 0.7], [-1.35, 0.7], [0, 0.7], [1.4, 0.66], [2.2, 0.5]], yT: [[-2.2, 0.95], [-1.3, 0.98], [0, 0.96], [1.4, 0.87], [2.2, 0.68]], yC: [[-2.2, 0.96], [-1.3, 0.99], [0, 0.98], [1.4, 0.9], [2.2, 0.69]],
    tras: [[0.22, -2.1, 0.74], [0.34, -2.24, 0.84], [0.37, -2.31, 0.88], [0.52, -2.33, 0.9], [0.6, -2.28, 0.89], [0.62, -2.24, 0.88], [0.86, -2.22, 0.86], [0.9, -2.25, 0.83], [0.96, -2.2, 0.74]],
    atras(x, y) {
      if (y > 0.63 && y < 0.83 && x > 0.44 && x < 0.86) { if (y > 0.79 || x < 0.47) return RO; if (y < 0.69 && x < 0.62) return BL; if (y < 0.69) return AM; return y > 0.72 && y < 0.76 ? NU : RJ; }
      const q = placa(x, y, 0.24, 0.062, 0.72); if (q) return q; if (y > 0.86 && y < 0.875) return LN; if (y > 0.6 && y < 0.615) return LN; if (x < 0.44 && y > 0.8 && y < 0.83) return MT; if (y < 0.34) return N; if (y > 0.44 && y < 0.465) return LN; return P;
    },
    escapes: [[0.5, 0.29, 0.07], [0.66, 0.29, 0.07]],
    frente(x, y) { if (y > 0.5 && y < 0.62 && x > 0.4 && x < 0.66) return x > 0.5 ? FN : FO; if (y > 0.48 && y < 0.6 && x < 0.36) return N; if (y < 0.38 && x < 0.5) return N; if (y < 0.27) return N; return P; },
    cab: { z: [-1.55, -0.8, 0.12, 1.0], b: 0.75, t: 0.57, y: 1.4 }, aleron: { y: 1.12, z: -2.05, a: 0.78, c: 0.2, e: 0.035, x: 0.58 } },
  picop: { // camioneta de carreras: caja abierta, luces verticales y barra
    aB: [[-2.4, 0.84], [-1.4, 0.92], [0, 0.9], [1.5, 0.92], [2.3, 0.78]], yB: [[-2.4, 0.42], [-1.4, 0.34], [1.6, 0.32], [2.3, 0.38]],
    aM: [[-2.4, 0.9], [-1.4, 0.98], [0, 0.92], [1.5, 0.98], [2, 0.93], [2.3, 0.84]], yM: [[-2.4, 0.72], [0, 0.68], [2.3, 0.62]],
    aH: [[-2.4, 0.86], [-1.4, 0.92], [0, 0.88], [1.5, 0.9], [2.3, 0.76]], yH: [[-2.4, 1.06], [-1.4, 1.1], [0, 1.08], [1.5, 1.02], [2.3, 0.88]],
    aT: [[-2.4, 0.8], [-1.4, 0.82], [0, 0.78], [1.5, 0.74], [2.3, 0.62]], yT: [[-2.4, 1.12], [-0.6, 1.15], [0, 1.14], [1.5, 1.07], [2.3, 0.92]], yC: [[-2.4, 0.9], [-0.75, 0.9], [-0.6, 1.14], [0, 1.16], [1.5, 1.1], [2.3, 0.94]],
    tras: [[0.3, -2.3, 0.78], [0.42, -2.46, 0.88], [0.46, -2.5, 0.9], [0.58, -2.5, 0.92], [0.62, -2.43, 0.91], [0.9, -2.42, 0.9], [1.08, -2.42, 0.88], [1.13, -2.4, 0.85]],
    atras(x, y) {
      if (x > 0.72 && x < 0.86 && y > 0.68 && y < 1.02) { if (y < 0.74) return BL; if (y > 0.96) return AM; return x > 0.77 && x < 0.81 ? NU : RJ; }
      const q = placa(x, y, 0.22, 0.056, 0.52); if (q) return q; if (y > 0.46 && y < 0.6) return MT; if (y < 0.44) return N; if (x < 0.16 && y > 0.93 && y < 0.98) return N; if (x < 0.66 && ((y > 0.655 && y < 0.67) || (y > 1.035 && y < 1.05))) return LN; if (x > 0.66 && x < 0.685 && y > 0.65) return LN; return P;
    },
    escapes: [[-0.6, 0.38, 0.075], [0.6, 0.38, 0.075]],
    frente(x, y) { if (y > 0.68 && y < 0.82 && x > 0.5 && x < 0.76) return FN; if (y > 0.64 && y < 0.84 && x < 0.46) return N; if (y < 0.54) return N; return P; },
    cab: { z: [-0.72, -0.5, 0.2, 0.95], b: 0.8, t: 0.66, y: 1.7 }, llanta: 0.4, barra: true },
  monster: { // camioneta subida en llantas gigantes, con jaula, faros en el techo y colmillos
    aB: [[-2.0, 0.76], [-1.2, 0.86], [0, 0.86], [1.3, 0.87], [2.05, 0.74]], yB: [[-2.0, 0.44], [-1.2, 0.36], [1.4, 0.34], [2.05, 0.42]],
    aM: [[-2.0, 0.84], [-1.2, 0.94], [0, 0.9], [1.3, 0.95], [1.8, 0.9], [2.05, 0.8]], yM: [[-2.0, 0.72], [0, 0.68], [2.05, 0.64]],
    aH: [[-2.0, 0.8], [-1.2, 0.89], [0, 0.86], [1.3, 0.88], [2.05, 0.72]], yH: [[-2.0, 1.02], [-1.2, 1.06], [0, 1.05], [1.3, 1.0], [2.05, 0.88]],
    aT: [[-2.0, 0.74], [-1.2, 0.79], [0, 0.77], [1.3, 0.72], [2.05, 0.58]], yT: [[-2.0, 1.08], [-0.6, 1.11], [0, 1.11], [1.3, 1.07], [2.05, 0.93]], yC: [[-2.0, 0.88], [-0.75, 0.88], [-0.6, 1.1], [0, 1.13], [1.3, 1.1], [2.05, 0.95]],
    tras: [[0.34, -1.92, 0.7], [0.44, -2.06, 0.8], [0.6, -2.1, 0.84], [0.66, -2.04, 0.84], [0.9, -2.03, 0.83], [1.04, -2.03, 0.82], [1.09, -2.01, 0.79]],
    atras(x, y) {
      for (const cy of [0.76, 0.92]) { const d = Math.hypot(x - 0.66, y - cy); if (d < 0.082) return d < 0.03 ? NU : d < 0.064 ? RJ : RO; if (d < 0.1) return MT; }
      const q = placa(x, y, 0.22, 0.056, 0.55); if (q) return q; if (y > 0.47 && y < 0.63) return (x * 6) % 1 < 0.16 ? N : MT; if (y < 0.47) return N; if (x < 0.5 && y > 0.7 && y < 0.98) return x < 0.46 && y > 0.735 && y < 0.945 ? P : LN; return P;
    },
    escapes: [[-0.36, 0.4, 0.085], [0.36, 0.4, 0.085]],
    frente(x, y) { if (y > 0.68 && y < 0.84 && x > 0.48 && x < 0.72) return FN; if (y > 0.6 && y < 0.88 && x < 0.44) return (x * 9) % 1 < 0.3 ? MT : N; if (y < 0.54) return N; return P; },
    cab: { z: [-0.74, -0.5, 0.2, 0.9], b: 0.78, t: 0.64, y: 1.62 }, llanta: 0.62, sube: 0.64, monster: true },
  veloz: { // prototipo bajísimo: cabina de gota, difusor enorme, luces en V y dos aletas con ala
    aB: [[-2.3, 0.86], [-1.45, 0.98], [-0.2, 0.84], [1.5, 0.94], [2.45, 0.7]], yB: [[-2.3, 0.24], [-1.4, 0.13], [1.7, 0.11], [2.45, 0.14]],
    aM: [[-2.3, 0.97], [-1.9, 1.03], [-1.45, 1.05], [-0.75, 0.95], [-0.2, 0.87], [0.7, 0.9], [1.5, 1.01], [2.05, 0.92], [2.45, 0.74]], yM: [[-2.3, 0.52], [-1.4, 0.5], [0, 0.38], [1.5, 0.42], [2.45, 0.24]],
    aH: [[-2.3, 0.9], [-1.45, 0.96], [-0.5, 0.8], [0, 0.72], [1.5, 0.92], [2.0, 0.78], [2.45, 0.56]], yH: [[-2.3, 0.74], [-1.45, 0.82], [-0.5, 0.7], [0, 0.6], [1.5, 0.64], [2.0, 0.46], [2.45, 0.29]],
    aT: [[-2.3, 0.7], [-1.45, 0.66], [0, 0.52], [1.5, 0.6], [2.45, 0.36]], yT: [[-2.3, 0.77], [-1.45, 0.8], [-0.5, 0.74], [0, 0.64], [1.5, 0.55], [2.45, 0.31]], yC: [[-2.3, 0.76], [-1.45, 0.82], [-0.5, 0.8], [0, 0.7], [1.5, 0.5], [2.45, 0.32]],
    tras: [[0.16, -2.02, 0.8], [0.3, -2.22, 0.92], [0.34, -2.32, 0.98], [0.46, -2.36, 1.0], [0.52, -2.3, 0.99], [0.54, -2.26, 0.97], [0.7, -2.26, 0.94], [0.72, -2.32, 0.92], [0.77, -2.28, 0.84]],
    atras(x, y) {
      const v = 0.42 + x * 0.27, d = Math.abs(y - v); if (x > 0.24 && x < 0.96 && d < 0.036) return d < 0.013 ? NU : RJ; if (x > 0.24 && x < 0.97 && d < 0.062) return N;
      { const e = Math.max(Math.abs(x) * 0.9, Math.abs(y - 0.6) * 1.5 + Math.abs(x) * 0.5); if (e < 0.17) return e < 0.1 ? ES : MT; } if (y > 0.54 && y < 0.7) return x < 0.9 && x > 0.2 ? N : P;
      if (y > 0.36 && y < 0.5) { const q = placa(x, y, 0.2, 0.05, 0.42); return q || P; } if (y >= 0.7) return P; return (x * 6.4) % 1 < 0.3 ? NC : N;
    },
    escapes: [[0, 0.6, 0.085]],
    frente(x, y) { if (x > 0.36 && x < 0.66 && Math.abs(y - 0.2 - x * 0.08) < 0.02) return FN; if (y < 0.17) return N; return x < 0.16 ? N : P; },
    cab: { z: [-1.62, -0.6, 0.16, 1.26], b: 0.55, t: 0.36, y: 1.05 }, aleron: { y: 1.12, z: -2.16, a: 0.98, c: 0.3, e: 0.032, x: 0.8, aletas: true }, tomas: true, llanta: 0.36, espejo: 0.0 },
};
export const CARROCERIAS = Object.keys(DISENOS);

// Modelo de un auto con los adornos que cambian su dibujo (vinil, alerón, techo y calcomanía)
export const modeloDe = (cuerpo, look) => (look && (look[1] || look[3] || look[4] || look[8]) ? `${cuerpo}~${look[1]}.${look[3]}.${look[4]}.${look[8] || 0}` : cuerpo);
const MALLAS = new Map();
function mallaAuto(modelo) {
  if (MALLAS.has(modelo)) return MALLAS.get(modelo);
  const [id, extra] = modelo.split('~'), [vin, ale, tec, cal] = (extra || '0.0.0.0').split('.').map(Number), pinta = vin || cal ? (zona, a, b, lado) => calca(cal, zona, a, b, lado) || vinil(vin, zona, a, b) || P : () => P;
  const d = DISENOS[id], M = malla(), c = {}, sube = d.sube || 0; for (const k of ['aB', 'yB', 'aM', 'yM', 'aH', 'yH', 'aT', 'yT', 'yC']) c[k] = curva(d[k]);
  const zA = d.aB[0][0], zF = d.aB[d.aB.length - 1][0], rl = d.llanta || 0.335, yl = rl - sube, ejes = [zA * 0.64, zF * 0.63], fr = vin || cal ? 0 : d.franja || 0;
  const seccion = (z, w) => { const p = [[c.aB(z), c.yB(z)], [c.aM(z), c.yM(z)], [c.aH(z), c.yH(z)], [c.aT(z), c.yT(z)], [0, c.yC(z)]], q = w * 4, i = Math.min(3, Math.floor(q)), u = q - i, a = p[Math.max(0, i - 1)], b = p[i], e = p[i + 1], f = p[Math.min(4, i + 2)], h = (k) => 0.5 * (2 * b[k] + (e[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * e[k] - f[k]) * u * u + (3 * b[k] - a[k] - 3 * e[k] + f[k]) * u * u * u); return [Math.max(0, h(0)), h(1)]; };
  // costados y tapas. El material conoce z y w (0 = zócalo, 0.5 = hombro, 0.75 = orilla de la tapa, 1 = centro): con eso pone llantas, puertas, tomas y franjas
  const eje = ejes.map((z) => [z, c.yB(z), c.yM(z), c.yH(z)]), altura = (e, w) => (w < 0.25 ? e[1] + (e[2] - e[1]) * w * 4 : e[2] + (e[3] - e[2]) * (w - 0.25) * 4);
  for (const s of [-1, 1]) {
    M.superficie((z, w) => { const [x, y] = seccion(z, w); return [s * x, y, z]; }, 24, 10, (z, w) => {
      if (w < 0.56) {
        for (let k = 0; k < 2; k += 1) { const e = eje[k], dz = z - e[0]; if (dz < rl + 0.115 && dz > -rl - 0.115) { const dy = altura(e, w) - yl, r = rl + 0.075; if (dz * dz + dy * dy < r * r) return SO; } }
        if (w < 0.07) return N; if (w > 0.1 && ((z > 0.6 && z < 0.636) || (z > -0.636 && z < -0.6))) return LN;
        if (d.tomas && z > -1.0 && z < -0.55 && w > 0.2 && w < 0.42 && z + 1.0 > (0.42 - w) * 1.3) return N;
        return pinta(0, z, w * 2, s);
      }
      const x = (1 - w) * 2.8;
      if (d.tomas && z > -1.86 && z < -1.5 && x < 0.5) return ((z + 1.86) * 11) % 1 < 0.45 ? N : P; // rejilla del motor
      if (d.cofre && z > 0.95 && z < 1.7 && x < 0.2) return N; if (fr && x < fr && x > 0.05) return FR;
      return z > 0.98 && x > 0.55 && x < 0.58 ? LN : pinta(1, z, x * s);
    }, [zA, zF, 0, 1], s > 0);
  }
  // cola y trompa
  const zr = lin(d.tras.map((q) => [q[0], q[1]])), hw = lin(d.tras.map((q) => [q[0], q[2]])), y0 = d.tras[0][0], y1 = d.tras[d.tras.length - 1][0];
  M.superficie((u, y) => [u * hw(y), y, zr(y) + 0.13 * Math.abs(u) ** 3.2], 12, 30, (u, y) => { const x = u * hw(y), m = d.atras(Math.abs(x), y); return m === P ? pinta(3, x, y - y0) : m; }, [-1, 1, y0, y1], true);
  const yf0 = d.yB[d.yB.length - 1][1], yf1 = d.yC[d.yC.length - 1][1], ff = lin([[yf0, d.aB[d.aB.length - 1][1]], [(yf0 + yf1) / 2, d.aM[d.aM.length - 1][1]], [yf1, d.aT[d.aT.length - 1][1]]]);
  M.superficie((u, y) => [u * ff(y), y, zF + 0.1 * (1 - ((y - (yf0 + yf1) / 2) / (yf1 - yf0)) ** 2 * 3) - 0.16 * Math.abs(u) ** 3], 12, 10, (u, y) => d.frente(Math.abs(u * ff(y)), y), [-1, 1, yf0, yf1]);
  M.cuad([-0.8, 0.17, zF * 0.9], [0.8, 0.17, zF * 0.9], [0.8, 0.17, zA * 0.95], [-0.8, 0.17, zA * 0.95], SO, [0, -1, 0]);
  // cabina: medallón, techo, parabrisas y ventanas
  const { z: [za, zb, zc, zd], b, t, y: yt } = d.cab, alto = curva([[za, 0], [za + (zb - za) * 0.5, 0.56], [zb, 0.95], [(zb + zc) / 2, 1], [zc, 0.96], [zc + (zd - zc) * 0.5, 0.56], [zd, 0]]);
  const base = (z) => c.yC(z) - 0.03 + ((id === 'picop' || d.monster) && z < -0.6 ? 0.24 : 0), cabina = (z, w) => { const h = Math.max(0, Math.min(1, alto(z))), yb = base(z), yy = yb + (yt - yb) * h, k = w * 1.0, bz = b - (z > zc ? ((z - zc) / (zd - zc)) * 0.1 : 0) - (z < zb ? ((zb - z) / (zb - za)) * 0.08 : 0), tz = t * (0.5 + 0.5 * Math.min(1, h * 1.3)) + (1 - Math.min(1, h * 1.3)) * bz * 0.5;
    if (k < 0.5) { const u = k / 0.5, e = u * u * (3 - 2 * u); return [bz + (tz - bz) * (u * 0.65 + e * 0.35), yb + (yy - yb) * (1 - (1 - u) * (1 - u) * 0.9 - (1 - u) * 0.1)]; } const u = (k - 0.5) / 0.5; return [tz * (1 - u), yy + 0.035 * h * (1 - (1 - u) * (1 - u))]; };
  for (const s of [-1, 1]) M.superficie((z, w) => { const [x, y] = cabina(z, w); return [s * x, y, z]; }, 20, 10, (z, w) => {
    const atras = (z - za) / (zb - za), ade = (zd - z) / (zd - zc);
    if (w > 0.3 && atras > 0.08 && atras < 0.86) { if (d.cab.lama) return (atras * 4.4) % 1 < 0.34 ? N : V; const q = w * 1.5 + atras * 0.8; return s < 0 && ((q > 1.05 && q < 1.22) || (q > 1.3 && q < 1.36)) ? VC : V; } // medallón: persianas en la cuña; reflejo en diagonal en los demás
    if (w > 0.27 && ade > 0.06 && ade < 0.88) return V;
    if (w > 0.06 && w < 0.44 && z > za + (zb - za) * 0.75 && z < zd - (zd - zc) * 0.72) return Math.abs(z - (zb + zc) / 2 - 0.05) < 0.03 ? P : V;
    if (w > 0.06 && w < 0.4 && ade > 0.2 && ade <= 0.72 && z > zc) return V;
    if (fr && w > 1 - fr * 0.9 && w < 0.96) return FR; return w > 0.5 ? pinta(2, z, (1 - w) * 2 * t * s) : P;
  }, [za, zd, 0, 1], s > 0);
  // llantas, escapes, alerón, espejos
  // ruedas (y los ejes de la monster): se quedan parejas en el piso aunque la carrocería se ladee. pisa: dónde toca cada una, para su sombra
  const fijo = M.m.length, anR = d.monster ? 0.5 : 0.3, xR = (e) => c.aM(e) + (d.monster ? 0.2 : 0.035); M.pisa = []; M.eje = ejes[0];
  for (const e of ejes) for (const s of [-1, 1]) { const x = xR(e); llanta(M, s, x, yl, e, rl, anR, d.monster ? 0.115 : 0.04, d.monster ? 18 : 15, d.monster ? 20 : 16); M.pisa.push([s * (x - anR / 2), e, anR / 2, rl]); }
  if (d.monster) for (const e of ejes) M.caja(-0.75, 0.75, yl - 0.07, yl + 0.07, e - 0.08, e + 0.08, N);
  M.firme = [fijo * 3, M.m.length * 3];
  for (const [x, y, r] of d.escapes) { const z = zr(y) - 0.05; M.superficie((a, k) => [x + Math.cos(a) * r, y + Math.sin(a) * r, z + k * 0.16], 12, 1, MT, [0, Math.PI * 2, 0, 1]); M.superficie((k, a) => [x + Math.cos(a) * r * k, y + Math.sin(a) * r * k, z], 1, 12, (k) => (k > 0.7 ? MT : ES), [0, 1, 0, Math.PI * 2]); }
  const serie = ale === 0; if (d.aleron && serie) { const q = d.aleron; M.caja(-q.a, q.a, q.y - q.e, q.y + q.e, q.z - q.c / 2, q.z + q.c / 2, P, { atras: P, abajo: N }); for (const s of [-1, 1]) { M.caja(s * q.a - 0.02, s * q.a + 0.02, q.y - q.e * 3.2, q.y + q.e * 2, q.z - q.c * 0.6, q.z + q.c * 0.6, P); if (q.aletas) { for (const l of [-1, 1]) M.tri([s * (q.x + l * 0.02), c.yC(q.z) - 0.1, q.z - 0.16], [s * (q.x + l * 0.02), q.y, q.z - 0.12], [s * (q.x + l * 0.02), c.yC(q.z) - 0.06, q.z + 0.95], P, [s * l, 0, 0], [s * l, 0, 0], [s * l, 0, 0]); } else M.caja(s * q.x - 0.025, s * q.x + 0.025, c.yC(q.z) - 0.05, q.y, q.z - 0.05, q.z + 0.07, N); } }
  if (d.cola && serie) M.superficie((u, w) => [u * 0.7 * (1 - 0.1 * w), 0.9 + w * 0.09, -1.93 + (1 - w) * 0.2 + 0.1 * Math.abs(u) ** 3], 12, 2, P, [-1, 1, 0, 1], true);
  if (d.cofre) M.caja(-0.24, 0.24, 0.9, 1.02, 0.95, 1.65, P, { atras: P, frente: N });
  if (d.barra) for (const s of [-1, 1]) { M.caja(s * 0.62 - 0.03, s * 0.62 + 0.03, 1.1, 1.62, -0.95, -0.88, MT); } if (d.barra) M.caja(-0.65, 0.65, 1.56, 1.63, -0.95, -0.88, MT);
  for (const s of [-1, 1]) { const y = c.yH(0.72) + (d.espejo === undefined ? 0.12 : d.espejo), x = c.aH(0.72); M.caja(Math.min(s * x, s * (x + 0.17)), Math.max(s * x, s * (x + 0.17)), y, y + 0.115, 0.66, 0.78, P, { atras: V }); }
  if (d.monster) { // ejes, amortiguadores, jaula con faros y colmillos
    for (const e of ejes) { for (const s of [-1, 1]) for (const k of [-0.16, 0.16]) M.caja(s * 0.52 - 0.05, s * 0.52 + 0.05, yl, 0.62, e + k - 0.045, e + k + 0.045, k > 0 ? MT : FR); }
    M.caja(-0.42, 0.42, 0.24, 0.42, -1.5, 1.5, N); for (const s of [-1, 1]) { M.caja(s * 0.6 - 0.035, s * 0.6 + 0.035, 1.02, 1.74, -0.98, -0.9, MT); M.caja(s * 0.6 - 0.03, s * 0.6 + 0.03, 0.98, 1.06, -1.9, -0.9, MT); } M.caja(-0.64, 0.64, 1.7, 1.78, -0.98, -0.9, MT);
    for (const x of [-0.42, -0.14, 0.14, 0.42]) M.caja(x - 0.1, x + 0.1, 1.79, 1.93, -0.98, -0.86, MT, { frente: FN, atras: N });
    for (const s of [-1, 1]) M.superficie((q, a) => { const r = 0.1 * (1 - q * 0.86), z = 2.02 + Math.sin(q * 1.9) * 0.58, y = 0.5 - 0.14 * Math.sin(q * 3) + q * q * 0.66, x = s * (0.47 + 0.13 * Math.sin(q * 3)); return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; }, 8, 6, BL, [0, 1, 0, Math.PI * 2]);
  }
  // adornos: el alerón y lo que va en el techo se apoyan en la carrocería que toque
  const tr = zA + (d.monster || id === 'picop' ? 0.14 : 0.3), sitio = { z: tr, y: c.yT(tr), a: c.aT(tr), za, zb, zc, techo: yt, ancho: t, zT: (zb + zc) / 2, P, N, MT, FR, RJ, NU, FN };
  if (ale > 1) ponerAleron(M, ale, sitio); if (tec) ponerTecho(M, tec, sitio);
  if (sube) for (let i = 1; i < M.v.length; i += 3) M.v[i] += sube;
  if (MALLAS.size > 16) for (const k of MALLAS.keys()) if (k.includes('~')) { MALLAS.delete(k); break; } MALLAS.set(modelo, M); return M;
}

// Resplandor: la pintura que rodea a las luces traseras se tiñe de rojo anaranjado (tramado)
function resplandor(s, r) {
  if (r < 1.2) return; const { w, h, d } = s, luz = new Float32Array(w * h), a = 1 / r, b = 1.41 / r; let hay = false;
  for (let p = 0; p < w * h; p += 1) if (d[p] === 30 || d[p] === 31) { luz[p] = 1; hay = true; } if (!hay) return;
  // la luz se corre a los vecinos perdiendo fuerza: una pasada de ida y otra de vuelta
  for (let y = 0, p = 0; y < h; y += 1) for (let x = 0; x < w; x += 1, p += 1) { let v = luz[p]; if (x > 0) v = Math.max(v, luz[p - 1] - a); if (y > 0) { v = Math.max(v, luz[p - w] - a); if (x > 0) v = Math.max(v, luz[p - w - 1] - b); if (x < w - 1) v = Math.max(v, luz[p - w + 1] - b); } luz[p] = v; }
  for (let y = h - 1, p = w * h - 1; y >= 0; y -= 1) for (let x = w - 1; x >= 0; x -= 1, p -= 1) {
    let v = luz[p]; if (x < w - 1) v = Math.max(v, luz[p + 1] - a); if (y < h - 1) { v = Math.max(v, luz[p + w] - a); if (x < w - 1) v = Math.max(v, luz[p + w + 1] - b); if (x > 0) v = Math.max(v, luz[p + w - 1] - b); } luz[p] = v;
    const c = d[p]; if (v > 0 && c >= 1 && c <= 8 && v * 1.15 > (TRAMA[((y & 3) << 2) | (x & 3)] + 0.5) / 16) d[p] = 50 + Math.min(3, (c - 1) >> 1);
  }
}

const CACHE = new Map();
// Sprite de un auto: giro en grados (+ = trompa a la derecha), ancho en px. Redondea el giro y el tamaño para reusar.
export const TAMANOS = []; for (let t = 5; t < 330; t = Math.max(t + 1, t * 1.13)) TAMANOS.push(Math.round(t));
export function tamanoCerca(a) { let i = 0; while (i < TAMANOS.length - 1 && TAMANOS[i] < a * 0.97) i += 1; return TAMANOS[i]; }
export function spriteAuto(id, giro, ancho, { cabeceo = 13, alabeo = 0, exacto = false } = {}) {
  const t = exacto ? Math.round(ancho) : tamanoCerca(ancho), paso = t < 14 ? 15 : t < 40 ? 7.5 : t < 90 ? 5 : 3.75, g = Math.round(giro / paso) * paso, al = t < 60 ? 0 : Math.round(alabeo), k = `${id}|${g}|${t}|${cabeceo}|${al}`;
  let s = CACHE.get(k); if (s) return s;
  const M = mallaAuto(id); s = forjar(M, { giro: (g * Math.PI) / 180, cabeceo: (cabeceo * Math.PI) / 180, alabeo: (al * Math.PI) / 180, ancho: t, ref: 1.96, dist: 8.5, yc: 0.55, materiales: MATS, contorno: t > 26 ? 1 : 0, tinta: 45, zApoyo: M.eje });
  resplandor(s, t * 0.055); s.ref = t; CACHE.set(k, s); return s;
}
export const vaciarAutos = () => CACHE.clear();

// ---------- pinturas
// Rampa de 8 tonos con cambio de matiz: sombra hacia el violeta, luz hacia el amarillo claro
export function rampa(base, n = 8, frio = [38, 10, 58], calido = [255, 246, 214]) {
  const r = []; for (let i = 0; i < n; i += 1) { const t = i / (n - 1); let c; if (t < 0.56) { const k = t / 0.56; c = base.map((v, q) => frio[q] * 0.75 + (v - frio[q] * 0.75) * (0.12 + 0.88 * k ** 1.15)); } else { const k = (t - 0.56) / 0.44; c = base.map((v, q) => v + (calido[q] - v) * k * 0.86); } r.push(c); } return r;
}
// Las 24 pinturas, en el orden de garaje.js: 6 de todos, 8 que también usan los rivales y 10 especiales con su propia rampa. vivo(t): cambia mientras corres.
const con = (c, r8) => { c.r8 = r8; return c; }, vivo = (c, f) => { c.vivo = f; return c; };
export const PINTURAS = [[24, 196, 214], [255, 186, 20], [236, 32, 110], [226, 34, 34], [120, 72, 232], [226, 230, 244], [255, 122, 26], [46, 190, 96], [52, 104, 236], [255, 132, 190], [132, 138, 166], [66, 224, 190], [250, 224, 96], [150, 30, 70],
  con([214, 118, 64], [[40, 14, 20], [84, 34, 28], [140, 64, 38], [196, 104, 56], [232, 146, 88], [250, 190, 130], [255, 226, 180], [255, 248, 226]]),
  con([240, 84, 96], [[44, 14, 84], [96, 24, 128], [168, 36, 136], [228, 60, 110], [255, 110, 72], [255, 164, 60], [255, 216, 96], [255, 246, 190]]),
  con([40, 180, 150], [[12, 16, 60], [16, 44, 104], [18, 92, 132], [24, 150, 140], [60, 204, 140], [140, 236, 150], [214, 250, 190], [255, 214, 250]]),
  con([44, 150, 108], [[6, 34, 40], [10, 66, 60], [18, 104, 80], [40, 146, 104], [90, 188, 136], [150, 220, 174], [206, 244, 214], [244, 255, 248]]),
  con([44, 42, 92], [[8, 6, 18], [16, 12, 32], [24, 20, 50], [36, 32, 76], [54, 54, 116], [84, 96, 170], [140, 170, 230], [220, 240, 255]]),
  con([190, 204, 232], [[22, 20, 44], [58, 60, 100], [120, 130, 176], [62, 68, 114], [168, 182, 216], [226, 236, 250], [255, 255, 255], [255, 255, 255]]),
  con([150, 120, 200], [[16, 54, 60], [18, 104, 92], [38, 160, 112], [104, 184, 110], [184, 112, 206], [214, 92, 222], [240, 156, 242], [255, 230, 255]]),
  con([250, 200, 70], [[64, 28, 20], [120, 62, 22], [176, 108, 28], [220, 156, 40], [248, 200, 70], [255, 228, 120], [255, 246, 186], [255, 255, 236]]),
  vivo([92, 60, 190], (t) => Array.from({ length: 8 }, (_, i) => { const u = i / 7, q = 0.5 + 0.5 * Math.sin(t * 0.045 + i * 1.1), a = [10 + 40 * u, 6 + 14 * u, 40 + 90 * u], b = [60 + 190 * u * u, 20 + 150 * u * u, 120 + 130 * u], f = i > 5 && Math.sin(t * 0.21 + i * 2) > 0.6 ? 60 : 0; return a.map((v, k) => Math.min(255, v + (b[k] - v) * q + f)); })),
  vivo([255, 90, 160], (t) => Array.from({ length: 8 }, (_, i) => { const u = i / 7, m = matiz((((t * 0.006 + i * 0.07) % 1) + 1) % 1, 0.86 - 0.5 * Math.max(0, u - 0.6), 1), l = 0.26 + 0.74 * Math.min(1, u * 1.5); return m.map((v) => v * l); }))];
export const PINTURAS2 = [[250, 250, 255], [30, 24, 52], [250, 250, 255], [255, 220, 90], [60, 240, 230], [230, 40, 60], [30, 24, 52], [250, 250, 255], [255, 255, 255], [90, 30, 110], [255, 90, 60], [30, 40, 90], [220, 40, 60], [255, 210, 120],
  [36, 22, 40], [40, 18, 84], [250, 250, 255], [255, 220, 110], [255, 60, 190], [226, 34, 60], [30, 240, 200], [40, 20, 30], [120, 250, 255], [255, 255, 255]];
// Paleta de un auto. amb: luz del ambiente [r, g, b] (1 = día), noche 0 a 1, freno: luces encendidas, niebla: color y cantidad (0 a 32)
export function paletaAuto(color, color2, { amb = [1, 1, 1], freno = false, luces = 0.6, niebla = 0, tinte = 0, giroLlanta = 0, rin = 0, t = 0, cal = 0 } = {}, sal = new Uint32Array(192)) {
  const pon = (i, c, em = false) => { const v = em ? rgb(c[0], c[1], c[2]) : rgb(c[0] * amb[0], c[1] * amb[1], c[2] * amb[2]); sal[i] = tinte ? mez32(v, niebla, em ? tinte >> 1 : tinte) : v; };
  const r = color.vivo ? color.vivo(t) : color.r8 || (color.r8 = rampa(color)), r2 = color2.r4 || (color2.r4 = rampa(color2, 4));
  for (let i = 0; i < 8; i += 1) pon(1 + i, r[i]); for (let i = 0; i < 4; i += 1) pon(9 + i, r2[i]);
  [[14, 12, 34], [26, 26, 62], [44, 52, 104], [74, 96, 158], [128, 162, 214], [220, 238, 255]].forEach((c, i) => pon(13 + i, c));
  [[14, 10, 24], [26, 20, 40], [42, 34, 60], [66, 56, 88], [98, 88, 124]].forEach((c, i) => pon(19 + i, c)); [[52, 48, 76], [112, 108, 142], [178, 178, 206], [246, 246, 255]].forEach((c, i) => pon(24 + i, c));
  const f = freno ? 1 : luces; pon(29, [110 + 60 * f, 14, 30], true); pon(30, freno ? [255, 54, 62] : [170 + 70 * f, 18 + 18 * f, 40 + 10 * f], true); pon(31, freno ? [255, 236, 214] : [255, 96 + 70 * f, 96 + 50 * f], true);
  pon(32, [255, 150, 40], true); pon(34, freno ? [255, 255, 250] : [214, 214, 230], true); pon(35, [214, 214, 226]); pon(36, [52, 48, 96]);
  pon(38, [20, 17, 28]); pon(39, [34, 30, 44]); pon(40, [52, 47, 64]); coloresAdorno(pon, rin, t, cal, r); // labrado: tacos claros y surcos; entre los rayos, el fondo del rin
  [[46, 42, 58], [74, 68, 90], [108, 100, 128], [14, 11, 22], [22, 18, 32], [36, 31, 48], [16, 12, 26], [40, 35, 54]].forEach((c, i) => pon(160 + i, c));
  pon(43, [10, 8, 16]); pon(45, [16, 8, 30]); pon(46, [12, 8, 22]); pon(47, [120, 120, 140]); pon(48, [190, 200, 226], true); pon(49, [255, 252, 224], true);
  const k = 0.35 + 0.65 * f; for (let i = 0; i < 4; i += 1) { const b = r[1 + i * 2]; pon(50 + i, [Math.min(255, b[0] * 0.55 + (120 + i * 40) * k), Math.min(255, b[1] * 0.5 + (18 + i * 26) * k), Math.min(255, b[2] * 0.42 + (16 + i * 8) * k)], true); }
  return rodar(sal, giroLlanta);
}
