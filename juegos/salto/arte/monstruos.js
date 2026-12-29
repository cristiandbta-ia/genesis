// Salto · habitantes y obstáculos de cada mundo. Miran a la izquierda (vienen hacia ti). Cada uno: { q: cuadros, ax, ay } con ay en los pies.
import { Lamina, rampa, tinte, azarFijo, limite } from './pincel.js';
const T = tinte, N = T('#120a26'), TAU = Math.PI * 2, B = { borde: N };
const forma = (w, h, n, f, linea = N) => { const q = []; for (let k = 0; k < n; k += 1) { const L = new Lamina(w, h); f(L, k / n, k); L.contorno(linea); q.push(L); } return { q, ax: w / 2, ay: h - 1 }; };
const ojo = (L, x, y, r, c = '#ffffff', p = '#1a0c30', dx = -0.8, dy = 0) => { L.bola(x, y, r, r, [T(c)], B); L.r(x - 1 + dx, y - 1 + dy, 2, 2, T(p)); };
const ceja = (L, x, y, a, b, c = N) => L.l(x, y, x + a, y + b, c, 2);
const cristal = (L, x, y, w, h, R, inc = 0) => { L.poli([[x - w / 2, y], [x - w / 2 + inc * 0.6, y - h * 0.72], [x + inc, y - h], [x + w * 0.1 + inc * 0.6, y - h * 0.68], [x + w * 0.05, y]], R, 0.86, B); L.poli([[x + w * 0.05, y], [x + w * 0.1 + inc * 0.6, y - h * 0.68], [x + inc, y - h], [x + w / 2 + inc * 0.6, y - h * 0.62], [x + w / 2, y]], R, 0.38, B); L.l(x - w / 2 + 2 + inc * 0.4, y - h * 0.55, x - w / 2 + 2 + inc * 0.2, y - h * 0.2, R[R.length - 1]); };
const patas = (L, xs, y, f, R, a = 3, g = 1.7) => xs.forEach((x, i) => { const s = Math.sin(f * TAU + i * 2.4), u = Math.max(0, Math.cos(f * TAU + i * 2.4)); L.hueso(x, y - 5, x + s * a, y - 1.5 - u * 2, g, g + 0.4, R, B); });

const R = {
  metal: rampa('2c2450 4c4280 7a72b4 b4b0e0 eeecff'), negro: rampa('150e2c 261c48 3c306a'), mag: rampa('6a0f5c b01c8e ff3dcb ff9be4'), cian: rampa('0c4a68 1690a8 2ee6e6 b4fbfb'), oro: rampa('8a4a0a d0860e ffc93a fff0a0'), nar: rampa('8a2c12 d2561a ff8f2a ffd07a'),
  hoja: rampa('0c3a34 156a48 2fa858 7ade5c d2ff8a'), baya: rampa('6a0f3a b81e4e f24a6a ff9a9a'), piedra: rampa('24423e 3e6a5e 66988a a4cbb4 dcf0d2'), madera: rampa('3a1c1c 6a3626 a05c34 d09050'), azul: rampa('142a7a 1f55b8 3a94ea 8ad4ff'),
  cri: rampa('2a1a7a 5a3ad0 9a78ff d8c8ff ffffff'), cri2: rampa('0a4a7a 1290b8 3ce0e8 b8fff4 ffffff'), noche: rampa('1c1440 32246a 52409a 8470c8'), seta: rampa('6a1470 b02aa0 f05cc8 ffb0e6'), crema: rampa('8a6a8a c8a8b8 f4e0dc ffffff'),
  arena: rampa('6a3426 a85c34 dc9048 f8c878 fff0b8'), cactus: rampa('0e4038 1a6c48 3aa052 8ad06a d8f49a'), hueso: rampa('8a6a5a c8a888 f0dcb8 fffbe8'), pluma: rampa('1c1430 34264e 54406e 8a7094'),
  tinaco: rampa('4a1a5c 8a2c9c d04ad8 ffa8f4 ffe8ff'), barro: rampa('6a2420 a8452c dc7844 f8b070 ffe4b8'), rocaV: rampa('4a2c44 7a4a60 ac7684 dcaaa4 ffe0cc'),
  roca: rampa('120c1c 241a30 3e2e46 64485a 8e6a72'), lava: rampa('8a1410 e03a10 ff8a1a ffd84a fffbc0'), humo: rampa('2c2438 4a3c54 74627a'),
  rosa: rampa('8a1e6a d83a94 ff7ac0 ffc8e4'), turq: rampa('0c5a70 12a0a8 3ce0cc b8ffe8'), viol: rampa('3a1c8a 6a3cd0 a074ff dcc8ff'), lima: rampa('1c6a2a 46b03a 9aec4a ecffa0'), nube: rampa('9a8ad0 c8bcf0 eee6ff ffffff'),
};

export const MONSTRUOS = {
  barrio: {
    // Bocina que camina: el altavoz late con la música.
    andante: () => forma(44, 42, 6, (L, f) => {
      const b = Math.abs(Math.sin(f * TAU)) * 1.6, y = 7 - b; patas(L, [15, 28], 41, f, R.nar, 5, 2.4);
      L.poli([[7, y + 3], [36, y], [38, y + 27], [8, y + 28]], R.negro, (x, v) => 0.75 - (v - y) / 60, B); L.poli([[9, y + 5], [34, y + 2.4], [35.6, y + 25], [10, y + 26]], R.mag, (x, v) => 0.62 - (v - y) / 70);
      const p = 1 + Math.sin(f * TAU * 2) * 0.09; L.bola(22, y + 17, 9 * p, 8.6 * p, R.negro, B); L.bola(22, y + 17, 6.4 * p, 6 * p, R.metal); L.bola(22, y + 17, 2.8, 2.6, R.negro);
      ojo(L, 15, y + 7, 3); ojo(L, 26, y + 6, 3); ceja(L, 11, y + 3, 6, 2); ceja(L, 30, y + 2, -6, 2.6); L.l(30, y, 34, y - 6, R.metal[2]); L.bola(34, y - 5, 1.6, 1.6, R.cian);
    }),
    // Paloma dron.
    volador: () => forma(48, 38, 6, (L, f) => {
      const a = Math.sin(f * TAU); L.hueso(26, 20, 36, 20 - a * 11, 3.4, 1.4, R.metal.slice(0, 3), B); L.poli([[33, 18], [45, 14], [44, 21], [34, 24]], R.metal, 0.35, B);
      L.bola(24, 22, 11, 8, R.metal, B); L.bola(14, 16, 6.6, 6.2, R.metal, B); L.poli([[9, 16], [2, 18.5], [9, 20]], R.oro, 0.7, B); L.r(9, 13, 6, 3, T('#ff3d6a')); L.r(9, 13, 2, 1, T('#ffd0dc')); L.l(16, 10, 18, 5, R.metal[1]); L.bola(18, 5, 1.6, 1.6, R.baya);
      L.hueso(23, 19, 33, 19 + a * 12, 4.4, 1.6, R.metal, B); L.r(20, 27, 6, 2, R.cian[2]); L.l(22, 30, 21, 34, R.nar[1]); L.l(27, 30, 26, 34, R.nar[1]);
    }),
    rasante: () => forma(46, 34, 6, (L, f) => { // foco con hélice que ronda las azoteas
      const s = Math.sin(f * TAU) * 1.4, a = Math.abs(Math.cos(f * TAU)) * 13 + 3; L.r(22, 5 + s, 2, 6, R.metal[1]); L.poli([[23 - a, 4 + s], [23, 3 + s], [23 + a, 4 + s], [23, 6 + s]], R.metal, 0.85, B); L.poli([[34, 17 + s], [43, 12 + s], [43, 24 + s], [34, 21 + s]], R.mag, 0.4, B);
      L.bola(23, 19 + s, 13.4, 9.6, R.negro, B); L.bola(23, 16.6 + s, 11, 5.4, R.metal); L.bola(14, 20 + s, 7, 6.6, R.cian, B); L.bola(13, 19.4 + s, 4, 3.8, [R.cian[3], T('#ffffff')]); L.r(11, 18 + s, 3, 4, N); ceja(L, 9, 12 + s, 8, 2); L.r(26, 23 + s, 7, 2, R.mag[2]);
    }),
    bajo: () => forma(38, 40, 1, (L) => { // cono de obra
      L.poli([[3, 39], [6, 33], [32, 33], [35, 39]], R.nar, 0.5, B); L.poli([[8, 34], [16, 6], [22, 6], [30, 34]], R.nar, (x) => 0.86 - (x - 8) / 34, B); L.poli([[11.2, 26], [13.6, 18], [24.6, 18], [26.8, 26]], R.crema, (x) => 1 - (x - 10) / 34); L.poli([[15, 12], [16, 8], [22, 8], [23.2, 12]], R.crema, 0.7); L.bola(19, 6, 3, 2.6, R.baya, B); L.r(18, 5, 1, 1, T('#ffffff'));
    }),
    alto: () => forma(38, 66, 1, (L) => { // tinaco de azotea
      for (const x of [8, 29]) L.hueso(x, 64, x + (x < 19 ? 2 : -2), 40, 1.6, 1.6, R.metal, B); L.l(8, 58, 29, 46, R.metal[1], 1); L.l(29, 58, 8, 46, R.metal[1], 1); L.poli([[4, 42], [34, 42], [34, 45], [4, 45]], R.metal, 0.4, B);
      L.poli([[6, 42], [6, 16], [11, 11], [27, 11], [32, 16], [32, 42]], R.tinaco, (x, y) => 0.95 - Math.abs(x - 13) / 22, B); for (const y of [20, 28, 36]) { L.r(6, y, 26, 1, N); L.r(7, y + 1, 11, 1, R.metal[1]); } L.poli([[13, 11], [14, 7], [24, 7], [25, 11]], R.tinaco, 0.7, B); L.r(11, 23, 14, 4, R.cian[1]); L.r(11, 23, 14, 1, R.cian[2]);
    }),
    colgante: (h) => forma(34, h + 2, 1, (L) => { L.r(16, 0, 2, h - 26, R.metal[1]); L.r(15, 0, 1, h - 26, R.metal[2]); L.poli([[3, h - 26], [31, h - 26], [31, h - 3], [3, h - 3]], R.negro, 0.6, B); L.poli([[6, h - 23], [28, h - 23], [28, h - 6], [6, h - 6]], R.oro, (x, y) => ((x + y) % 10 < 5 ? 0.75 : -1) < 0 ? 0 : 0.75); L.r(10, h - 17, 14, 5, R.negro[0]); L.r(12, h - 16, 3, 3, R.baya[2]); L.r(19, h - 16, 3, 3, R.baya[2]); }),
  },
  selva: {
    andante: () => forma(46, 46, 6, (L, f) => { // Cabezón: cabeza de piedra que camina
      const b = Math.abs(Math.sin(f * TAU)) * 1.6, y = 4 - b; patas(L, [16, 30], 45, f, R.barro.slice(0, 4), 5, 3);
      L.poli([[7, y + 34], [5, y + 14], [10, y + 4], [34, y + 2], [40, y + 12], [40, y + 34]], R.barro, (x, v) => 0.94 - (x - 5) / 62 - (v - y) / 130, B);
      L.poli([[6, y + 11], [9, y + 2], [35, y], [41, y + 9], [39, y + 13], [7, y + 14]], R.turq, (x) => 0.86 - (x - 6) / 60, B); for (let k = 0; k < 4; k += 1) L.r(12 + k * 7, y + 5, 3, 4, R.oro[2]);
      L.poli([[9, y + 18], [18, y + 19], [17, y + 23], [9, y + 22]], [N], 0); L.poli([[23, y + 19], [32, y + 17], [32, y + 22], [24, y + 23]], [N], 0); L.r(11, y + 19, 3, 3, R.lima[3]); L.r(25, y + 19, 3, 3, R.lima[3]);
      L.poli([[17, y + 20], [22, y + 20], [24, y + 28], [15, y + 28]], R.barro, 0.78, B); L.poli([[10, y + 30], [31, y + 30], [29, y + 34], [12, y + 34]], [N], 0); for (let k = 0; k < 5; k += 1) L.r(12 + k * 4, y + 30, 3, 2, R.hueso[3]); L.bola(38, y + 26, 4, 5, R.hoja, B); L.l(36, y + 3, 40, y - 1, R.hoja[3], 2);
    }),
    volador: () => forma(50, 42, 6, (L, f) => { // guacamaya
      const a = Math.sin(f * TAU); L.poli([[32, 22], [49, 30], [47, 33], [30, 27]], R.azul, 0.6, B); L.poli([[32, 20], [48, 24], [46, 28], [30, 25]], R.baya, 0.6, B); L.hueso(26, 20, 34, 18 - a * 12, 4, 1.6, R.azul.slice(0, 3), B);
      L.bola(25, 22, 10, 7.4, R.baya, B); L.bola(14, 16, 7, 6.8, R.baya, B); L.bola(12.4, 16.6, 3.8, 3.6, R.crema); L.poli([[9, 13], [2, 17], [4, 22], [9, 20]], R.negro, 0.9, B); L.r(12, 15, 2, 2, N);
      L.hueso(24, 19, 34, 19 + a * 13, 5, 2, R.azul, B); L.hueso(22, 19, 27, 19 + a * 7, 3.4, 2, R.oro);
    }),
    rasante: () => forma(48, 34, 4, (L, f, k) => { // libélula de jade
      const a = k % 2 ? 1 : -1; for (const [x, s] of [[20, 1], [27, -1]]) L.poli([[x, 14], [x + 4 + s * 3, 14 - a * 11 - 2], [x + 11 + s * 3, 14 - a * 10]], R.cri2.slice(2), 0.7, B); for (let q = 5; q >= 0; q -= 1) L.bola(24 + q * 4, 17 + Math.sin(f * TAU + q * 0.5), 3 - q * 0.2, 2.6 - q * 0.16, q % 2 ? R.hoja : R.turq, B); L.bola(17, 17, 5, 4.6, R.turq, B); L.bola(11, 16, 5, 4.6, R.hoja, B); ojo(L, 8.6, 14, 3, '#ff5a7a', '#5a0a2a');
    }),
    bajo: () => forma(40, 38, 1, (L) => { // zarza
      const r = azarFijo(4); for (let k = 0; k < 9; k += 1) { const a = Math.PI + (k / 8) * Math.PI, l = 13 + r() * 5; L.poli([[20 + Math.cos(a) * 8 - Math.sin(a) * 3, 30 + Math.sin(a) * 8 + Math.cos(a) * 3], [20 + Math.cos(a) * (l + 9), 31 + Math.sin(a) * (l + 12)], [20 + Math.cos(a) * 8 + Math.sin(a) * 3, 30 + Math.sin(a) * 8 - Math.cos(a) * 3]], R.crema, 0.4 + r() * 0.5, B); } L.bola(20, 28, 14, 12, R.baya, B); L.bola(12, 30, 7, 8, R.baya, B); L.bola(29, 30, 7, 8, R.baya, B); for (const [x, y] of [[14, 24], [24, 21], [28, 30], [18, 32]]) L.bola(x, y, 2.2, 2.2, R.oro, B);
    }),
    alto: () => forma(38, 66, 1, (L) => { // tótem
      for (let k = 0; k < 3; k += 1) { const y = 64 - k * 20, w = 15 - k; L.poli([[19 - w, y], [19 - w + 1, y - 19], [19 + w - 1, y - 19], [19 + w, y]], R.barro, (x) => 0.85 - (x - 19 + w) / (w * 3.4), B); L.r(12, y - 14, 5, 4, N); L.r(21, y - 14, 5, 4, N); L.r(13, y - 13, 2, 2, k === 1 ? R.lima[2] : R.turq[2]); L.r(22, y - 13, 2, 2, k === 1 ? R.lima[2] : R.turq[2]); L.r(13, y - 6, 12, 3, N); for (let q = 14; q < 25; q += 3) L.r(q, y - 6, 1, 2, R.barro[4]); } L.bola(9, 6, 4, 3, R.hoja, B); L.bola(28, 25, 4, 3, R.hoja, B); L.l(29, 27, 30, 38, R.hoja[2]);
    }),
    colgante: (h) => forma(34, h + 2, 1, (L) => { for (const [x, d] of [[11, 14], [23, 8]]) for (let y = 0; y < h - 18 - d + 14; y += 1) { const q = x + Math.round(Math.sin(y / 9) * 1.4); L.r(q, y, 2, 1, R.madera[1 + (y % 7 < 3)]); if (y % 13 === 4) L.bola(q + 3, y, 3, 1.8, R.hoja); } L.bola(17, h - 13, 11, 11, R.madera, B); for (let k = 0; k < 9; k += 1) { const a = k * 0.75 - 0.4; L.poli([[17 + Math.cos(a) * 9 - Math.sin(a) * 2.4, h - 13 + Math.sin(a) * 9 + Math.cos(a) * 2.4], [17 + Math.cos(a) * 15, h - 13 + Math.sin(a) * 12.6], [17 + Math.cos(a) * 9 + Math.sin(a) * 2.4, h - 13 + Math.sin(a) * 9 - Math.cos(a) * 2.4]], R.crema, 0.7, B); } }),
  },
  cueva: {
    andante: () => forma(48, 38, 6, (L, f) => { // babosa lucero
      const s = Math.sin(f * TAU) * 1.6; L.poli([[4, 37], [7, 30], [40, 29], [47, 37]], R.nar, 0.5, B); L.bola(27, 27 - s * 0.4, 14 + s * 0.5, 9.4, R.nar, B); L.bola(12, 25 + s * 0.4, 8, 8.6, R.nar, B);
      for (const [x, y, r] of [[22, 20, 3], [30, 19, 3.6], [37, 23, 2.8]]) { L.bola(x, y - s * 0.4, r, r, R.cri2, B); }
      for (const [x, a] of [[9, -3], [15, 1]]) { L.l(x, 18 + s * 0.4, x + a, 8 + s, R.nar[2], 2); L.bola(x + a, 7 + s, 3, 3, R.oro, B); } L.r(7, 24, 3, 3, N); L.r(13, 24, 3, 3, N); L.p(7, 24, T('#ffffff')); L.p(13, 24, T('#ffffff')); L.l(8, 30, 14, 30, N);
    }),
    volador: () => forma(52, 40, 6, (L, f) => { // murciélago
      const a = Math.sin(f * TAU) * 11, ala = (s) => { const c = 26 + s * 7; L.poli([[c, 16], [26 + s * 17, 13 - a], [26 + s * 25, 20 - a * 0.7], [26 + s * 20, 24 - a * 0.4], [26 + s * 14, 23 - a * 0.2], [c, 25]], R.baya, 0.36 + (s < 0 ? 0.25 : 0), B); L.l(c, 16, 26 + s * 17, 13 - a, R.baya[3]); }; ala(1); ala(-1);
      L.bola(26, 21, 8.6, 9, R.baya, B); L.poli([[19, 15], [18, 6], [24, 12]], R.baya, 0.7, B); L.poli([[28, 12], [34, 6], [33, 15]], R.baya, 0.5, B); ojo(L, 21.6, 19, 2.8, '#ffe06a'); ojo(L, 29, 19, 2.8, '#ffe06a'); L.r(22, 25, 7, 2, N); L.r(23, 26, 1, 2, T('#ffffff')); L.r(27, 26, 1, 2, T('#ffffff'));
    }),
    rasante: () => forma(42, 36, 6, (L, f) => { // farolillo flotante (medusa)
      const s = Math.sin(f * TAU); for (let k = 0; k < 4; k += 1) { let x = 12 + k * 5.4, y = 20; for (let q = 0; q < 6; q += 1) { const nx = x + Math.sin(f * TAU + q + k) * 1.2 + 0.6; L.l(x, y, nx, y + 2.2, R.seta[q > 3 ? 1 : 2], q < 3 ? 2 : 1); x = nx; y += 2.2; } } L.bola(20, 14 + s, 13 + s * 0.7, 9.6 - s * 0.6, R.seta, B); L.r(8, 19 + s, 24, 2, R.seta[3]); L.bola(16, 10 + s, 3, 2, [T('#ffffff')]); L.r(13, 15 + s, 2, 3, N); L.r(20, 15 + s, 2, 3, N);
    }),
    bajo: () => forma(42, 40, 1, (L) => { cristal(L, 9, 39, 9, 20, R.cri2, -3); cristal(L, 32, 39, 10, 23, R.cri, 5); cristal(L, 20, 39, 13, 36, R.cri2, 0); cristal(L, 27, 39, 8, 15, R.cri2, 2); cristal(L, 14, 39, 7, 13, R.cri, -2); }),
    alto: () => forma(40, 66, 1, (L) => { cristal(L, 11, 65, 11, 34, R.cri, -4); cristal(L, 29, 65, 11, 40, R.cri, 4); cristal(L, 20, 65, 15, 62, R.cri, 0); cristal(L, 25, 65, 8, 18, R.cri2, 2); cristal(L, 13, 65, 7, 15, R.cri2, -1); }),
    resorte: () => forma(46, 34, 3, (L, f, k) => { const a = [0, 6, -3][k]; L.hueso(23, 32, 23, 18 + a, 6, 5, R.crema, B); L.bola(23, 16 + a, 20 + a * 0.4, 11 - a * 0.7, R.seta, B); L.poli([[3, 17 + a], [43, 17 + a], [36, 22 + a * 0.8], [10, 22 + a * 0.8]], R.crema, 0.4, B); for (let k2 = 0; k2 < 5; k2 += 1) L.l(8 + k2 * 7.4, 15 + a - Math.sin((k2 + 0.6) / 5 * Math.PI) * 5, 13 + k2 * 5, 7 + a + Math.abs(k2 - 2) * 1.6, R.cri2[2], 1); L.bola(23, 7 + a, 5, 2.2, R.cri2); }),
    colgante: (h) => forma(34, h + 2, 1, (L) => { cristal2(L, 9, 12, h * 0.55); cristal2(L, 25, 12, h * 0.7); cristal2(L, 17, 17, h); }),
  },
  dunas: {
    andante: () => forma(48, 42, 6, (L, f) => { // escarabajo de turquesa y oro
      const b = Math.abs(Math.sin(f * TAU)) * 1.4; patas(L, [14, 23, 33], 41, f, R.madera, 5, 2); L.bola(28, 24 - b, 15.4, 12.6, R.turq, B); L.poli([[13, 28 - b], [43, 28 - b], [40, 34 - b], [16, 34 - b]], R.madera, 0.5, B); L.l(21, 13 - b, 24, 27 - b, R.turq[0]); L.l(34, 13 - b, 34, 27 - b, R.turq[0]);
      for (const [x, y, r] of [[28, 17, 2.6], [39, 21, 2.2], [28, 24, 2]]) L.bola(x, y - b, r, r, R.oro, B); L.bola(12, 25 - b, 7.4, 7, R.oro, B); L.hueso(9, 19 - b, 3, 11 - b, 2.4, 1.6, R.oro, B); L.hueso(3, 11 - b, 7, 7 - b, 1.6, 1.2, R.oro, B); ojo(L, 9.6, 23 - b, 2.8); ojo(L, 15.6, 23 - b, 2.8); ceja(L, 7, 19 - b, 4, 1.6); ceja(L, 18, 19 - b, -4, 1.6); L.r(9, 29 - b, 6, 2, N);
    }),
    rasante: () => forma(50, 36, 6, (L, f, k) => { // chapulín planeador
      const a = k % 2 ? 1 : -1; for (const [x, v] of [[27, 0.45], [23, 0.75]]) L.poli([[x, 15], [x + 8, 12 - a * 9], [x + 20, 9 - a * 7], [x + 17, 15 - a * 2]], R.rosa, v, B); L.hueso(20, 19, 42, 22, 5, 2, R.cactus, B); for (let q = 0; q < 4; q += 1) L.l(24 + q * 4, 16 + q * 0.6, 23 + q * 4, 23, R.cactus[1]); L.hueso(26, 22, 33, 30, 2.2, 1.6, R.cactus, B); L.hueso(33, 30, 43, 27, 1.6, 1.2, R.cactus, B);
      L.bola(14, 17, 7, 6.6, R.cactus, B); ojo(L, 11, 14.6, 3.4, '#fff0a0'); L.l(16, 11, 21, 4, R.cactus[3]); L.l(13, 11, 14, 3, R.cactus[3]); L.l(9, 21, 14, 21, N);
    }),
    rodante: () => forma(38, 38, 8, (L, f) => { // armadillo hecho bola
      const g = -f * TAU; L.bola(19, 20, 16.6, 16.4, R.metal, B); for (let k = 0; k < 7; k += 1) { const a = g + (k / 7) * TAU; L.l(19 + Math.cos(a) * 6, 20 + Math.sin(a) * 6, 19 + Math.cos(a + 0.35) * 15.6, 20 + Math.sin(a + 0.35) * 15.6, R.metal[0]); L.p(19 + Math.cos(a + 0.6) * 12, 20 + Math.sin(a + 0.6) * 12, R.metal[4]); L.p(20 + Math.cos(a + 0.6) * 12, 20 + Math.sin(a + 0.6) * 12, R.metal[4]); } L.bola(19 + Math.cos(g) * 5, 20 + Math.sin(g) * 5, 6, 6, R.crema, B); L.r(18 + Math.cos(g - 0.5) * 6, 19 + Math.sin(g - 0.5) * 6, 2, 2, N); L.poli([[19 + Math.cos(g + 0.9) * 8, 20 + Math.sin(g + 0.9) * 8], [19 + Math.cos(g + 1.3) * 12, 20 + Math.sin(g + 1.3) * 12], [19 + Math.cos(g + 1.6) * 8, 20 + Math.sin(g + 1.6) * 8]], R.rosa, 0.7, B);
    }),
    volador: () => forma(56, 42, 6, (L, f) => { // zopilote
      const a = Math.sin(f * TAU); L.poli([[36, 22], [50, 20], [49, 27], [36, 27]], R.pluma, 0.4, B); L.poli([[27, 20], [38, 19 - a * 14], [46, 17 - a * 16], [44, 24 - a * 9], [34, 26]], R.pluma, 0.2, B); L.bola(28, 23, 11, 7.6, R.pluma, B); L.hueso(20, 20, 13, 14, 3, 2.6, R.rosa, B); L.bola(19, 20.5, 5, 3.6, R.crema, B); L.bola(11, 12, 5, 4.6, R.rosa, B); L.poli([[8, 12], [1, 14], [3, 18], [8, 15]], R.crema, 0.8, B); L.r(9, 10, 2, 2, N); ceja(L, 7, 8, 5, 1);
      L.poli([[23, 19], [32, 20 + a * 14], [41, 21 + a * 17], [38, 25 + a * 9], [31, 26]], R.pluma, 0.66, B);
    }),
    bajo: () => forma(44, 40, 1, (L) => { // nopal
      const o = (x, y, a, b, g) => { L.bola(x, y, a, b, R.cactus, { ...B, giro: g }); for (let k = 0; k < 7; k += 1) { const t = k * 0.9; L.p(x + Math.cos(t) * a * 0.55, y + Math.sin(t) * b * 0.6, R.hueso[3]); } }; o(21, 31, 9, 10, 0); o(11, 21, 6.4, 9.4, -0.5); o(31, 20, 6.6, 10, 0.5); o(20, 13, 6, 9, 0); for (const [x, y] of [[8, 11], [14, 12], [35, 10], [29, 11], [20, 3]]) L.bola(x, y, 2.6, 3, R.baya, B);
    }),
    alto: () => forma(42, 68, 1, (L) => { // saguaro
      const h = (...a) => L.hueso(...a, R.cactus, B); h(8, 34, 8, 24, 4, 4); h(8, 36, 19, 40, 4, 4); h(33, 28, 33, 17, 4, 4); h(33, 30, 22, 36, 4, 4); h(20, 66, 20, 12, 7.4, 7); for (const x of [15, 20, 24]) for (let y = 10; y < 64; y += 5) { L.p(x, y, R.hueso[3]); L.p(x, y + 1, R.cactus[0]); } for (const [x, y] of [[20, 5], [8, 20], [33, 12]]) L.bola(x, y, 3.4, 2.4, R.rosa, B);
    }),
    colgante: (h) => forma(34, h + 2, 1, (L) => { L.r(16, 0, 2, h - 20, R.madera[0]); for (let y = 0; y < h - 22; y += 4) L.r(15, y, 4, 2, R.madera[2]); L.poli([[4, h - 22], [30, h - 22], [26, h - 2], [8, h - 2]], R.metal, (x) => 0.8 - (x - 4) / 40, B); L.r(5, h - 19, 24, 2, R.metal[1]); for (const [x, r] of [[9, 4], [17, 5], [25, 4]]) L.bola(x, h - 23, r, r, R.arena, B); L.p(17, h - 26, T('#fff6b0')); }),
  },
  volcan: {
    andante: () => forma(46, 44, 6, (L, f) => { // Tizón
      const b = Math.abs(Math.sin(f * TAU)) * 2; patas(L, [16, 29], 43, f, R.rocaV, 5, 3); for (let k = 0; k < 5; k += 1) { const x = 12 + k * 5.4, h = 7 + Math.sin(f * TAU * 2 + k * 2) * 3.4 + (k % 2) * 3; L.poli([[x - 3.4, 13 - b], [x + 1, 12 - b - h], [x + 4, 13 - b]], R.lava, 0.72); L.poli([[x - 1.6, 13 - b], [x + 0.8, 13 - b - h * 0.5], [x + 2.4, 13 - b]], R.lava, 0.95); }
      L.bola(22, 24 - b, 15.4, 13.4, R.rocaV, B); for (const p of [[[28, 14], [31, 21], [27, 26], [32, 33]], [[17, 34], [21, 30], [25, 35]], [[31, 21], [37, 23]]]) for (let k = 0; k + 1 < p.length; k += 1) L.l(p[k][0], p[k][1] - b, p[k + 1][0], p[k + 1][1] - b, R.lava[2]); L.poli([[8, 21 - b], [16, 23 - b], [15, 27 - b], [9, 26 - b]], R.lava, 0.9, B); L.poli([[19, 23 - b], [27, 20 - b], [27, 25 - b], [20, 27 - b]], R.lava, 0.9, B); L.r(11, 24 - b, 2, 2, N); L.r(22, 23 - b, 2, 2, N); L.poli([[11, 30 - b], [23, 30 - b], [20, 33 - b], [13, 33 - b]], R.lava, 0.6, B);
    }),
    volador: () => forma(56, 42, 6, (L, f) => { // pájaro de brasa
      const a = Math.sin(f * TAU), ala = (d, v) => { L.poli([[24, 21], [33, 20 - d * 13], [45, 17 - d * 17], [40, 23 - d * 9], [46, 25 - d * 8], [34, 27]], R.rocaV, v, B); L.l(27, 21, 41, 19 - d * 14, R.lava[1]); L.l(29, 24, 42, 24 - d * 8, R.lava[2]); }; ala(a, 0.35); L.poli([[34, 22], [51, 17 + a * 2], [47, 23 + a], [54, 27 + a * 2], [35, 28]], R.lava, (x) => 0.95 - (x - 34) / 30, B);
      L.bola(26, 24, 11, 7.8, R.rocaV, B); L.bola(15, 17, 7, 6.6, R.rocaV, B); L.poli([[10, 16], [2, 20], [10, 21]], R.lava, 0.8, B); L.poli([[14, 11], [17, 3 - a], [19, 11]], R.lava, 0.75, B); L.r(11, 14, 4, 3, R.lava[3]); L.r(11, 15, 2, 2, N); L.l(21, 27, 30, 29, R.lava[2]); ala(-a, 0.8);
    }),
    rodante: () => forma(42, 42, 8, (L, f) => { const g = -f * TAU; for (let k = 0; k < 6; k += 1) L.bola(26 + k * 2, 18 - k * 1.4 + Math.sin(f * TAU * 2 + k) * 1.6, 13 - k * 1.7, 11 - k * 1.5, R.lava.slice(0, 5 - Math.min(3, k >> 1)), { base: 0.75 - k * 0.1 }); L.bola(19, 24, 15.6, 15.4, R.rocaV, B); for (let k = 0; k < 5; k += 1) { const a = g + k * 1.26; L.l(19 + Math.cos(a) * 3, 24 + Math.sin(a) * 3, 19 + Math.cos(a + 0.4) * 9, 24 + Math.sin(a + 0.4) * 9, R.lava[3]); L.l(19 + Math.cos(a + 0.4) * 9, 24 + Math.sin(a + 0.4) * 9, 19 + Math.cos(a) * 14, 24 + Math.sin(a) * 14, R.lava[2]); } }),
    rasante: () => forma(48, 34, 6, (L, f) => { // chispa
      for (let k = 5; k >= 0; k -= 1) L.bola(16 + k * 5, 18 + Math.sin(f * TAU + k * 0.9) * 2.2, 10 - k * 1.5, 9 - k * 1.4, R.lava.slice(0, 5), { base: 0.85 - k * 0.13, fuerza: 0.2 }); L.poli([[12, 10], [9, 2], [17, 8]], R.lava, 0.7); L.poli([[18, 9], [20, 1], [24, 10]], R.lava, 0.6); L.bola(14, 19, 6, 5.4, [R.lava[4]]); L.r(9, 15, 3, 4, N); L.r(16, 15, 3, 4, N); L.r(11, 22, 6, 2, R.lava[0]);
    }, T('#5a0c10')),
    bajo: () => forma(42, 40, 1, (L) => { const P = [[8, 9, 18, -2], [33, 10, 20, 3], [15, 10, 28, -1], [27, 11, 30, 2], [21, 11, 36, 0]]; for (const [x, w, h, i] of P) { cristal(L, x, 39, w, h, R.rocaV, i); L.l(x, 38, x + i * 0.5, 39 - h * 0.45, R.lava[2]); } }),
    alto: () => forma(40, 66, 1, (L) => { for (const [x, w, h] of [[8, 10, 40], [31, 11, 47], [19, 13, 62]]) { L.poli([[x - w / 2, 65], [x - w / 2, 65 - h + 3], [x, 65 - h], [x + w / 2, 65 - h + 3], [x + w / 2, 65]], R.rocaV, (q) => 0.95 - (q - x + w / 2) / (w * 1.3), B); for (let y = 65 - h + 12; y < 62; y += 11) { L.r(x - w / 2 + 1, y, w - 2, 1, R.lava[1]); L.r(x - w / 2 + 2, y, 3, 1, R.lava[3]); } } }),
    colgante: (h) => forma(34, h + 2, 1, (L) => { const s = (x, w, a) => { L.poli([[x - w / 2, -1], [x - w * 0.28, a * 0.55], [x, a], [x + w * 0.3, a * 0.5], [x + w / 2, -1]], R.rocaV, (q) => 0.9 - (q - x + w / 2) / (w * 1.4), B); L.l(x - 1, a * 0.35, x, a - 6, R.lava[2]); L.bola(x, a - 3, 2, 2.6, R.lava); }; s(8, 12, h * 0.5); s(26, 12, h * 0.66); s(17, 17, h); }),
  },
  cielo: {
    andante: () => forma(52, 44, 6, (L, f) => { // alebrije: felino con alitas y cola de rizo
      const b = Math.abs(Math.sin(f * TAU)) * 1.6; patas(L, [15, 22, 34, 39], 43, f, R.rosa, 5, 2.6); let x = 42, y = 26 - b; for (let k = 0; k < 7; k += 1) { const a = -0.3 - k * 0.42; const nx = x + Math.cos(a) * 3.4, ny = y + Math.sin(a) * 3.4; L.hueso(x, y, nx, ny, 2.2, 2, k % 2 ? R.oro : R.turq, k ? {} : B); x = nx; y = ny; }
      L.bola(30, 28 - b, 13.6, 8.6, R.rosa, B); for (const [i, j, c] of [[24, 25, 'turq'], [30, 23, 'oro'], [36, 26, 'lima'], [31, 31, 'turq'], [38, 31, 'oro'], [25, 32, 'lima']]) L.bola(i, j - b, 2, 1.8, R[c]); const w = Math.sin(f * TAU * 2) * 5; L.poli([[26, 21 - b], [34, 6 - w - b], [41, 9 - w - b], [36, 22 - b]], R.viol, (i, j) => 0.4 + ((i + j) % 6 < 3 ? 0.4 : 0), B);
      L.poli([[8, 13 - b], [7, 3 - b], [14, 9 - b]], R.turq, 0.7, B); L.poli([[17, 9 - b], [23, 3 - b], [23, 13 - b]], R.turq, 0.5, B); L.bola(15, 18 - b, 10, 9, R.rosa, B); L.bola(11, 22 - b, 5, 3.8, R.oro, B); L.r(8, 20 - b, 3, 2, N); ojo(L, 11, 15 - b, 2.8, '#eaffb0'); ojo(L, 18, 15 - b, 2.8, '#eaffb0'); for (const i of [13, 16, 19]) L.r(i, 10 - b, 1, 3, R.turq[2]);
    }),
    volador: () => forma(54, 40, 6, (L, f) => { // pez papalote
      const s = Math.sin(f * TAU); L.poli([[36, 20], [50, 10 + s * 3], [46, 20 + s * 2], [51, 30 + s * 3]], R.oro, (i, j) => 0.4 + ((j | 0) % 6 < 3 ? 0.4 : 0), B); L.poli([[22, 12], [30, 2 - s * 2], [35, 14]], R.rosa, 0.7, B); L.bola(24, 20, 16, 10.4, R.turq, B); for (let k = 0; k < 4; k += 1) L.poli([[20 + k * 5, 11 + k * 0.6], [23 + k * 5, 11 + k * 0.6], [21 + k * 5, 29 - k * 0.6], [18 + k * 5, 29 - k * 0.6]], k % 2 ? R.oro : R.rosa, 0.62); ojo(L, 13, 17, 4, '#ffffff', '#1a0c30', -1.4); L.bola(8, 23, 2.4, 2, R.rosa, B); L.poli([[24, 27], [30, 36 + s * 2], [34, 27]], R.rosa, 0.5, B);
    }),
    rasante: () => forma(44, 38, 6, (L, f) => { // mariposa
      const a = 0.35 + 0.65 * Math.abs(Math.cos(f * Math.PI)), al = (s, R1, v) => { L.bola(22 + s * 9 * a, 12, 10 * a, 10, R1, { ...B, base: v }); L.bola(22 + s * 8 * a, 26, 7.6 * a, 7.4, R.oro, { ...B, base: v }); L.bola(22 + s * 10 * a, 12, 4.4 * a, 4.6, R.turq, { base: v }); }; al(1, R.viol, 0.4); al(-1, R.viol, 0.62); L.hueso(22, 9, 22, 30, 2.8, 1.8, R.rosa, B); L.bola(22, 8, 4, 4, R.rosa, B); L.r(19, 7, 2, 2, N); L.r(23, 7, 2, 2, N); L.l(20, 4, 16, 0, R.rosa[1]); L.l(24, 4, 28, 0, R.rosa[1]);
    }),
    bajo: () => forma(46, 42, 1, (L) => { // piñata de picos
      const C = ['rosa', 'turq', 'oro', 'lima', 'viol', 'nar', 'rosa']; for (let k = 0; k < 7; k += 1) { const a = Math.PI * 0.93 + (k / 6) * Math.PI * 1.14, x = 23 + Math.cos(a) * 21, y = 24 + Math.sin(a) * 21, n = 5.6; L.poli([[23 + Math.cos(a) * 9 - Math.sin(a) * n, 24 + Math.sin(a) * 9 + Math.cos(a) * n], [x, y], [23 + Math.cos(a) * 9 + Math.sin(a) * n, 24 + Math.sin(a) * 9 - Math.cos(a) * n]], R[C[k]], (i, j) => 0.45 + (Math.floor(Math.hypot(i - 23, j - 24) / 3) % 2 ? 0.35 : 0), B); L.r(x - 1, y - 1, 2, 2, T('#fff6c0')); } L.bola(23, 27, 12, 12, R.nar, B); for (let k = 0; k < 4; k += 1) for (let i = -10 + k; i <= 10 - k; i += 1) if ((i + k) % 2) L.p(23 + i, 20 + k * 4, R.crema[3]);
    }),
    alto: () => forma(40, 68, 1, (L) => { // castillo de fuegos artificiales
      for (const x of [8, 31]) L.l(x, 66, 19 + (x > 19 ? 2 : 0), 8, R.madera[2], 2); for (let y = 14; y < 66; y += 9) { const w = (y - 6) * 0.2; L.l(19 - w, y, 21 + w, y, R.madera[1], 1); L.l(19 - w, y, 21 + w, y + 8, R.madera[1]); } const rueda = (y, r, c) => { L.bola(20, y, r, r, R[c], B); L.bola(20, y, r - 3, r - 3, R.negro); for (let k = 0; k < 8; k += 1) { const a = k * 0.785; L.l(20, y, 20 + Math.cos(a) * (r - 1), y + Math.sin(a) * (r - 1), R[k % 2 ? 'oro' : c][3]); } L.bola(20, y, 2, 2, R.crema); }; rueda(50, 12, 'rosa'); rueda(29, 9.4, 'turq'); rueda(12, 7, 'oro'); L.r(19, 1, 2, 5, R.nar[2]);
    }),
    resorte: () => forma(46, 34, 3, (L, f, k) => { const a = [0, 6, -3][k]; for (const [x, r] of [[10, 8], [36, 8], [23, 10]]) L.bola(x, 25 + a * 0.4, r, r * 0.8, R.turq, B); L.bola(23, 16 + a, 18, 8 - a * 0.3, R.nube, B); L.bola(14, 14 + a, 7, 5, R.nube); L.poli([[8, 14 + a], [38, 14 + a], [36, 18 + a], [10, 18 + a]], R.rosa, (i) => (Math.floor(i / 4) % 2 ? 0.7 : 0.95)); L.r(16, 22 + a * 0.5, 2, 3, N); L.r(27, 22 + a * 0.5, 2, 3, N); L.r(20, 25 + a * 0.5, 5, 1, N); }),
    colgante: (h) => forma(34, h + 2, 1, (L) => { L.r(16, 0, 2, h - 30, R.rosa[1]); L.poli([[17, h - 33], [29, h - 24], [29, h - 11], [17, h - 5], [5, h - 11], [5, h - 24]], R.rosa, (x, y) => 0.3 + (Math.floor((y - h) / 4) % 2 ? 0.45 : 0.15), B); L.bola(17, h - 18, 5, 5, R.oro, B); for (const x of [8, 13, 18, 23]) L.r(x, h - 7, 2, 7, R.turq[2]); }),
  },
};
function cristal2(L, x, w, h) { L.poli([[x - w / 2, -1], [x - w * 0.2, h * 0.7], [x, h], [x, -1]], R.cri2, 0.72, B); L.poli([[x, -1], [x, h], [x + w * 0.24, h * 0.62], [x + w / 2, -1]], R.cri, 0.36, B); L.l(x - w * 0.24, 4, x - w * 0.12, h * 0.5, R.cri2[4]); }
void limite;
const hojas = new Map();
// Borde de calcomanía: rojo = esquívalo, dorado = se puede pisar, cian = te impulsa. Adentro, un hilo blanco; por fuera, una
// línea oscura. Van dibujados un cuarto más grandes que lo que golpea: se ven antes y el roce te perdona.
const PISABLES = new Set(['andante', 'volador', 'rasante']), GRANDE = 1.25;
export const colorDe = (tipo) => (tipo === 'resorte' ? '#6af6f6' : PISABLES.has(tipo) ? '#ffd42e' : '#ff2f4e');
function crece(L, k) { const G = new Lamina(Math.round(L.w * k), Math.round(L.h * k)); for (let y = 0; y < G.h; y += 1) for (let x = 0; x < G.w; x += 1) G.px[y * G.w + x] = L.px[Math.min(L.h - 1, Math.floor(y / k)) * L.w + Math.min(L.w - 1, Math.floor(x / k))]; return G; }
function calca({ q, ax, ay }, tipo) {
  const c = T(colorDe(tipo)), M = 6, abajo = tipo === 'colgante' ? M : 1, k = tipo === 'colgante' || tipo === 'resorte' ? 1 : GRANDE;
  return { ax: Math.round(ax * k) + M, ay: Math.round(ay * k) + M, q: q.map((L0) => { const L = k === 1 ? L0 : crece(L0, k), S = new Lamina(L.w + M * 2, L.h + M + abajo); S.pega(L, M, M); S.contorno(N); S.contorno(T('#ffffff')); for (let n = 0; n < 3; n += 1) S.contorno(c); S.contorno(N); return S.lienzo(); }) };
}
// Cuadros de un habitante; si el mundo no lo tiene, usa el de otro mundo.
export function monstruo(mundo, tipo, h = 0) { const k = `${mundo}:${tipo}:${h}`; let m = hojas.get(k); if (!m) { const f = (MONSTRUOS[mundo][tipo] || MONSTRUOS.barrio[tipo] || MONSTRUOS.cueva[tipo] || MONSTRUOS.volcan[tipo]); m = calca(f(h), tipo); hojas.set(k, m); } return m; }
