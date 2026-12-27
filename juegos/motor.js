// Genesis · motor común de las máquinas. Lo usan el navegador (jugar y repetir)
// y el servidor (validar). Reglas para que la repetición sea idéntica:
// - todo azar sale de azar(semilla); nada de Math.random ni de la hora dentro de una simulación;
// - solo sumas, restas, multiplicaciones, divisiones y Math.floor/min/max/abs (sin seno ni coseno);
// - una acción como máximo por paso, guardada como [paso, accion].
export function azar(semilla) {
  let s = (semilla >>> 0) || 1;
  const r = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  r.copia = () => azar(s); // otro azar que sigue desde el mismo punto (para copiar una partida a medias)
  return r;
}

// entradas: [[paso, accion], ...] con pasos estrictamente crecientes y acciones permitidas por el juego.
export function entradasValidas(entradas, sim) {
  if (!Array.isArray(entradas) || entradas.length > sim.PASOS_MAX) return false;
  let previo = -1;
  for (const x of entradas) {
    if (!Array.isArray(x) || x.length !== 2) return false;
    const [p, a] = x;
    if (!Number.isInteger(p) || p <= previo || p < 0 || p >= sim.PASOS_MAX) return false;
    if (!sim.ACCIONES.includes(a)) return false;
    previo = p;
  }
  return true;
}

export function simular(sim, semilla, entradas, hastaPaso = Infinity) {
  const e = sim.crear(semilla);
  let i = 0;
  while (!e.fin && e.paso < hastaPaso) {
    let a = 0;
    if (i < entradas.length && entradas[i][0] === e.paso) { a = entradas[i][1]; i += 1; }
    sim.avanzar(e, a);
  }
  return e;
}

// Foto del estado sin la función de azar: sirve para comparar partida y repetición cuadro a cuadro.
export const foto = (e) => JSON.stringify(e, (k, v) => (k === 'r' ? undefined : v));
