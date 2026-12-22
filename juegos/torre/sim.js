// Torre · apilar. Toca para soltar el bloque que se mueve; lo que sobra se cae.
import { azar } from '../motor.js';
// Versión 2: el toque se revisa antes de mover el bloque, así se corta justo donde lo ves (la v1 lo cortaba un paso después).
export const ID = 'torre', VERSION = 2, ACCIONES = [1];
export const ANCHO = 360, ALTO = 640, PASOS_POR_SEGUNDO = 60, PASOS_MAX = 60 * 90;
export const BASE_W = 200, ALTO_PISO = 26, EXACTO = 4;

export function crear(semilla) {
  const r = azar(semilla);
  const x0 = 80;
  return { r, paso: 0, pisos: [{ x: x0, w: BASE_W }], mov: { x: 0, w: BASE_W, dir: 1 }, vel: 2.4, puntos: 0, combo: 0, exactos: 0, corte: null, fin: false, ultimo: null };
}

function siguiente(e) {
  const n = e.pisos.length; const top = e.pisos[n - 1];
  // El lado de salida lo decide el azar para que cada torre sea distinta.
  const izq = e.r() < 0.5;
  e.mov = { x: izq ? 0 : ANCHO - top.w, w: top.w, dir: izq ? 1 : -1 };
  e.vel = Math.min(7.5, 2.4 + (n - 1) * 0.14);
}

export function avanzar(e, a) {
  if (e.fin) return;
  e.ultimo = null;
  const m = e.mov;
  if (a === 1) {
    const top = e.pisos[e.pisos.length - 1];
    const izq = Math.max(m.x, top.x), der = Math.min(m.x + m.w, top.x + top.w);
    const sobra = der - izq;
    if (sobra <= 0) {
      e.fin = true; e.ultimo = 'caida'; e.corte = { x: m.x, w: m.w, piso: e.pisos.length, paso: e.paso };
    } else if (Math.abs(m.x - top.x) <= EXACTO) {
      e.combo += 1; e.exactos += 1; e.puntos += 3; e.ultimo = 'exacto';
      let w = top.w, x = top.x;
      if (e.combo >= 3) { w = Math.min(BASE_W, top.w + 8); x = Math.max(0, Math.min(ANCHO - w, top.x - 4)); }
      e.pisos.push({ x, w }); e.corte = null;
      siguiente(e);
    } else {
      e.combo = 0; e.puntos += 1; e.ultimo = 'piso';
      e.corte = m.x < top.x ? { x: m.x, w: top.x - m.x, piso: e.pisos.length, paso: e.paso } : { x: der, w: m.x + m.w - der, piso: e.pisos.length, paso: e.paso };
      e.pisos.push({ x: izq, w: sobra });
      siguiente(e);
    }
  } else {
    m.x += e.vel * m.dir;
    if (m.x <= 0) { m.x = 0; m.dir = 1; }
    if (m.x >= ANCHO - m.w) { m.x = ANCHO - m.w; m.dir = -1; }
  }
  e.paso += 1;
  if (e.paso >= PASOS_MAX) e.fin = true;
}
