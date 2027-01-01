// Ritmo · versión 4. Novedades: nunca pide más de dos dedos (y con una larga sostenida llega una sola nota a la vez),
// las largas se tocan en cualquier parte de su carril o se toman con el dedo ya puesto, se pueden soltar un poco antes,
// y hay bono por racha (+25, +50 y +100 a las 25, 50 y 100 seguidas).
// Desde la versión 3: Sigue mientras aguantes: cada sección de 32 tiempos va más rápido y trae más notas.
// La barra de energía baja con cada nota que se escapa (cada vez más) y sube con los aciertos; en 0 se acaba.
// Desde la sección 16 la energía se gasta sola cada vez más rápido, así que la partida siempre termina.
// Notas normales: tócalas en la línea (exacto +3, bien +1) o directo en el tablero (tomada +1).
// Notas largas: tócalas en la línea y mantén presionado hasta el final (+1 cada medio tiempo y +3 al terminar).
// Monedas: tócalas donde las veas (+5). Estrella: acierta y activas ×2 por 10 s.
// Determinista: sin Math.random ni seno ni coseno; todo sale de la semilla.
import { azar } from '../motor.js';
export const ID = 'ritmo', VERSION = 4;
export const ANCHO = 360, ALTO = 640, PASOS_POR_SEGUNDO = 60, PASOS_MAX = 60 * 60 * 20;
export const CARRILES = 3, INICIO = 150, TIEMPOS = 32, LINEA_Y = 560;
export const EXACTO = 5, VENTANA = 14, FRANJA = 40, RADIO = 44, DOBLE_PASOS = 600;
export const JUNTAS = 4, SOLTAR_ANTES = 15, RACHAS = { 25: 25, 50: 50, 100: 100 };
export const FRANJAS = ALTO / FRANJA, FRANJA_LINEA = Math.floor(LINEA_Y / FRANJA);
// Acción: tocar = carril (1..3) + 3 × franja (0..15); soltar el carril = 49..51.
export const accion = (carril, franja) => carril + CARRILES * franja;
export const SOLTAR = CARRILES * FRANJAS;
export const soltar = (carril) => SOLTAR + carril;
export const ACCIONES = Array.from({ length: CARRILES * FRANJAS + CARRILES }, (_, k) => k + 1);
export const pulsoDe = (seccion) => Math.max(16, 30 - seccion);
export const llegada = (paso) => Math.max(76, 110 - Math.floor(paso / 900) * 2);  // las notas bajan más rápido con el tiempo
export const vel = (paso) => (LINEA_Y + 30) / llegada(paso);
export const yNota = (n, paso) => LINEA_Y - (n.p - paso) * vel(paso);
export const yFin = (n, paso) => LINEA_Y - (n.p + (n.dur || 0) - paso) * vel(paso);
export const castigo = (seccion) => Math.min(30, 10 + 2 * seccion);
export const DESGASTE = 15;
export const desgaste = (seccion) => Math.max(2, 40 - 2 * (seccion - DESGASTE + 1));

// Largas que siguen sostenidas en el paso p (empezaron antes y no han terminado), fuera del carril c.
const sostenidas = (e, p, c) => e.notas.filter((n) => n.tipo === 'larga' && n.c !== c && n.p <= p - JUNTAS && n.p + n.dur + SOLTAR_ANTES > p);
// ¿Cabe una nota en el carril c al paso p? Nunca más de dos dedos a la vez, y con una larga sostenida solo una nota más.
function cabe(e, p, c) {
  // El carril de una larga que sigue sonando está ocupado (también si viene de la sección anterior).
  if (e.notas.some((n) => n.tipo === 'larga' && n.c === c && n.p <= p && n.p + n.dur + SOLTAR_ANTES > p)) return false;
  const sost = sostenidas(e, p, c);
  const juntas = e.notas.filter((n) => n.tipo !== 'moneda' && n.c !== c && Math.abs(n.p - p) < JUNTAS);
  const carriles = new Set([c, ...sost.map((n) => n.c), ...juntas.map((n) => n.c)]);
  if (carriles.size > 2) return false;
  if (sost.length && juntas.length) return false;
  return true;
}

// Escribe la sección siguiente de la canción (más rápida y densa cada vez).
function componer(e) {
  const r = e.r; const s = e.seccion; const pulso = pulsoDe(s); const inicio = e.finSeccion;
  const ocupado = [0, 0, 0]; let previo = 1;
  const carril = (p) => {
    const libres = [0, 1, 2].filter((c) => ocupado[c] <= p && cabe(e, p, c));
    if (!libres.length) return -1;
    let c = libres[Math.floor(r() * libres.length)];
    if (c === previo && libres.length > 1 && r() < 0.5) c = libres[(libres.indexOf(c) + 1) % libres.length];
    previo = c; return c;
  };
  const densidad = Math.min(0.95, 0.68 + s * 0.04);
  const medios = Math.min(0.5, s * 0.08);
  const dobles = s >= 2 ? Math.min(0.3, (s - 1) * 0.05) : 0;
  const largas = s >= 1 ? Math.min(0.28, 0.1 + s * 0.03) : 0;
  const estrella = Math.floor(r() * TIEMPOS);
  for (let b = 0; b < TIEMPOS; b += 1) {
    const p = inicio + b * pulso;
    if (b === estrella) { const c = carril(p); if (c >= 0) { e.notas.push({ p, c, j: 0, tipo: 'estrella' }); ocupado[c] = p + 1; } continue; }
    if (r() < densidad) {
      const c = carril(p);
      if (c >= 0) {
        if (r() < largas) { const dur = pulso * (1 + Math.floor(r() * Math.min(3, 1 + s))); e.notas.push({ p, c, j: 0, tipo: 'larga', dur }); ocupado[c] = p + dur + pulso / 2; }
        else { e.notas.push({ p, c, j: 0, tipo: 'nota' }); ocupado[c] = p + 1; }
        if (r() < dobles) { const d = carril(p); if (d >= 0) { e.notas.push({ p, c: d, j: 0, tipo: 'nota' }); ocupado[d] = p + 1; } }
      }
    }
    if (r() < medios) { const q = p + Math.floor(pulso / 2); const c = carril(q); if (c >= 0) { e.notas.push({ p: q, c, j: 0, tipo: 'nota' }); ocupado[c] = q + 1; } }
    if (r() < 0.07) { const q = p + Math.floor(pulso / 2); const c = Math.floor(r() * CARRILES); if (!sostenidas(e, q, -1).length) e.notas.push({ p: q, c, j: 0, tipo: 'moneda' }); }
  }
  e.notas.sort((a, b) => a.p - b.p || a.c - b.c);
  e.finSeccion = inicio + TIEMPOS * pulso;
  e.secciones.push({ desde: inicio, pulso });
}

export function crear(semilla) {
  const e = {
    r: azar(semilla), paso: 0, notas: [], secciones: [], seccion: 0, finSeccion: INICIO, puntos: 0, combo: 0, mejorCombo: 0,
    exactas: 0, bien: 0, tomadas: 0, largas: 0, monedas: 0, fallos: 0, energia: 100, doble: 0, sosten: [null, null, null], dedos: [false, false, false], racha: null,
    aviso: null, avisoPaso: -99, avisoC: 1, avisoY: LINEA_Y, toque: -1, toqueC: 0, fin: false, ultimo: null,
  };
  componer(e); e.seccion = 0;
  return e;
}

export const multiplicador = (combo) => Math.min(4, 1 + Math.floor(combo / 10));
const sumar = (e, n) => { e.puntos += n * (e.doble > 0 ? 2 : 1); };
const avisar = (e, que, c, y) => { e.ultimo = que; e.avisoC = c; e.avisoY = Math.min(LINEA_Y, Math.max(40, Math.round(y))); };

function acertar(e, n, d) {
  const m = multiplicador(e.combo);
  if (n.tipo === 'larga') {
    // La cabeza de la larga vale más en la línea (exacto +3, bien +1); tomada en el tablero, +1. Después hay que mantener.
    if (d <= EXACTO) { e.exactas += 1; sumar(e, 3 * m); } else if (d <= VENTANA) { e.bien += 1; sumar(e, m); } else { e.tomadas += 1; sumar(e, m); }
    n.j = 5; e.sosten[n.c] = n; avisar(e, 'mantener', n.c, LINEA_Y);
  } else {
    if (d <= EXACTO) { n.j = 1; e.exactas += 1; sumar(e, 3 * m); avisar(e, 'exacto', n.c, yNota(n, e.paso)); }
    else if (d <= VENTANA) { n.j = 2; e.bien += 1; sumar(e, m); avisar(e, 'bien', n.c, yNota(n, e.paso)); }
    else { n.j = 4; e.tomadas += 1; sumar(e, m); avisar(e, 'tomada', n.c, yNota(n, e.paso)); }
    if (n.tipo === 'estrella') { e.doble = DOBLE_PASOS; e.ultimo = 'estrella'; }
  }
  e.combo += 1; e.mejorCombo = Math.max(e.mejorCombo, e.combo);
  // Racha: bono a las 25, 50 y 100 seguidas, y aviso cuando sube el multiplicador.
  if (RACHAS[e.combo]) { sumar(e, RACHAS[e.combo]); e.racha = { n: e.combo, bono: RACHAS[e.combo] * (e.doble > 0 ? 2 : 1), paso: e.paso }; }
  else if (e.combo % 10 === 0 && e.combo <= 30) e.racha = { n: e.combo, x: multiplicador(e.combo), paso: e.paso };
  e.energia = Math.min(100, e.energia + (d <= EXACTO ? 3 : 2));
}

function tocar(e, a) {
  const c = (a - 1) % CARRILES; const franja = Math.floor((a - 1) / CARRILES);
  const yToque = franja === FRANJA_LINEA ? LINEA_Y : franja * FRANJA + FRANJA / 2;
  e.toque = e.paso; e.toqueC = c; e.dedos[c] = true;
  let mejor = null; let dMejor = 0;
  for (const n of e.notas) {
    const y = yNota(n, e.paso);
    if (y < -40) break;
    if (n.j !== 0 || n.c !== c) continue;
    const enLinea = Math.abs(n.p - e.paso) <= VENTANA && Math.abs(yToque - LINEA_Y) <= RADIO;
    const d = Math.abs(y - yToque);
    if (!enLinea && d > RADIO) continue;
    const puntaje = n.tipo === 'moneda' ? (d <= RADIO || enLinea ? d : 999) : enLinea ? Math.abs(n.p - e.paso) : 100 + d;
    if (puntaje >= 999) continue;
    if (!mejor || puntaje < dMejor) { mejor = n; dMejor = puntaje; }
  }
  if (!mejor) return;
  if (mejor.tipo === 'moneda') { mejor.j = 1; e.monedas += 1; sumar(e, 5); avisar(e, 'moneda', c, yNota(mejor, e.paso)); return; }
  acertar(e, mejor, dMejor);
}

function largar(e, c) {
  e.dedos[c] = false;
  const n = e.sosten[c]; if (!n) return;
  e.sosten[c] = null;
  if (e.paso >= n.p + n.dur - SOLTAR_ANTES) { terminarLarga(e, n); return; }
  n.j = 7; e.combo = 0; e.energia -= 5; avisar(e, 'cortada', c, LINEA_Y);
}
function terminarLarga(e, n) { n.j = 6; e.largas += 1; sumar(e, 3 * multiplicador(e.combo)); e.sosten[n.c] = null; avisar(e, 'larga', n.c, LINEA_Y); }

export function avanzar(e, a) {
  if (e.fin) return;
  e.ultimo = null;
  // Escribir la sección siguiente antes de que llegue a la pantalla.
  if (e.finSeccion - e.paso < 400) componer(e);
  const sec = e.secciones.findLastIndex((x) => x.desde <= e.paso);
  if (sec > e.seccion) { e.seccion = sec; e.aviso = 'seccion'; e.avisoPaso = e.paso; }
  if (Number.isInteger(a) && a >= 1 && a <= SOLTAR) tocar(e, a);
  else if (Number.isInteger(a) && a > SOLTAR && a <= SOLTAR + CARRILES) largar(e, a - SOLTAR - 1);
  // Si ya tienes el dedo en el carril cuando la larga llega a la línea, cuenta como tomada a tiempo.
  for (const n of e.notas) {
    if (n.p > e.paso) break;
    if (n.p === e.paso && n.tipo === 'larga' && n.j === 0 && e.dedos[n.c] && !e.sosten[n.c]) acertar(e, n, VENTANA);
  }
  // Notas largas mantenidas: puntos mientras se sostienen y bono al terminar.
  for (let c = 0; c < CARRILES; c += 1) {
    const n = e.sosten[c]; if (!n) continue;
    if ((e.paso - n.p) % 15 === 0 && e.paso > n.p) sumar(e, multiplicador(e.combo));
    if (e.paso >= n.p + n.dur) terminarLarga(e, n);
  }
  // Las que se escapan: bajan la energía (cada sección castiga más) y rompen la racha.
  for (const n of e.notas) {
    if (n.p + VENTANA >= e.paso + 1) break;
    if (n.j !== 0) continue;
    if (n.tipo === 'moneda') { if (n.p + 40 < e.paso) n.j = 3; continue; }
    n.j = 3; e.fallos += 1; e.combo = 0; e.energia -= castigo(e.seccion);
    if (!e.ultimo) avisar(e, 'fallo', n.c, LINEA_Y);
  }
  e.notas = e.notas.filter((n) => !(n.j !== 0 && n.j !== 5 && n.p + (n.dur || 0) + 60 < e.paso));
  // Desde la sección 16 la energía también se gasta sola, cada vez más rápido: nadie aguanta para siempre.
  if (e.seccion >= DESGASTE && e.paso % desgaste(e.seccion) === 0) e.energia -= 1;
  if (e.doble > 0) e.doble -= 1;
  if (e.ultimo) { e.aviso = e.ultimo; e.avisoPaso = e.paso; }
  e.paso += 1;
  if (e.energia <= 0) { e.energia = 0; e.fin = true; }
  if (e.paso >= PASOS_MAX) e.fin = true;
}
