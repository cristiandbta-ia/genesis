// Espada Astral de muestra, en cinco niveles. Con nivel 4 o 5 la hoja se enciende.
import { THREE, B, estrella } from './formas.js';
import { toon, contorno, pieza } from './toon.js';
const K = .8 / 312, X = v => (v - 57) * K, Y = v => (243 - v) * K; // del dibujo (114 × 312) a metros; el cero queda en el puño
// mitad derecha de la hoja, de la punta a la guarda: [alto en el dibujo, medio ancho]
const HOJA = [[6, 0], [15, 6.5], [24, 13], [34, 21], [44, 24], [54, 23.5], [64, 19], [74, 17], [100, 17], [130, 17], [160, 17], [192, 17]];
export function espada(A, nivel = 3) {
  const b = new B({ jit: 0, ao: false }), alta = nivel > 3, H = alta ? ['#8CF0F7', '#E9FEFF', '#58C6E6', '#8E6BEA', '#6244C0', '#FFE28A'] : ['#9FAFCB', '#D3DCEB', '#7B8CB0', '#78709F', '#5A5383', '#EDE8FF'], or = '#F2B544', orl = '#FFE28A', orm = '#B26C34', jade = '#63D4AA';
  // hoja: canto, filo claro, cuerpo y canal oscuro al centro; cada cara es un plano, para que la luz la parta en dos
  const cara = (w0, w1, z0, z1, c, m = 1) => { for (const s of [1, -1]) for (const f of [1, -1]) { const g = { P: [], N: [], I: [] }; for (let k = 0; k < HOJA.length - 1; k++) { const [ya, a] = HOJA[k], [yb, d] = HOJA[k + 1], o = g.P.length / 3, q = [[a * w0, ya, z0 * a / 17], [a * w1, ya, z1 * a / 17], [d * w1, yb, z1 * d / 17], [d * w0, yb, z0 * d / 17]].map(([x, y, z]) => [s * x * K, Y(y), f * Math.min(z, Math.max(z0, z1))]); const n = [s * (z0 - z1), 0, f * (w1 - w0) * 17 * K], l = Math.hypot(...n) || 1; for (const p of q) { g.P.push(...p); g.N.push(n[0] / l, 0, n[2] / l); } s * f > 0 ? g.I.push(o, o + 2, o + 1, o, o + 3, o + 2) : g.I.push(o, o + 1, o + 2, o, o + 2, o + 3); } b.suma(g, new THREE.Matrix4(), typeof c === 'function' ? c(s) : c, m); } };
  const Z = .0145; cara(.36, .8, Z, Z * .72, s => s < 0 ? H[0] : H[2]); cara(.8, 1, Z * .72, .0022, s => s < 0 ? H[1] : H[0]); cara(0, .36, Z * .62, Z * .9, s => s < 0 ? H[3] : H[4], alta ? 3 : 0);
  for (const [y, r] of [[56, 11], [103, 7.5], [146, 10]]) for (const f of [1, -1]) b.placa(estrella(4, r * K, r * K * .24), .003, 0, Y(y), f * Z * 1.02, H[5], { ry: f < 0 ? Math.PI : 0, m: 3 });
  // guarda en luna, engaste con gema, puño envuelto y pomo de estrella
  const L = [[57, 214], [40, 217.5], [22, 212], [6, 188], [14, 194.5], [27, 197], [42, 190], [57, 187.5]], ld = L.map(p => [X(p[0]), Y(p[1])]), cv = (p, n) => new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(q[0], q[1], 0)), false, 'centripetal').getSpacedPoints(n).map(v => [v.x, v.y]);
  const ab = cv(ld.slice(0, 4), 14), ar = cv(ld.slice(3), 14), izq = [...ab, ...ar.slice(1)], der = izq.map(([x, y]) => [-x, y]).reverse(); b.placa([...izq, ...der.slice(1, -1)], .03, 0, 0, 0, (x, y, z) => y < Y(208) ? orm : y > Y(196) ? orl : or, { m: 2 });
  b.cil(16.5 * K, 16.5 * K, .046, 0, Y(203), 0, or, { rx: Math.PI / 2, seg: 24, m: 2 }); for (const f of [1, -1]) { b.esf(9.5 * K, 9.5 * K, .012, 0, Y(203), f * .024, jade, { m: 1, seg: 16 }); b.bola(.0052, -.007, Y(200), f * .034, '#E2FFF3', { m: 3, seg: 6, tapa: 5 }); }
  b.cil(.0165, .0185, .135, 0, Y(243), 0, '#6A3E86', { seg: 14 }); for (const y of [226, 238, 250, 262]) b.dona(.0185, .0052, 0, Y(y), 0, '#3E2056', { rx: Math.PI / 2 + .32, a: 6, b: 16 });
  b.placa(estrella(5, 19 * K, 10 * K), .032, 0, Y(286), 0, or, { m: 2 }); for (const f of [1, -1]) b.placa(estrella(5, 11 * K, 5.6 * K), .008, 0, Y(286), f * .018, orl, { ry: f < 0 ? Math.PI : 0 });
  const g = pieza(b.geo(), toon(A), contorno(A, { g: .0125, min: 1 }), { recibe: false }); return { g, punta: Y(6), base: Y(180), nivel };
}
