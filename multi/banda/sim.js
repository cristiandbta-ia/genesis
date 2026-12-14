// Banda · ritmo cooperativo. Cuatro carriles repartidos entre los jugadores; la racha es de todos.
// Igual que Ritmo: ventanas amplias, el aviso sale en el carril tocado y las notas se pueden tocar
// directo en el tablero mientras bajan (tomada +1). Tocar donde no hay nota no rompe la racha.
import { azar } from '../../juegos/motor.js';
export const ANCHO = 360, ALTO = 640, CARRILES = 4, PULSO = 28, INICIO = 150, PULSOS = 128, LLEGADA = 110, LINEA_Y = 560;
export const EXACTO = 5, VENTANA = 14, FRANJA = 40, RADIO = 44, PASOS_MAX = INICIO + PULSOS * PULSO + 60;
export const FRANJAS = ALTO / FRANJA, FRANJA_LINEA = Math.floor(LINEA_Y / FRANJA);
export const VEL = (LINEA_Y + 30) / LLEGADA;
// Acción = carril (1..4) + 4 × franja (0..15): dónde tocaste el tablero.
export const accion = (carril, franja) => carril + CARRILES * franja;
export const ACCIONES = Array.from({ length: CARRILES * FRANJAS }, (_, k) => k + 1);
export const yNota = (n, paso) => LINEA_Y - (n.p - paso) * VEL;
export const carrilesDe = (j, n) => [0, 1, 2, 3].filter((c) => c % n === j);
export const controles = (j, n) => carrilesDe(j, n).map((c) => ({ etiqueta: String(c + 1), accion: accion(c + 1, FRANJA_LINEA), aria: `Carril ${c + 1}` }));
// Tocar la pantalla: el carril y la altura que tocaste, si el carril es tuyo.
export const toque = (x, j, n, y = 0.875) => {
  const c = Math.min(CARRILES - 1, Math.max(0, Math.floor(x * CARRILES)));
  const f = Math.min(FRANJAS - 1, Math.max(0, Math.floor(y * FRANJAS)));
  return carrilesDe(j, n).includes(c) ? accion(c + 1, f) : 0;
};
export const multiplicador = (combo) => Math.min(4, 1 + Math.floor(combo / 12));

export function crear(semilla, n) {
  const r = azar(semilla); const notas = [];
  for (let b = 0; b < PULSOS; b += 1) {
    const fase = Math.floor(b / 32); const p = INICIO + b * PULSO;
    if (r() < [0.7, 0.8, 0.88, 0.95][fase]) notas.push({ p, c: Math.floor(r() * CARRILES), j: 0 });
    if (fase >= 2 && r() < 0.3) { const c = Math.floor(r() * CARRILES); if (!notas.some((x) => x.p === p && x.c === c)) notas.push({ p, c, j: 0 }); }
    if (fase >= 1 && r() < [0, 0.2, 0.3, 0.4][fase]) notas.push({ p: p + PULSO / 2, c: Math.floor(r() * CARRILES), j: 0 });
  }
  notas.sort((a, b) => a.p - b.p || a.c - b.c);
  return { r, n, paso: 0, notas, i0: 0, puntos: 0, combo: 0, mejorCombo: 0, aciertos: 0, fallos: 0, aviso: null, avisoPaso: -99, avisoC: 0, avisoY: LINEA_Y, toques: [-99, -99, -99, -99], fin: false, ultimo: null };
}

function tocar(e, a) {
  const c = (a - 1) % CARRILES; const franja = Math.floor((a - 1) / CARRILES);
  const yToque = franja === FRANJA_LINEA ? LINEA_Y : franja * FRANJA + FRANJA / 2;
  e.toques[c] = e.paso;
  let mejor = null; let dMejor = 0;
  for (let k = e.i0; k < e.notas.length; k += 1) {
    const nt = e.notas[k]; const y = yNota(nt, e.paso);
    if (y < -40) break;
    if (nt.j !== 0 || nt.c !== c) continue;
    const enLinea = Math.abs(nt.p - e.paso) <= VENTANA && Math.abs(yToque - LINEA_Y) <= RADIO;
    const d = Math.abs(y - yToque);
    if (!enLinea && d > RADIO) continue;
    const puntaje = enLinea ? Math.abs(nt.p - e.paso) : 100 + d;
    if (!mejor || puntaje < dMejor) { mejor = nt; dMejor = puntaje; }
  }
  if (!mejor) return;
  const m = multiplicador(e.combo);
  if (dMejor <= EXACTO) { mejor.j = 1; e.puntos += 3 * m; e.ultimo = 'exacto'; }
  else if (dMejor <= VENTANA) { mejor.j = 1; e.puntos += m; e.ultimo = 'bien'; }
  else { mejor.j = 4; e.puntos += m; e.ultimo = 'tomada'; }
  e.combo += 1; e.aciertos += 1; e.mejorCombo = Math.max(e.mejorCombo, e.combo);
  e.avisoC = c; e.avisoY = Math.min(LINEA_Y, Math.max(40, Math.round(yNota(mejor, e.paso))));
}

export function avanzar(e, acciones) {
  if (e.fin) return;
  e.ultimo = null;
  while (e.i0 < e.notas.length && e.notas[e.i0].p + VENTANA < e.paso) e.i0 += 1;
  for (let j = 0; j < e.n; j += 1) {
    const a = acciones[j];
    if (!Number.isInteger(a) || a < 1 || a > CARRILES * FRANJAS || !carrilesDe(j, e.n).includes((a - 1) % CARRILES)) continue;
    tocar(e, a);
  }
  for (let k = e.i0; k < e.notas.length && e.notas[k].p + VENTANA < e.paso + 1; k += 1) {
    const nt = e.notas[k]; if (nt.j === 0) { nt.j = 3; e.fallos += 1; e.combo = 0; if (!e.ultimo) { e.ultimo = 'fallo'; e.avisoC = nt.c; e.avisoY = LINEA_Y; } }
  }
  if (e.ultimo) { e.aviso = e.ultimo; e.avisoPaso = e.paso; }
  e.paso += 1;
  if (e.paso >= PASOS_MAX) { e.fin = true; e.resultado = `La banda hizo ${e.puntos} puntos: ${e.aciertos} notas, mejor racha ${e.mejorCombo}.`; }
}
