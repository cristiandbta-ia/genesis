// La zona de guild por dentro: medidas del hall y del club, sus lugares y por dónde se camina. Solo números, sin dibujo.
// x: derecha · z: hacia la entrada · y: arriba. En el club, un ángulo de 0 mira al fondo y crece hacia la derecha.
import { JUEGOS } from '../../juegos/catalogo.js';
const g = Math.PI / 180;
export const polar = (grados, r) => [Math.sin(grados * g) * r, -Math.cos(grados * g) * r];

/* ---------- El club de una guild: media rotonda ---------- */
export const RADIO = 12; export const PISTA = 3.7; const ANDA = 10.9;
const lugar = (id, nombre, texto, grados, r, rPie) => { const [x, z] = polar(grados, r); const [px, pz] = polar(grados, rPie); return { id, nombre, texto, grados, x, z, px, pz, alto: 2.7 }; };
export const MESA = { ...lugar('mesa', 'Mesa de juego', 'Elige un juego y espera a los demás', 80, 8.2, 5.2), alto: 2.3 };
export const CACERIAS = { ...lugar('cacerias', 'Tablero de cacerías', 'Misiones de la guild', 42, 10.3, 8.8), alto: 3 };
export const SILLAS = [0, 1, 2, 3].map((k) => { const a = (45 + k * 90) * g; return { x: MESA.x + Math.sin(a) * 1.5, z: MESA.z + Math.cos(a) * 1.5, ry: a + Math.PI }; });
// Las máquinas del Salón: tres de cada lado, viendo a la pista.
export const MAQUINAS = JUEGOS.slice(0, 6).map((j, k) => { const a = [-110, 110, -121, 121, -132, 132][k]; const [x, z] = polar(a, 10.3); const [px, pz] = polar(a, 9.05); return { id: `maquina-${j.id}`, juego: j.id, nombre: j.nombre, texto: j.genero, a, x, z, px, pz, alto: 2.5, maquina: true }; });
const [rx, rz] = polar(-80, 9.4);
export const CLUB = {
  id: 'club', piso: (x, z) => { const d = Math.hypot(x, z); if (d < PISTA + .4) return .1; if (Math.hypot(x, z + RADIO + .6) < 4.4) return Math.hypot(x, z + RADIO + .6) < 4.1 ? .26 : .14; if (Math.hypot(x - MESA.x, z - MESA.z) < 2.7) return .08; return .02; }, entrada: { x: 0, z: 9.2, ry: Math.PI }, camara: { dist: 7.4, alto: 3.5, techo: 6.4 },
  lugares: [
    lugar('recepcion', 'Recepción', 'Personas, equipos e invitaciones', -80, 9.2, 6.9),
    { ...lugar('muro', 'Muro de la guild', 'Su renombre y sus distinciones', 0, 11, 7.7), alto: 4.7 },
    MESA, CACERIAS, ...MAQUINAS,
    { id: 'salida', nombre: 'Volver al hall', texto: '', x: 0, z: 11.6, px: 0, pz: 10.4, alto: 1.9 },
  ],
  bultos: [[rx, rz, 1.75], [...polar(-94, 9.7), 1.3], [...polar(-66, 9.7), 1.3], [MESA.x, MESA.z, 1.02], ...SILLAS.map((s) => [s.x, s.z, .5]),
    ...MAQUINAS.map((q) => [q.x, q.z, .82]), [...polar(-147, 9.9), 1.05], [...polar(147, 9.9), 1.05], [...polar(-41, 10.6), .75], [...polar(41, 10.6), .75]],
  cajas: [],
  dentro(x, z) { const d = Math.hypot(x, z); return d > ANDA ? [x * ANDA / d, z * ANDA / d] : [x, z]; },
  // Hasta dónde puede alejarse la cámara sin atravesar la pared del fondo. Hacia la entrada está abierto.
  cabe(x, z) { const d = Math.hypot(x, z); return z > 5 || d < RADIO - .7; },
  paseo: [[-2.2, -1.6], [2, -1.8], [.4, 2.4], [-1.8, 1.4], [2.6, 1.2], [-5.4, 4], [5.6, 5.4], [-4.6, -5.6], [4.6, -6.2], [-6.6, 6.6], [7, 7]],
};

/* ---------- El hall: un edificio alto con calles y doce lotes por piso ---------- */
export const ANCHO = 24; export const LARGO = 33; export const PISOS_ALTO = 5; // medio ancho, medio largo y pisos a la vista
export const LADO = 7.4; // cada lote es un cuadro
export const LOTES = [];
for (const z of [10, 19.5, -10, -19.5]) for (const s of [-1, 1]) LOTES.push({ x: s * 10, z, ry: -s * Math.PI / 2 });
for (const s of [-1, 1]) for (const t of [-1, 1]) LOTES.push({ x: s * 18.2, z: t * 7.7, ry: t > 0 ? Math.PI : 0 });
for (const l of LOTES) { l.fx = Math.sin(l.ry); l.fz = Math.cos(l.ry); l.px = l.x + l.fx * 4.9; l.pz = l.z + l.fz * 4.9; } // px, pz: la acera, frente a la puerta
export const PLAZA = 5.6;
export const ARBOLES = [[-18, 16], [18, 16], [-18, 25], [18, 25], [-18, -16], [18, -16], [-18, -25], [18, -25], [-10, 27.4], [10, 27.4], [11, -27]]; // jacarandas
export const FAROLES = [[-4.7, 14.7], [4.7, 14.7], [-4.7, -14.7], [4.7, -14.7], [-4.7, 24.4], [4.7, 24.4], [-4.7, -24.4], [4.7, -24.4]];
/* Los rincones para juntarse: en las cuatro esquinas de la plaza. */
export const BARRA = { x: -10.4, z: -5.35, w: 2.9, h: .7 }; export const TALLER = { x: -10.4, z: 4.9, w: 1.75, h: .62 }; export const MESITAS = [[8.7, 4.8], [12.3, 4.8]];
export const CALLE_MAQUINAS = JUEGOS.slice(0, 3).map((j, k) => ({ id: `calle-${j.id}`, juego: j.id, nombre: j.nombre, texto: j.genero, x: 8.5 + k * 1.9, z: -5.4, ry: 0, px: 8.5 + k * 1.9, pz: -4, alto: 2.5, maquina: true }));
const silla = (sitio, x, z, ry, y = .2) => ({ sitio, x, z, ry, y });
/** Dónde te puedes sentar. y: cuánto sube el personaje. ry: hacia dónde mira. */
export const ASIENTOS = [
  ...[-12.2, -11, -9.8, -8.6].map((x) => silla('sodas', x, -4.1, Math.PI, .44)),
  ...[-11.2, -9.6].flatMap((x) => [silla('taller', x, 5.95, Math.PI), silla('taller', x, 3.85, 0)]),
  ...MESITAS.flatMap(([x, z], m) => [0, 1, 2, 3].map((k) => { const a = (45 + k * 90) * g; return silla(m ? 'platica' : 'juego', x + Math.sin(a) * 1.18, z + Math.cos(a) * 1.18, a + Math.PI); })),
  ...[45, 135, 225, 315].flatMap((q) => [-1, 1].map((s) => { const a = q * g + s * .085; return silla('banca', Math.sin(a) * 5.05, Math.cos(a) * 5.05, q * g + Math.PI, .16); })),
];
export const asientosDe = (sitio) => ASIENTOS.filter((a) => a.sitio === sitio);
export const HALL = {
  id: 'hall', asientos: ASIENTOS, maquinas: CALLE_MAQUINAS, piso: (x, z) => (Math.hypot(x, z) < PLAZA + 1 ? .05 : Math.hypot(x, z + LARGO - 2.8) < 4.5 ? (Math.hypot(x, z + LARGO - 2.8) < 4.3 ? .3 : .16) : Math.abs(x) > 6.5 && Math.abs(x) < 14.4 && Math.abs(z) > 3.3 && Math.abs(z) < 6.3 ? .1 : Math.abs(x) > 19.8 && Math.abs(z) < 2.6 ? .16 : .02), entrada: { x: 0, z: 27.5, ry: Math.PI }, camara: { dist: 8.2, alto: 3.9, techo: 14, alza: .13, sube: .85 },
  lugares: [
    { id: 'registro', nombre: 'Registro de guilds', texto: 'Inscríbete o crea la tuya', x: 0, z: 0, px: 0, pz: 3.5, alto: 4.6 },
    { id: 'sodas', nombre: 'Fuente de sodas', texto: 'Siéntate y pide algo', x: BARRA.x, z: BARRA.z, px: -10.4, pz: -3.1, alto: 3.9 },
    { id: 'juego', nombre: 'Mesa de juego', texto: 'Elige un juego y espera a otros', x: MESITAS[0][0], z: MESITAS[0][1], px: MESITAS[0][0], pz: 2.9, alto: 2.2 },
    { id: 'platica', nombre: 'Mesa para platicar', texto: 'Siéntate con otros', x: MESITAS[1][0], z: MESITAS[1][1], px: MESITAS[1][0], pz: 2.9, alto: 2.2 },
    { id: 'taller', nombre: 'Mesa de trabajo', texto: 'Ideas para juegos nuevos', x: TALLER.x, z: TALLER.z, px: -10.4, pz: 2.9, alto: 2.4 },
    ...CALLE_MAQUINAS,
    { id: 'renombre', nombre: 'Tablero de renombre', texto: 'Las guilds que más destacan', x: 0, z: -29.4, px: 0, pz: -26, alto: 5.8 },
    { id: 'ascensor', nombre: 'Ascensor', texto: 'Más pisos, más guilds', x: -8.4, z: -31, px: -8.4, pz: -28.6, alto: 4.2 },
    { id: 'portal-querencia', nombre: 'Querencia', texto: 'Granja junto al mar', portal: '/multi/querencia/', juego: 'querencia', x: -22.4, z: 0, px: -19.2, pz: 0, alto: 6.6 },
    { id: 'portal-salto', nombre: 'Salto', texto: 'La Selva de Jade', portal: '/juegos/salto/', juego: 'salto', x: 22.4, z: 0, px: 19.2, pz: 0, alto: 6.6 },
  ],
  bultos: [[0, 0, 2.2], [-2.1, -29.6, 1.7], [0, -29.8, 1.8], [2.1, -29.6, 1.7], ...FAROLES.map(([x, z]) => [x, z, .3]), ...ARBOLES.map(([x, z]) => [x, z, .6]), ...MESITAS.map(([x, z]) => [x, z, .72]), ...ASIENTOS.map((a) => [a.x, a.z, a.sitio === 'banca' ? .36 : .3]), [-23.2, 0, 2.2], [23.2, 0, 2.2]],
  cajas: [...LOTES.map((l) => [l.x, l.z, 3.45, 3.45]), [BARRA.x, BARRA.z, BARRA.w, BARRA.h], [TALLER.x, TALLER.z, TALLER.w, TALLER.h], [10.4, -5.5, 2.9, .5]], // lo que no se pisa
  altos: [[0, 0, 2.7, 2.7], [BARRA.x, -5.95, 3.3, 1.05], [10.4, -5.3, 3.6, 1.5], [-10.4, 6.8, 3.2, .3], ...MESITAS.map(([x, z]) => [x, z, 1.9, 1.9]), [-23.4, 0, 3.6, 1.4], [23.4, 0, 3.6, 1.4]], // lo que la cámara no atraviesa
  dentro(x, z) { return [Math.max(-ANCHO + 1.6, Math.min(ANCHO - 1.6, x)), Math.max(-LARGO + 1.8, Math.min(LARGO - 2.4, z))]; },
  cabe(x, z) { return Math.abs(x) < ANCHO - .6 && z > -LARGO + .6 && z < LARGO + 6; },
  paseo: [[0, 24], [-2, 17], [2, 13], [-2.4, 7.4], [3.4, -7.2], [1.6, -12], [-1.8, -18], [2, -24], [-12, .6], [12.4, -.8], [-17, -.6], [17, .8], [-7.4, -1], [7.6, 1.4]],
};

/** Corrige un punto para que quede dentro del lugar y fuera de los muebles. */
export function libre(m, x, z, r = .32) {
  for (let v = 0; v < 3; v++) {
    for (const [bx, bz, br] of m.bultos) { const dx = x - bx; const dz = z - bz; const d = Math.hypot(dx, dz); const k = br + r; if (d < k) { if (d < .001) x = bx + k; else { x = bx + dx * k / d; z = bz + dz * k / d; } } }
    for (const [cx, cz, w, h] of m.cajas) { const dx = x - cx; const dz = z - cz; const ox = w + r - Math.abs(dx); const oz = h + r - Math.abs(dz); if (ox > 0 && oz > 0) { if (ox < oz) x += dx < 0 ? -ox : ox; else z += dz < 0 ? -oz : oz; } }
    [x, z] = m.dentro(x, z);
  }
  return [x, z];
}
const roza = (m, x0, z0, x1, z1) => { const dx = x1 - x0; const dz = z1 - z0; const l = dx * dx + dz * dz || 1; return m.bultos.some(([bx, bz, r]) => { const k = r + .3; if (Math.hypot(x0 - bx, z0 - bz) < k + .2 || Math.hypot(x1 - bx, z1 - bz) < k + .2) return false; const t = Math.max(0, Math.min(1, ((bx - x0) * dx + (bz - z0) * dz) / l)); return Math.hypot(x0 + dx * t - bx, z0 + dz * t - bz) < k; }); };
const corta = (m, x0, z0, x1, z1) => roza(m, x0, z0, x1, z1) || m.cajas.some(([cx, cz, w, h]) => { // ¿la recta cruza una casa?
  let a = 0; let b = 1; const dx = x1 - x0; const dz = z1 - z0; const W = w + .3; const H = h + .3;
  for (const [o, d, c, k] of [[x0, dx, cx, W], [z0, dz, cz, H]]) { if (Math.abs(d) < 1e-6) { if (Math.abs(o - c) >= k) return false; continue; } let t0 = (c - k - o) / d; let t1 = (c + k - o) / d; if (t0 > t1) [t0, t1] = [t1, t0]; a = Math.max(a, t0); b = Math.min(b, t1); if (a >= b) return false; }
  return b - a > .02;
});
// Cruces de las calles del hall, para no intentar atravesar casas.
const CRUCES = [[0, 24], [0, 14.7], [0, 5.2], [0, -5.2], [0, -14.7], [0, -24], [-5.2, 0], [5.2, 0], [-13, 0], [13, 0], [-20, 0], [20, 0], [-2.4, 6.4], [2.4, 6.4], [-2.4, -6.4], [2.4, -6.4], [-6.5, 2.1], [6.5, 2.1], [-6.5, -2.1], [6.5, -2.1], [-7.8, 3.4], [-7.8, 6.1], [-13.1, 3.4], [-13.1, 6.1], [6.8, 3.4], [6.8, 6.1], [10.5, 3.3], [10.5, 6.1], [14.3, 3.4], [14.3, 6.1]];
/** El camino a un punto: lista de paradas. En línea recta si se puede; si no, por los cruces. */
export function camino(m, x, z, tx, tz) {
  if (!m.cajas.length || !corta(m, x, z, tx, tz)) return [[tx, tz]];
  const N = [[x, z], ...CRUCES, [tx, tz]]; const n = N.length; const d = Array(n).fill(Infinity); const de = Array(n).fill(-1); const ya = Array(n).fill(false); d[0] = 0;
  for (let v = 0; v < n; v++) { let i = -1; for (let k = 0; k < n; k++) if (!ya[k] && (i < 0 || d[k] < d[i])) i = k; if (i < 0 || d[i] === Infinity) break; ya[i] = true; for (let k = 0; k < n; k++) { if (ya[k] || corta(m, ...N[i], ...N[k])) continue; const c = d[i] + Math.hypot(N[i][0] - N[k][0], N[i][1] - N[k][1]); if (c < d[k]) { d[k] = c; de[k] = i; } } }
  if (d[n - 1] === Infinity) return [[tx, tz]];
  const P = []; for (let k = n - 1; k > 0; k = de[k]) P.unshift(N[k]); return P;
}
/** Hacia dónde dar el siguiente paso, rodeando muebles. null: ya llegó. */
export function rumbo(m, x, z, tx, tz, cerca = .16) {
  const dx = tx - x; const dz = tz - z; const d = Math.hypot(dx, dz); if (d < cerca) return null;
  const ex = dx / d; const ez = dz / d; let ux = ex; let uz = ez;
  for (const [bx, bz, br] of m.bultos) {
    const ox = bx - x; const oz = bz - z; const alFrente = ox * ex + oz * ez; const k = br + .42;
    if (alFrente <= 0 || alFrente > Math.min(d, k + 1.4)) continue;
    const lado = ox * -ez + oz * ex; if (Math.abs(lado) >= k || Math.hypot(tx - bx, tz - bz) < k) continue; // pasa libre, o el destino está pegado al mueble
    const s = lado > 0 ? -1 : 1; const f = (1 - Math.abs(lado) / k) * 1.8; ux += -ez * s * f; uz += ex * s * f;
  }
  const l = Math.hypot(ux, uz) || 1; return [ux / l, uz / l];
}
/** Cuánto puede alejarse la cámara desde un punto sin meterse en una pared o en una casa. */
export function alcance(m, x, z, dx, dz, dist) {
  let r = dist; for (let k = 1; k <= 12; k++) { const q = dist * k / 12; const X = x + dx * q; const Z = z + dz * q; if (!m.cabe(X, Z) || m.cajas.some(([cx, cz, w, h]) => w > 3 && Math.abs(X - cx) < w - .2 && Math.abs(Z - cz) < h - .2) || (m.altos || []).some(([cx, cz, w, h]) => Math.abs(X - cx) < w && Math.abs(Z - cz) < h && !(Math.abs(x - cx) < w && Math.abs(z - cz) < h))) { r = dist * (k - 1) / 12; break; } } return Math.max(2.4, r);
}
/** Dónde pararse antes de sentarse: por detrás de la silla, sin apretarse y cerca de ti. */
export function orilla(m, s, x, z) { let r = null; let md = 1e9; for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; const qx = s.x + Math.sin(a) * .78; const qz = s.z + Math.cos(a) * .78; const [px, pz] = libre(m, qx, qz); const d = Math.hypot(px - s.x, pz - s.z); if (d > 1.15) continue; const q = d + Math.hypot(px - qx, pz - qz) * 6 + Math.cos(a - s.ry) * .9 + Math.hypot(px - x, pz - z) * .25 + (m.asientos || []).filter((o) => o !== s && Math.hypot(o.x - px, o.z - pz) < 1).length * 2; if (q < md) { md = q; r = [px, pz]; } } return r || libre(m, s.x, s.z); }
