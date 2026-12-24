// Banda · ritmo en grupo. Cada quien tiene su propia pantalla de Ritmo con 4 carriles y las mismas reglas:
// notas que se tocan en la línea o directo, notas largas que se mantienen, monedas, estrella ×2 y energía.
// Todos tocan la misma canción (mismo pulso, cada vez más rápido) con su propia partitura y su instrumento.
// Arriba va el top en vivo: puntos, racha, ×2 y energía de cada quien. Si tu energía llega a 0 sales de la banda;
// la partida sigue mientras quede alguien tocando.
// Determinista: sin Math.random ni seno ni coseno; todo sale de la semilla.
import { azar } from '../../juegos/motor.js';
export const ANCHO = 360, ALTO = 640, CARRILES = 4, INICIO = 150, TIEMPOS = 32, LINEA_Y = 560, PASOS_MAX = 60 * 60 * 20;
export const EXACTO = 5, VENTANA = 14, FRANJA = 40, RADIO = 44, DOBLE_PASOS = 600, TOP = 86;
export const FRANJAS = ALTO / FRANJA, FRANJA_LINEA = Math.floor(LINEA_Y / FRANJA);
export const INSTRUMENTOS = ['koto', 'shaku', 'taiko', 'bajo'];
export const NOMBRE_INSTRUMENTO = { koto: 'Koto', shaku: 'Flauta', taiko: 'Tambores', bajo: 'Bajo' };
// Acción: tocar = carril (1..4) + 4 × franja (0..15) → 1..64; soltar el carril = 65..68.
export const accion = (carril, franja) => carril + CARRILES * franja;
export const SOLTAR = CARRILES * FRANJAS;
export const soltar = (carril) => SOLTAR + carril;
export const soltarDe = (a) => (a >= 1 && a <= SOLTAR ? soltar(((a - 1) % CARRILES) + 1) : 0);
export const ACCIONES = Array.from({ length: SOLTAR + CARRILES }, (_, k) => k + 1);
export const pulsoDe = (seccion) => Math.max(16, 30 - seccion);
export const llegada = (paso) => Math.max(76, 110 - Math.floor(paso / 900) * 2);
export const vel = (paso) => (LINEA_Y + 30) / llegada(paso);
export const yNota = (n, paso) => LINEA_Y - (n.p - paso) * vel(paso);
export const yFin = (n, paso) => LINEA_Y - (n.p + (n.dur || 0) - paso) * vel(paso);
export const castigo = (seccion) => Math.min(30, 10 + 2 * seccion);
export const DESGASTE = 15;
export const desgaste = (seccion) => Math.max(2, 40 - 2 * (seccion - DESGASTE + 1));
export const multiplicador = (combo) => Math.min(4, 1 + Math.floor(combo / 10));

// Botones: los 4 carriles, que se mantienen presionados para las notas largas.
export const controles = () => [0, 1, 2, 3].map((c) => ({ etiqueta: String(c + 1), accion: accion(c + 1, FRANJA_LINEA), soltar: soltar(c + 1), aria: `Carril ${c + 1}`, fila: 2 }));
// Tocar la pantalla: el carril y la altura que tocaste.
export const toque = (x, j, n, y = 0.875) => {
  const c = Math.min(CARRILES - 1, Math.max(0, Math.floor(x * CARRILES)));
  const f = Math.min(FRANJAS - 1, Math.max(0, Math.floor(y * FRANJAS)));
  return accion(c + 1, f);
};

function componer(e) {
  const r = e.r; const s = e.secciones.length; const pulso = pulsoDe(s); const inicio = e.finSeccion;
  const densidad = Math.min(0.95, 0.66 + s * 0.035);
  const medios = Math.min(0.45, s * 0.06);
  const dobles = s >= 2 ? Math.min(0.3, (s - 1) * 0.05) : 0;
  const largas = s >= 1 ? Math.min(0.26, 0.1 + s * 0.03) : 0;
  for (const p of e.jug) {
    if (p.fuera) continue;
    const ocupado = [0, 0, 0, 0];
    const nuevas = [];
    // Como en Ritmo: nunca más de dos dedos a la vez, y con una larga sostenida solo una nota más.
    const cabe = (t, c) => {
      const todas = p.notas.concat(nuevas);
      if (todas.some((n) => n.tipo === 'larga' && n.c === c && n.p <= t && n.p + n.dur + 15 > t)) return false;
      const sost = todas.filter((n) => n.tipo === 'larga' && n.c !== c && n.p <= t - 4 && n.p + n.dur + 15 > t);
      const juntas = todas.filter((n) => n.tipo !== 'moneda' && n.c !== c && Math.abs(n.p - t) < 4);
      return new Set([c, ...sost.map((n) => n.c), ...juntas.map((n) => n.c)]).size <= 2 && !(sost.length && juntas.length);
    };
    const carril = (t) => { const libres = [0, 1, 2, 3].filter((c) => ocupado[c] <= t && cabe(t, c)); return libres.length ? libres[Math.floor(r() * libres.length)] : -1; };
    const estrella = Math.floor(r() * TIEMPOS);
    for (let b = 0; b < TIEMPOS; b += 1) {
      const t = inicio + b * pulso;
      if (b === estrella) { const c = carril(t); if (c >= 0) { nuevas.push({ p: t, c, j: 0, tipo: 'estrella' }); ocupado[c] = t + 1; } continue; }
      if (r() < densidad) {
        const c = carril(t);
        if (c >= 0) {
          if (r() < largas) { const dur = pulso * (1 + Math.floor(r() * Math.min(3, 1 + s))); nuevas.push({ p: t, c, j: 0, tipo: 'larga', dur }); ocupado[c] = t + dur + pulso / 2; }
          else { nuevas.push({ p: t, c, j: 0, tipo: 'nota' }); ocupado[c] = t + 1; }
          if (r() < dobles) { const d = carril(t); if (d >= 0) { nuevas.push({ p: t + 1, c: d, j: 0, tipo: 'nota' }); ocupado[d] = t + 2; } }
        }
      }
      if (r() < medios) { const q = t + Math.floor(pulso / 2); const c = carril(q); if (c >= 0) { nuevas.push({ p: q, c, j: 0, tipo: 'nota' }); ocupado[c] = q + 1; } }
      if (r() < 0.06) nuevas.push({ p: t + Math.floor(pulso / 2), c: Math.floor(r() * CARRILES), j: 0, tipo: 'moneda' });
    }
    p.notas = p.notas.concat(nuevas).sort((a, b) => a.p - b.p || a.c - b.c);
  }
  e.finSeccion = inicio + TIEMPOS * pulso;
  e.secciones.push({ desde: inicio, pulso });
}

// En línea (comun/prediccion.js): en la copia que va adelante (e.previa) solo tocas tú; el top de los demás sale de la
// partida oficial, así nadie pierde energía por notas que aún no se sabe si tocó.
export const enLinea = { oficiales: (previa, oficial, yo) => previa.jug.map((_, j) => [previa.jug, j, oficial.jug[j]]).filter(([, j]) => j !== yo) };

export function crear(semilla, n) {
  const e = { r: azar(semilla), n, paso: 0, secciones: [], seccion: 0, finSeccion: INICIO, puntos: 0, fin: false, jug: [] };
  for (let j = 0; j < n; j += 1) {
    e.jug.push({
      instrumento: INSTRUMENTOS[j % 4], notas: [], puntos: 0, combo: 0, mejorCombo: 0, aciertos: 0, fallos: 0, largas: 0, monedas: 0,
      energia: 100, doble: 0, sosten: [null, null, null, null], fuera: false, salio: 0,
      ultimo: null, aviso: null, avisoPaso: -99, avisoC: 0, avisoY: LINEA_Y, toque: -99, toqueC: 0,
    });
  }
  componer(e);
  return e;
}

const sumar = (e, p, n) => { const v = n * (p.doble > 0 ? 2 : 1); p.puntos += v; e.puntos += v; };
const avisar = (p, que, c, y) => { p.ultimo = que; p.avisoC = c; p.avisoY = Math.min(LINEA_Y, Math.max(TOP + 20, Math.round(y))); };

function acertar(e, p, n, d) {
  const m = multiplicador(p.combo);
  if (n.tipo === 'larga') {
    if (d <= EXACTO) sumar(e, p, 3 * m); else sumar(e, p, m); // también tomada en el tablero
    n.j = 5; p.sosten[n.c] = n; avisar(p, 'mantener', n.c, LINEA_Y);
  } else {
    if (d <= EXACTO) { n.j = 1; sumar(e, p, 3 * m); avisar(p, 'exacto', n.c, yNota(n, e.paso)); }
    else if (d <= VENTANA) { n.j = 2; sumar(e, p, m); avisar(p, 'bien', n.c, yNota(n, e.paso)); }
    else { n.j = 4; sumar(e, p, m); avisar(p, 'tomada', n.c, yNota(n, e.paso)); }
    if (n.tipo === 'estrella') { p.doble = DOBLE_PASOS; p.ultimo = 'estrella'; }
  }
  p.combo += 1; p.aciertos += 1; p.mejorCombo = Math.max(p.mejorCombo, p.combo);
  p.energia = Math.min(100, p.energia + (d <= EXACTO ? 3 : 2));
}

function tocar(e, p, a) {
  const c = (a - 1) % CARRILES; const franja = Math.floor((a - 1) / CARRILES);
  const yToque = franja === FRANJA_LINEA ? LINEA_Y : franja * FRANJA + FRANJA / 2;
  p.toque = e.paso; p.toqueC = c;
  let mejor = null; let dMejor = 0;
  for (const n of p.notas) {
    const y = yNota(n, e.paso);
    if (y < -40) break;
    if (n.j !== 0 || n.c !== c) continue;
    const enLinea = Math.abs(n.p - e.paso) <= VENTANA && Math.abs(yToque - LINEA_Y) <= RADIO;
    const d = Math.abs(y - yToque);
    if (!enLinea && d > RADIO) continue;
    const puntaje = n.tipo === 'moneda' ? d : enLinea ? Math.abs(n.p - e.paso) : 100 + d;
    if (!mejor || puntaje < dMejor) { mejor = n; dMejor = puntaje; }
  }
  if (!mejor) return;
  if (mejor.tipo === 'moneda') { mejor.j = 1; p.monedas += 1; sumar(e, p, 5); avisar(p, 'moneda', c, yNota(mejor, e.paso)); return; }
  acertar(e, p, mejor, dMejor);
}

function terminarLarga(e, p, n) { n.j = 6; p.largas += 1; sumar(e, p, 3 * multiplicador(p.combo)); p.sosten[n.c] = null; avisar(p, 'larga', n.c, LINEA_Y); }
function largar(e, p, c) {
  const n = p.sosten[c]; if (!n) return;
  p.sosten[c] = null;
  if (e.paso >= n.p + n.dur - 15) { terminarLarga(e, p, n); return; }
  n.j = 7; p.combo = 0; p.energia -= 5; avisar(p, 'cortada', c, LINEA_Y);
}

export function avanzar(e, acciones) {
  if (e.fin) return;
  if (e.finSeccion - e.paso < 400) componer(e);
  const sec = e.secciones.findLastIndex((x) => x.desde <= e.paso);
  const nueva = sec > e.seccion; if (nueva) e.seccion = sec;
  for (let j = 0; j < e.n; j += 1) {
    const p = e.jug[j]; p.ultimo = null;
    if (p.fuera) continue;
    if (e.previa && j !== e.previa - 1) { e.duda = true; continue; }
    if (nueva) { p.aviso = 'seccion'; p.avisoPaso = e.paso; }
    const a = acciones[j];
    if (Number.isInteger(a) && a >= 1 && a <= SOLTAR) tocar(e, p, a);
    else if (Number.isInteger(a) && a > SOLTAR && a <= SOLTAR + CARRILES) largar(e, p, a - SOLTAR - 1);
    for (let c = 0; c < CARRILES; c += 1) {
      const n = p.sosten[c]; if (!n) continue;
      if ((e.paso - n.p) % 15 === 0 && e.paso > n.p) sumar(e, p, multiplicador(p.combo));
      if (e.paso >= n.p + n.dur) terminarLarga(e, p, n);
    }
    for (const n of p.notas) {
      if (n.p + VENTANA >= e.paso + 1) break;
      if (n.j !== 0) continue;
      if (n.tipo === 'moneda') { if (n.p + 40 < e.paso) n.j = 3; continue; }
      n.j = 3; p.fallos += 1; p.combo = 0; p.energia -= castigo(e.seccion);
      if (!p.ultimo) avisar(p, 'fallo', n.c, LINEA_Y);
    }
    p.notas = p.notas.filter((n) => !(n.j !== 0 && n.j !== 5 && n.p + (n.dur || 0) + 60 < e.paso));
    if (e.seccion >= DESGASTE && e.paso % desgaste(e.seccion) === 0) p.energia -= 1;
    if (p.doble > 0) p.doble -= 1;
    if (p.energia <= 0) { p.energia = 0; p.fuera = true; p.salio = e.paso; p.sosten = [null, null, null, null]; p.notas = []; p.ultimo = 'fuera'; }
    if (p.ultimo) { p.aviso = p.ultimo; p.avisoPaso = e.paso; }
  }
  e.paso += 1;
  if (e.jug.every((p) => p.fuera) || e.paso >= PASOS_MAX) {
    e.fin = true;
    const orden = ranking(e);
    e.resultado = `${orden.map((j, k) => `${k + 1}º J${j + 1} ${e.jug[j].puntos}`).join(' · ')}. La banda llegó a la sección ${e.seccion + 1} con ${e.puntos} puntos.`;
  }
}

// Orden del top: más puntos primero; en empate, quien sigue tocando o aguantó más.
const aguante = (p) => (p.fuera ? p.salio : 1e9);
export const ranking = (e) => e.jug.map((_, j) => j).sort((a, b) => e.jug[b].puntos - e.jug[a].puntos || aguante(e.jug[b]) - aguante(e.jug[a]) || a - b);

// Texto del final con los nombres de la sala: tu lugar primero, luego el top completo.
export function resumen(e, nombres, yo) {
  const orden = ranking(e); const lugar = orden.indexOf(yo) + 1; const p = e.jug[yo];
  const top = orden.map((j, k) => `${k + 1}º ${nombres[j] || `Jugador ${j + 1}`} ${e.jug[j].puntos}`).join(' · ');
  return `Quedaste ${lugar}º con ${p.puntos} puntos y una racha de ${p.mejorCombo}. ${top}. La banda llegó a la sección ${e.seccion + 1}.`;
}

// Bot de práctica: toca a tiempo casi siempre, a veces se le escapa una.
export function bot(e, j) {
  const p = e.jug[j]; if (p.fuera) return 0;
  const s = p.sosten.findIndex((x) => x && e.paso >= x.p + x.dur - 2);
  if (s >= 0) return soltar(s + 1);
  const n = p.notas.find((x) => x.j === 0 && x.tipo !== 'moneda' && x.p - e.paso <= 1 && x.p - e.paso >= -2);
  if (!n || (n.p * 7 + n.c * 13 + j * 5) % Math.max(4, 12 - e.seccion) === 0) return 0;
  return accion(n.c + 1, FRANJA_LINEA);
}
