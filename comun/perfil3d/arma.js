// Las armas de muestra, en cinco niveles. Con nivel 4 o 5 se encienden.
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
const JADE = '#63D4AA', ORO = '#F2B544', OROL = '#FFE28A';
const mango = (b, y0, y1, r) => { b.cil(r, r * 1.08, y1 - y0, 0, (y0 + y1) / 2, 0, '#6A3E86', { seg: 14 }); for (let y = y0 + .022, i = 0; y < y1 - .01; y += .031, i++) b.dona(r * 1.05, .0052, 0, y, 0, '#3E2056', { rx: Math.PI / 2 + .32, a: 6, b: 16 }); };
/** b lleva línea gruesa; d son adornos pegados encima, sin línea propia para que no manche */
const acaba = (b, d, A, o) => { const mat = toon(A), g = pieza(b.geo(), mat, contorno(A, { g: .0125, min: 1 }), { recibe: false }); g.add(new THREE.Mesh(d.geo(), mat)); return { g, ...o }; };
/** Baqueta Trueno: una baqueta de batería con dos rayos. Un anillo por nivel; en 4 y 5 la punta y los rayos se encienden */
export function baqueta(A, nivel = 3) {
  const b = new B({ jit: 0, ao: false }), d = new B({ jit: 0, ao: false }), alta = nivel > 3, mad = '#E2A763', luz = alta ? '#8CF0F7' : '#FFD84A', cen = alta ? '#F2FFFF' : '#FFF0B0';
  b.torno([[.0285, .07], [.027, .16], [.0225, .27], [.0165, .385], [.0165, .4]], 0, 0, 0, mad, { seg: 18 }); mango(b, -.125, .075, .029);
  b.torno([[0, -.168], [.022, -.166], [.034, -.15], [.034, -.126], [.028, -.12]], 0, 0, 0, ORO, { seg: 18, m: 2 }); b.dona(.031, .0085, 0, .08, 0, ORO, { rx: Math.PI / 2, m: 2, b: 20 });
  for (let i = 0; i < nivel; i++) b.dona(.0262 - i * .0014, .0062, 0, .122 + i * .027, 0, i % 2 ? OROL : '#8E6BEA', { rx: Math.PI / 2, a: 7, b: 18, m: i % 2 ? 2 : 0 });
  // punta de aceituna
  b.dona(.0225, .0095, 0, .408, 0, ORO, { rx: Math.PI / 2, m: 2, b: 18 }); b.torno([[.014, .405], [.03, .425], [.0465, .46], [.0515, .495], [.0455, .53], [.03, .557], [.012, .57], [0, .572]], 0, 0, 0, alta ? (s, k) => k > 3 ? cen : luz : (s, k) => k > 3 ? '#FFFDF4' : '#F6E6CB', { seg: 22, m: alta ? 3 : 1 });
  // un rayo a cada lado
  const R = [[.2, 1], [-.42, .02], [-.04, .02], [-.3, -1], [.46, .24], [.08, .24], [.56, 1]], C = R.map(([x, y]) => [x * .52 + .03, y * .56 + .05]); for (const s of [1, -1]) { const v = l => s > 0 ? l : l.map(([x, y]) => [-x, y]).reverse(), o = { rz: -s * .2, s: .128, m: 3 }; b.placa(v(R), .034, s * .09, .325, 0, luz, o); for (const f of [1, -1]) d.placa(v(C), .004, s * .09, .325, f * .0185, cen, o); }
  return acaba(b, d, A, { punta: .572, base: .4, nivel });
}
/** Martillo Cantera: bloques de cantera rosa con almenas de torre. Un anillo por nivel; en 4 y 5 la talla se enciende */
export function martillo(A, nivel = 3) {
  const b = new B({ jit: 0, ao: false }), d = new B({ jit: 0, ao: false }), alta = nivel > 3, ros = '#E08F86', cla = '#F3B8A8', osc = '#B8625F', tal = alta ? '#FFC65A' : '#A9524F', Y = .425, D = .16;
  b.cil(.0205, .023, .3, 0, .21, 0, '#9A5F38', { seg: 14 }); mango(b, -.15, .08, .028); b.torno([[0, -.2], [.024, -.198], [.037, -.18], [.037, -.158], [.028, -.147]], 0, 0, 0, ORO, { seg: 18, m: 2 }); b.dona(.0305, .0085, 0, .085, 0, ORO, { rx: Math.PI / 2, m: 2, b: 20 });
  for (let i = 0; i < nivel; i++) b.dona(.0235, .0066, 0, .128 + i * .031, 0, i % 2 ? OROL : JADE, { rx: Math.PI / 2, a: 7, b: 18, m: i % 2 ? 2 : 0 });
  b.torno([[.027, .285], [.045, .312], [.045, .34]], 0, 0, 0, ORO, { seg: 18, m: 2 });
  // cabeza: un bloque al centro, dos aros de oro y dos topes más grandes
  b.caja(.17, .165, D, 0, Y, 0, ros, { r: .012 }); for (const s of [1, -1]) { b.caja(.024, .19, D + .024, s * .088, Y, 0, ORO, { r: .007, m: 2 }); b.caja(.088, .214, D + .046, s * .14, Y, 0, cla, { r: .018 }); b.caja(.016, .15, D - .012, s * .188, Y, 0, alta ? '#FF9A5C' : osc, { r: .006, m: alta ? 3 : 0 }); }
  for (const x of [-.052, 0, .052]) b.caja(.034, .042, D * .8, x, Y + .1, 0, alta ? '#FFE0A8' : cla, { r: .008, m: alta ? 3 : 0 });
  // talla: greca escalonada en los topes y flor de jade al centro
  const g = [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -.35], [.4, -.35], [.4, .4], [-.4, .4], [-.4, .15], [.08, .15], [.08, -.05], [-.68, -.05], [-.68, .7], [.7, .7], [.7, -.68], [-1, -.68]]; for (const f of [1, -1]) for (const s of [1, -1]) for (const y of [.052, -.052]) d.placa(g.map(([x, q]) => [x * .029, q * .034]), .006, s * .14, Y + y, f * (D + .046) / 2, tal, { ry: f < 0 ? Math.PI : 0, m: alta ? 3 : 0 });
  for (const f of [1, -1]) { const z = f * D / 2, o = { ry: f < 0 ? Math.PI : 0 }; d.placa(estrella(8, .066, .043), .012, 0, Y, z, ORO, { ...o, m: 2 }); d.placa(estrella(4, .05, .02), .008, 0, Y, z + f * .007, OROL, { ...o, m: alta ? 3 : 0 }); d.esf(.023, .023, .014, 0, Y, z + f * .009, JADE, { m: 1, seg: 16 }); }
  return acaba(b, d, A, { punta: Y + .12, base: .32, nivel, abre: .3 });
}
/** Las tres armas de muestra: nombre, cómo se dibuja y cómo se acomoda en su ficha [x, y, alto, inclinación] */
// Nombre, cómo se arma, su retrato y, solo de ejemplo, rareza y ataque por nivel.
export const ARMAS = [['Espada Astral', espada, [-.2, -.22, .82, -.72], ['Épica', 15]], ['Baqueta Trueno', baqueta, [-.17, -.18, .78, -.72], ['Rara', 12]], ['Martillo Cantera', martillo, [-.155, -.19, .86, -.68], ['Rara', 12]]];
