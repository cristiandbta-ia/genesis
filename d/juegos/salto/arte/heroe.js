// Salto · el corredor: casco cian con visor, bufanda magenta, chamarra blanca y botas naranja. Cada pose se forma por articulaciones.
import { Lamina, rampa, tinte } from './pincel.js';
export const AW = 76, AH = 76, AX = 38, AY = 62; // tamaño del cuadro y punto de apoyo (centro de los pies)
const R = { casco: rampa('0c4a68 12789a 1fb4c8 4ff0ee c8fffb'), visor: rampa('0a1830 12305a 1f5a94'), chamarra: rampa('6a5a96 a596cc dcd2f2 ffffff'), pantalon: rampa('241650 3b2a7c 5a48b0 7c6cd6'), bota: rampa('8a2c12 d2561a ff8f2a ffc65c'), guante: rampa('8a2c12 e0661c ffa63c'), bufanda: rampa('7a0f62 c01e92 ff45c8 ff9be6'), atras: rampa('4a3a78 7a6aa8 a99cd0') };
const LINEA = tinte('#160c34');
// Pose: inclinación, cadera (y), piernas [muslo, pantorrilla] y brazos en grados (0 = hacia abajo, + = hacia adelante).
function pintar(q, golpe = false) {
  const L = new Lamina(AW, AH), g = Math.PI / 180, o = { borde: LINEA };
  const cx = AX - 1 + (q.x || 0), cy = AY - 17 + (q.y || 0), inc = (q.inc || 0) * g, giro = (q.giro || 0) * g;
  const rot = (x, y) => { const a = x * Math.cos(giro) - y * Math.sin(giro), b = x * Math.sin(giro) + y * Math.cos(giro); return [AX + a, AY - 21 + b]; };
  const P = (x, y) => (giro ? rot(x - AX, y - (AY - 21)) : [x, y]);
  const hu = (x0, y0, x1, y1, a, b, r, m = o) => { const [p, s] = P(x0, y0), [t, u] = P(x1, y1); L.hueso(p, s, t, u, a, b, r, m); };
  const bo = (x, y, a, b, r, m = o) => { const [p, s] = P(x, y); L.bola(p, s, a, b, r, { ...m, giro: giro + (m.giro || 0) }); };
  const hx = cx + Math.sin(inc) * 12, hy = cy - Math.cos(inc) * 10.5; // hombros
  const pierna = ([m, p], atras) => { const x1 = cx + Math.sin(m * g) * 8, y1 = cy + Math.cos(m * g) * 8, x2 = x1 + Math.sin(p * g) * 7.5, y2 = y1 + Math.cos(p * g) * 7.5, r = atras ? R.pantalon.slice(0, 3) : R.pantalon; hu(cx, cy, x1, y1, 4.4, 3.8, r); hu(x1, y1, x2, y2, 3.6, 2.8, r); const pie = (p * 0.55 + (q.punta || 0)) * g; hu(x2 - 1, y2 + 0.5, x2 + Math.cos(pie) * 5.5, y2 + 1 - Math.sin(pie) * 5, 3.4, 2.8, atras ? R.bota.slice(0, 3) : R.bota); };
  const brazo = ([m, p], atras) => { const x0 = hx + (atras ? 2 : -1), y0 = hy + 3, x1 = x0 + Math.sin(m * g) * 7, y1 = y0 + Math.cos(m * g) * 7, x2 = x1 + Math.sin(p * g) * 6.5, y2 = y1 + Math.cos(p * g) * 6.5, r = atras ? R.atras : R.chamarra; hu(x0, y0, x1, y1, 3.2, 2.8, r); hu(x1, y1, x2, y2, 2.7, 2.5, r); bo(x2, y2, 2.9, 2.9, atras ? R.guante.slice(0, 2) : R.guante); };
  // Bufanda al viento: dos puntas que ondulan.
  const cola = (fase, alto, n) => { let x = hx - 3, y = hy - 1; for (let k = 0; k < n; k += 1) { const nx = x - 4.4, ny = y + alto + Math.sin(fase - k * 1.1) * 1.9 - (q.sube || 0) * 0.7; hu(x, y, nx, ny, 2.9 - k * 0.22, 2.7 - k * 0.24, R.bufanda, { borde: k ? 0 : LINEA, base: 0.5 + 0.2 * Math.sin(fase - k * 1.1) }); x = nx; y = ny; } };
  brazo(q.b2, true); pierna(q.p2, true);
  cola((q.f || 0) * Math.PI * 2 + 1.6, 0.9, 4); cola((q.f || 0) * Math.PI * 2, -0.4, 5);
  hu(cx, cy - 1, hx, hy + 1, 5.6, 6.2, R.chamarra); // torso
  { const [a, b] = P(cx + 1, cy - 1), [c, d] = P(hx + 2.5, hy + 4); L.l(a, b, c, d, tinte('#2ee6e6')); }
  pierna(q.p1, false);
  bo(hx + 1, hy - 0.5, 5.6, 3, R.bufanda);
  const kx = hx + 2 + Math.sin(inc) * 3 + (q.cx || 0), ky = hy - 9.5 + (q.cy || 0);
  bo(kx, ky, 9.6, 9, R.casco); bo(kx - 8, ky + 1.5, 2.7, 3.6, R.bota); // casco y audífono
  bo(kx + 4.4, ky + 0.8, 5.6, 4.8, R.visor, { borde: tinte('#0c3f5c') });
  { const [a, b] = P(kx + 5, ky - 1.6); L.r(a, b - 1, 3, 2, tinte('#e8ffff')); L.p(a - 2, b, tinte('#8fe8ff')); L.p(a + 3, b + 4, tinte('#58b8ec')); const [c, d] = P(kx - 3, ky - 6); L.r(c - 1, d, 3, 1, tinte('#ffffff')); }
  if (q.antena !== 0) { const [a, b] = P(kx - 3, ky - 8), [c, d] = P(kx - 6, ky - 12.4); L.l(a, b, c, d, tinte('#12789a')); L.bola(c, d, 1.9, 1.9, R.bufanda); }
  brazo(q.b1, false);
  if (golpe) for (let i = 0; i < L.px.length; i += 1) if (L.px[i] && L.px[i] !== LINEA) L.px[i] = tinte('#ffffff');
  return L.contorno(LINEA);
}
const carrera = Array.from({ length: 8 }, (_, k) => { const f = k / 8, a = f * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), pierna = (h) => { const m = Math.sin(h) * 48, dobla = Math.max(0, Math.cos(h)) * 78 + 12; return [m + 6, m + 6 - dobla * (Math.cos(h) > 0 ? 1 : 0.4)]; };
  return { f, inc: 16, y: -Math.abs(c) * 2.4 + 1, p1: pierna(a), p2: pierna(a + Math.PI), b1: [-s * 52 - 6, -s * 52 + 62], b2: [s * 52 - 6, s * 52 + 62], cy: -Math.abs(c) * 0.6 }; });
export const POSES = {
  corre: carrera,
  sube: [0, 1].map((k) => ({ f: k / 2, inc: 10, y: -1, p1: [58, -28], p2: [-22, -58], b1: [128, 150], b2: [-58, -28], punta: -30, sube: -3 })),
  cae: [0, 1].map((k) => ({ f: k / 2 + 0.2, inc: 4, y: -1, p1: [34, 2], p2: [-18, -30], b1: [104, 132], b2: [-104, -128], punta: 10, sube: 4 })),
  gira: Array.from({ length: 8 }, (_, k) => ({ f: k / 8, giro: k * 45, inc: 34, y: -2, p1: [92, -40], p2: [74, -58], b1: [62, 100], b2: [54, 92] })),
  cae2: [{ f: 0.3, inc: -22, giro: -28, y: -2, p1: [58, 40], p2: [22, -6], b1: [150, 165], b2: [-120, -150] }],
  listo: [0, 1, 2, 3].map((k) => ({ f: k / 4, inc: 2, y: k % 3 ? 0 : 0.8, p1: [10, 0], p2: [-10, -2], b1: [16, 34], b2: [-12, 14] })),
  gana: [0, 1].map((k) => ({ f: k / 2, inc: 0, y: k ? -3 : 0, p1: [k ? 26 : 12, k ? -20 : 2], p2: [-12, k ? -40 : -2], b1: [165, 172], b2: [-160, -170] })),
};
const hojas = {};
export function heroe(pose, k, golpe = false) { const l = POSES[pose], i = ((k % l.length) + l.length) % l.length, c = `${pose}${i}${golpe}`; return hojas[c] || (hojas[c] = pintar(l[i], golpe).lienzo()); }
export const forjarHeroe = function* forjar() { for (const p of Object.keys(POSES)) for (let k = 0; k < POSES[p].length; k += 1) { heroe(p, k); yield; } };
