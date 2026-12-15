// Ritmo · versión 2. Las notas bajan por tres carriles. Puedes tocarlas en la línea (exacto +3, bien +1)
// o tocarlas directo en el tablero antes de que lleguen (tomada +1). Ventanas más amplias que la v1,
// y tocar donde no hay nota ya no rompe la racha: solo la rompe una nota que se escapa.
import { azar } from '../../motor.js';
export const ID = 'ritmo', VERSION = 2;
export const ANCHO = 360, ALTO = 640, PASOS_POR_SEGUNDO = 60;
export const CARRILES = 3, PULSO = 30, INICIO = 150, PULSOS = 96, LLEGADA = 110, LINEA_Y = 560;
export const EXACTO = 5, VENTANA = 14, FRANJA = 40, RADIO = 44;
export const FRANJAS = ALTO / FRANJA;                       // 16 franjas de 40 px
export const FRANJA_LINEA = Math.floor(LINEA_Y / FRANJA);   // la de la línea
export const PASOS_MAX = INICIO + PULSOS * PULSO + 60;
export const VEL = (LINEA_Y + 30) / LLEGADA;               // px por paso
// Acción = carril (1..3) + 3 × franja (0..15): dónde tocaste el tablero.
export const accion = (carril, franja) => carril + CARRILES * franja;
export const ACCIONES = Array.from({ length: CARRILES * FRANJAS }, (_, k) => k + 1);
export const yNota = (n, paso) => LINEA_Y - (n.p - paso) * VEL;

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
  return { r, paso: 0, notas: partitura(r), i0: 0, puntos: 0, combo: 0, mejorCombo: 0, exactas: 0, bien: 0, tomadas: 0, fallos: 0, aviso: null, avisoPaso: -99, avisoC: 1, avisoY: LINEA_Y, toque: -1, toqueC: 0, fin: false, ultimo: null };
}

export const multiplicador = (combo) => Math.min(4, 1 + Math.floor(combo / 10));

export function avanzar(e, a) {
  if (e.fin) return;
  e.ultimo = null;
  while (e.i0 < e.notas.length && e.notas[e.i0].p + VENTANA < e.paso) e.i0 += 1;
  if (Number.isInteger(a) && a >= 1 && a <= CARRILES * FRANJAS) {
    const c = (a - 1) % CARRILES; const franja = Math.floor((a - 1) / CARRILES);
    const yToque = franja === FRANJA_LINEA ? LINEA_Y : franja * FRANJA + FRANJA / 2;
    e.toque = e.paso; e.toqueC = c;
    let mejor = null; let dMejor = 0;
    for (let k = e.i0; k < e.notas.length; k += 1) {
      const n = e.notas[k]; const y = yNota(n, e.paso);
      if (y < -40) break;
      if (n.j !== 0 || n.c !== c) continue;
      const enLinea = Math.abs(n.p - e.paso) <= VENTANA && Math.abs(yToque - LINEA_Y) <= RADIO;
      const d = Math.abs(y - yToque);
      if (!enLinea && d > RADIO) continue;
      const puntaje = enLinea ? Math.abs(n.p - e.paso) : 100 + d;
      if (!mejor || puntaje < dMejor) { mejor = n; dMejor = puntaje; }
    }
    if (mejor) {
      const m = multiplicador(e.combo);
      if (dMejor <= EXACTO) { mejor.j = 1; e.exactas += 1; e.puntos += 3 * m; e.ultimo = 'exacto'; }
      else if (dMejor <= VENTANA) { mejor.j = 2; e.bien += 1; e.puntos += m; e.ultimo = 'bien'; }
      else { mejor.j = 4; e.tomadas += 1; e.puntos += m; e.ultimo = 'tomada'; }
      e.combo += 1; e.mejorCombo = Math.max(e.mejorCombo, e.combo);
      e.avisoC = c; e.avisoY = Math.min(LINEA_Y, Math.max(40, Math.round(yNota(mejor, e.paso))));
    }
  }
  for (let k = e.i0; k < e.notas.length && e.notas[k].p + VENTANA < e.paso + 1; k += 1) {
    const n = e.notas[k];
    if (n.j === 0) { n.j = 3; e.fallos += 1; e.combo = 0; if (!e.ultimo) { e.ultimo = 'fallo'; e.avisoC = n.c; e.avisoY = LINEA_Y; } }
  }
  if (e.ultimo) { e.aviso = e.ultimo; e.avisoPaso = e.paso; }
  e.paso += 1;
  if (e.paso >= PASOS_MAX) e.fin = true;
}
