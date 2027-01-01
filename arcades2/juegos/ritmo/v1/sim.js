// Ritmo · toca el carril cuando la nota cruce la línea. Canción de unos 50 s a 120 pulsos por minuto.
import { azar } from '../../motor.js';
export const ID = 'ritmo', ACCIONES = [1, 2, 3];
export const ANCHO = 360, ALTO = 640, PASOS_POR_SEGUNDO = 60;
export const CARRILES = 3, PULSO = 30, INICIO = 120, PULSOS = 96, LLEGADA = 72, LINEA_Y = 560;
export const EXACTO = 3, VENTANA = 9;
export const PASOS_MAX = INICIO + PULSOS * PULSO + 60;

function partitura(r) {
  const notas = []; let previo = 1;
  const poner = (p, c) => notas.push({ p, c, j: 0 });
  const carril = () => { let c = Math.floor(r() * CARRILES); if (c === previo && r() < 0.5) c = (c + 1 + Math.floor(r() * 2)) % CARRILES; previo = c; return c; };
  for (let b = 0; b < PULSOS; b += 1) {
    const fase = Math.floor(b / 32); const p = INICIO + b * PULSO;
    if (r() < [0.7, 0.82, 0.9][fase]) {
      const c = carril(); poner(p, c);
      if (fase === 2 && r() < 0.12) poner(p, (c + 1 + Math.floor(r() * 2)) % CARRILES);
    }
    if (fase > 0 && r() < [0, 0.28, 0.45][fase]) poner(p + PULSO / 2, carril());
  }
  notas.sort((a, b) => a.p - b.p || a.c - b.c);
  return notas;
}

export function crear(semilla) {
  const r = azar(semilla);
  return { r, paso: 0, notas: partitura(r), i0: 0, puntos: 0, combo: 0, mejorCombo: 0, exactas: 0, bien: 0, fallos: 0, aviso: null, avisoPaso: -99, fin: false, ultimo: null };
}

export const multiplicador = (combo) => Math.min(4, 1 + Math.floor(combo / 10));

export function avanzar(e, a) {
  if (e.fin) return;
  e.ultimo = null;
  while (e.i0 < e.notas.length && e.notas[e.i0].p + VENTANA < e.paso) e.i0 += 1;
  if (a >= 1 && a <= CARRILES) {
    const c = a - 1; let mejor = null;
    for (let k = e.i0; k < e.notas.length && e.notas[k].p <= e.paso + VENTANA; k += 1) {
      const n = e.notas[k];
      if (n.j === 0 && n.c === c && Math.abs(n.p - e.paso) <= VENTANA && (!mejor || Math.abs(n.p - e.paso) < Math.abs(mejor.p - e.paso))) mejor = n;
    }
    if (mejor) {
      const m = multiplicador(e.combo);
      if (Math.abs(mejor.p - e.paso) <= EXACTO) { mejor.j = 1; e.exactas += 1; e.puntos += 3 * m; e.ultimo = 'exacto'; }
      else { mejor.j = 2; e.bien += 1; e.puntos += m; e.ultimo = 'bien'; }
      e.combo += 1; e.mejorCombo = Math.max(e.mejorCombo, e.combo);
    } else { e.combo = 0; e.ultimo = 'vacio'; }
  }
  for (let k = e.i0; k < e.notas.length && e.notas[k].p + VENTANA < e.paso + 1; k += 1) {
    const n = e.notas[k];
    if (n.j === 0) { n.j = 3; e.fallos += 1; e.combo = 0; if (!e.ultimo) e.ultimo = 'fallo'; }
  }
  if (e.ultimo) { e.aviso = e.ultimo; e.avisoPaso = e.paso; }
  e.paso += 1;
  if (e.paso >= PASOS_MAX) e.fin = true;
}
