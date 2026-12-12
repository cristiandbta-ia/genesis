// Banda · ritmo cooperativo. Cuatro carriles repartidos entre los jugadores; la racha es de todos.
import { azar } from '../../juegos/motor.js';
export const ANCHO = 360, ALTO = 640, CARRILES = 4, PULSO = 28, INICIO = 150, PULSOS = 128, LLEGADA = 110, LINEA_Y = 560;
export const EXACTO = 5, VENTANA = 14, PASOS_MAX = INICIO + PULSOS * PULSO + 60;
export const ACCIONES = [1, 2, 3, 4];
export const carrilesDe = (j, n) => [0, 1, 2, 3].filter((c) => c % n === j);
export const controles = (j, n) => carrilesDe(j, n).map((c) => ({ etiqueta: String(c + 1), accion: c + 1, aria: `Carril ${c + 1}` }));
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
  return { r, n, paso: 0, notas, i0: 0, puntos: 0, combo: 0, mejorCombo: 0, aciertos: 0, fallos: 0, aviso: null, avisoPaso: -99, avisoC: 0, fin: false, ultimo: null };
}

export function avanzar(e, acciones) {
  if (e.fin) return;
  e.ultimo = null;
  while (e.i0 < e.notas.length && e.notas[e.i0].p + VENTANA < e.paso) e.i0 += 1;
  for (let j = 0; j < e.n; j += 1) {
    const a = acciones[j]; if (!a || !carrilesDe(j, e.n).includes(a - 1)) continue;
    let mejor = null;
    for (let k = e.i0; k < e.notas.length && e.notas[k].p <= e.paso + VENTANA; k += 1) {
      const nt = e.notas[k];
      if (nt.j === 0 && nt.c === a - 1 && Math.abs(nt.p - e.paso) <= VENTANA && (!mejor || Math.abs(nt.p - e.paso) < Math.abs(mejor.p - e.paso))) mejor = nt;
    }
    if (!mejor) continue;
    const m = multiplicador(e.combo); const exacto = Math.abs(mejor.p - e.paso) <= EXACTO;
    mejor.j = 1; e.puntos += (exacto ? 3 : 1) * m; e.combo += 1; e.aciertos += 1; e.mejorCombo = Math.max(e.mejorCombo, e.combo);
    e.ultimo = exacto ? 'exacto' : 'bien'; e.avisoC = a - 1;
  }
  for (let k = e.i0; k < e.notas.length && e.notas[k].p + VENTANA < e.paso + 1; k += 1) {
    const nt = e.notas[k]; if (nt.j === 0) { nt.j = 3; e.fallos += 1; e.combo = 0; if (!e.ultimo) { e.ultimo = 'fallo'; e.avisoC = nt.c; } }
  }
  if (e.ultimo) { e.aviso = e.ultimo; e.avisoPaso = e.paso; }
  e.paso += 1;
  if (e.paso >= PASOS_MAX) { e.fin = true; e.resultado = `La banda hizo ${e.puntos} puntos: ${e.aciertos} notas, mejor racha ${e.mejorCombo}.`; }
}
