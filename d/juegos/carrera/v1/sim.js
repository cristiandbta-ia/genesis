// Fichas · simulación determinista. La usan el navegador (jugar y repetir)
// y el servidor (validar el reto). Mismo código = mismo resultado.
export const ANCHO = 360, ALTO = 640, CARRILES = 5, PASOS_POR_SEGUNDO = 60;
export const PASOS_MAX = PASOS_POR_SEGUNDO * 90; // 90 s como máximo
export const LINEA_Y = 580;
export const ID = 'fichas', ACCIONES = [-1, 1];

export function azar(semilla) {
  let s = (semilla >>> 0) || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

export function crear(semilla) {
  return { r: azar(semilla), paso: 0, carril: 2, vidas: 3, puntos: 0, objs: [], fin: false, ultimo: null };
}

export function avanzar(e, dir) {
  if (e.fin) return;
  e.ultimo = null;
  if (dir === -1 || dir === 1) e.carril = Math.max(0, Math.min(CARRILES - 1, e.carril + dir));
  const vel = 2.2 + e.paso / 1800;
  const cada = Math.max(16, 46 - Math.floor(e.paso / 300) * 3);
  if (e.paso % cada === 0) {
    const c = Math.floor(e.r() * CARRILES);
    const t = e.r();
    const tipo = t < 0.6 ? 'ficha' : t < 0.68 ? 'estrella' : 'piedra';
    e.objs.push({ c, y: -20, tipo, tomado: false });
  }
  for (const o of e.objs) o.y += vel * (o.tipo === 'piedra' ? 1.15 : 1);
  for (const o of e.objs) {
    if (!o.tomado && o.c === e.carril && o.y >= LINEA_Y - 22 && o.y <= LINEA_Y + 22) {
      o.tomado = true;
      if (o.tipo === 'ficha') e.puntos += 1;
      else if (o.tipo === 'estrella') e.puntos += 5;
      else e.vidas -= 1;
      e.ultimo = o.tipo;
    }
  }
  e.objs = e.objs.filter((o) => !o.tomado && o.y < ALTO + 30);
  e.paso += 1;
  if (e.vidas <= 0 || e.paso >= PASOS_MAX) e.fin = true;
}

// entradas: [[paso, dir], ...] con pasos estrictamente crecientes y dir = -1 o 1
export function entradasValidas(entradas) {
  if (!Array.isArray(entradas) || entradas.length > PASOS_MAX) return false;
  let previo = -1;
  for (const x of entradas) {
    if (!Array.isArray(x) || x.length !== 2) return false;
    const [p, d] = x;
    if (!Number.isInteger(p) || p <= previo || p < 0 || p >= PASOS_MAX) return false;
    if (d !== -1 && d !== 1) return false;
    previo = p;
  }
  return true;
}

export function simular(semilla, entradas, hastaPaso = Infinity) {
  const e = crear(semilla);
  let i = 0;
  while (!e.fin && e.paso < hastaPaso) {
    let dir = 0;
    if (i < entradas.length && entradas[i][0] === e.paso) { dir = entradas[i][1]; i += 1; }
    avanzar(e, dir);
  }
  return e;
}
