// Decorar una guild: dónde cabe cada objeto, por fuera (fachada) y por dentro (club). Solo números, sin dibujo.
// Una pieza es { n, id, x, y, z, ry }. En la fachada las medidas son las de la casa; en el club, las del club.
import { CLUB, SALA } from './mapa.js';
import { objeto, TOPE } from './objetos.js';

const PI = Math.PI; const X = SALA.x - .02;
/** Los lugares fijos donde algo se cuelga o se para. */
export function clavos(zona, nivel, va) {
  if (zona === 'fachada') {
    const alta = nivel >= 3; if (va === 'piso') return [-3.5, -2.55, -1.6, -.65, 3.55].map((x) => ({ x, y: .03, z: 4, ry: 0 }));
    if (va === 'pared') return [-2.1, 2.1].map((x) => (alta ? { x, y: 6.5, z: 1.66, ry: 0 } : { x, y: 4.2, z: 2.16, ry: 0 }));
    if (va === 'techo') return [-3.35, 1.16, 3.4].map((x) => ({ x, y: 3.95, z: 3.3, ry: 0 }));
    return [{ x: nivel >= 5 ? -2.2 : .1, y: alta ? 7.2 : 4.5, z: .2, ry: 0 }];
  }
  if (va === 'pared') return [[1, -4.7, 1.9], [1, -3.1, 1.9], [1, -1.5, 1.72], [1, .05, 1.95], [1, 6.35, 1.7], [1, 6.35, 2.95], [-1, .1, 1.95], [-1, 6.35, 1.7], [-1, 6.35, 2.95]].map(([s, z, y]) => ({ x: s * X, y, z, ry: -s * PI / 2 }));
  if (va === 'techo') return [0, -3.4, 3.4, -6.6, 6.6].flatMap((x) => [1.6, -1.7, 5.4].map((z) => ({ x, y: SALA.alto - .12, z, ry: 0 })));
  return null; // en el piso del club va donde quepa
}
const D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const MARGEN = { x: 8.2, z0: -5.9, z1: 6.9 };
/** ¿Cabe ahí? Los tapetes se pisan: van debajo de todo. */
function cabe(o, x, z, otras) {
  if (Math.abs(x) > MARGEN.x - o.r || z < MARGEN.z0 + o.r || z > MARGEN.z1 - o.r) return false; if (!o.r) return true; const r = o.r;
  if (CLUB.cajas.some(([cx, cz, w, h]) => Math.hypot(Math.max(0, Math.abs(x - cx) - w), Math.max(0, Math.abs(z - cz) - h)) < r + .05)) return false;
  if (BASE.some(([bx, bz, br]) => Math.hypot(x - bx, z - bz) < br + r + .1)) return false;
  if (CLUB.lugares.some((l) => Math.hypot(x - l.px, z - l.pz) < r + .45) || (Math.abs(x) < r + .7 && z > 4.8 - r)) return false; // frente a cada lugar y en la entrada se pasa libre
  return !otras.some((q) => { const p = objeto(q.id); return p.va === 'piso' && p.r && D(q, { x, z }) < p.r + r + .06; });
}
const BASE = CLUB.bultos.slice();
/** El sitio válido más cercano a (x, z) para un objeto de piso en el club. */
export function acomoda(o, x, z, otras) {
  x = Math.round(x * 8) / 8; z = Math.round(z * 8) / 8; if (cabe(o, x, z, otras)) return { x, z };
  for (let r = .125; r < 9; r += .125) { const n = Math.ceil(r * 14); for (let k = 0; k < n; k++) { const a = k / n * PI * 2; const qx = x + Math.sin(a) * r; const qz = z + Math.cos(a) * r; if (cabe(o, qx, qz, otras)) return { x: qx, z: qz }; } } return null;
}
export const vaEn = (o, zona) => (o.piso && zona === 'club' ? 'piso' : o.va);
/** Los clavos libres para un objeto. */
export function libres(zona, nivel, o, otras) { const va = vaEn(o, zona); const L = clavos(zona, nivel, va); if (!L) return null; return L.filter((c) => !otras.some((q) => { const p = objeto(q.id); if (vaEn(p, zona) !== va) return false; const d = Math.hypot(q.x - c.x, q.y - c.y, q.z - c.z); return d < (va === 'piso' ? p.r + o.r + .02 : .5); })); }
/** Dónde aparece un objeto recién elegido. null si ya no cabe. */
export function primera(zona, nivel, o, otras) { if (otras.length >= TOPE[zona]) return null; const L = libres(zona, nivel, o, otras); if (L) return L.length ? { ...L[0] } : null; const q = acomoda(o, 0, 2.2, otras); return q && { ...q, y: .035, ry: 0 }; }
/** Lo que estorba al caminar. */
export const bultosDe = (piezas, zona) => piezas.map((p) => [p, objeto(p.id)]).filter(([, o]) => o && vaEn(o, zona) === 'piso' && o.r).map(([p, o]) => [p.x, p.z, o.r * .85]);
export const BULTOS_CLUB = BASE;
let folio = 1; export const nueva = (id, d) => ({ n: folio++, id, x: d.x, y: d.y, z: d.z, ry: d.ry || 0 });

/* ---------- Decoración de ejemplo para las guilds inventadas ---------- */
const FUERA = [['macetero', 'farol-papel'], ['banco', 'farol-papel', 'jardinera'], ['pizarron', 'macetero', 'estrella', 'jardinera', 'veleta'], ['bici', 'gato', 'estrella', 'farol-papel', 'luna', 'jardinera', 'telescopio'], ['fuente', 'macetero', 'gato', 'estrella', 'farol-papel', 'luna', 'jardinera', 'globo']];
const DENTRO = [[['tapete', 0, 1.6]], [['tapete', 0, 1.6], ['sillon', -1.9, 3.6, 1.2], ['mesita', -.4, 3]], [['tapete', 0, 1.6], ['sillon', -3.6, 3.4, 1.4], ['mesita', -2, 3.4], ['lampara', -4.6, 1.8], ['reloj'], ['estrella']], [['tapete', 0, 1.6], ['sillon', -3.6, 3.6, 1.4], ['mesita', -2, 3.6], ['hamaca', 3.9, 4.4, -.5], ['tocadiscos', -4.6, 1.2, 1.2], ['cuadro'], ['reloj'], ['estrella'], ['candil']], [['tapete', -.2, 1.6], ['sillon', -3.7, 3.6, 1.4], ['mesita', -2.2, 3.6], ['arbol', 4.6, 3.6], ['nook', -2.6, -4.4], ['globo-terraqueo', 2.7, -4.4], ['gato', -1, 5.4, .6], ['cuadro'], ['reloj'], ['luna'], ['candil'], ['estrella']]];
export function ejemplo(nivel) {
  const F = []; for (const id of FUERA[nivel - 1]) { const d = primera('fachada', nivel, objeto(id), F); if (d) F.push(nueva(id, d)); }
  const C = []; for (const [id, x, z, ry] of DENTRO[nivel - 1]) { const o = objeto(id); const d = x === undefined ? primera('club', nivel, o, C) : { ...acomoda(o, x, z, C), y: .035, ry: ry || 0 }; if (d && d.x !== undefined) C.push(nueva(id, d)); } return { fachada: F, club: C };
}
