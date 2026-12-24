// Tripulación 2 · la partida completa. Empieza dentro de La nave (vista desde arriba): cada quien camina entre los
// cuartos y mantiene USAR para operarlos (puente, radar, eléctrico, reactor, trajes, comedor).
// Cada cierto tiempo suena la ALERTA DE METEOROS: hay unos segundos para correr a la ARTILLERÍA. Ahí, USAR te pone
// en los cañones: la pantalla cambia a la vista de frente (frente.js) con tu mira, DISPARAR y MISIL.
// Cada artillero cuida su zona; si alguien se quedó en la nave, su zona queda sin defensa. Cuando termina la oleada,
// todos vuelven a la nave (o antes, con NAVE). Los golpes de la oleada le quitan casco a la nave y pueden
// incendiar cuartos; sin energía los cañones no disparan; con alguien en el puente la nave esquiva la mitad del daño.
// Determinista: todo sale de la semilla.
import * as N from '../nave/sim.js';
import * as F from './frente.js';

export const ANCHO = 360, ALTO = 640, PASOS_MAX = N.PASOS_MAX;
// Acciones: en la nave USAR / SOLTAR y CAMINAR + celda; en los cañones DISPARAR, ALTO, MISIL, NAVE y APUNTAR + celda.
export const USAR = 1, SOLTAR = 2, FUEGO = 11, ALTO_FUEGO = 12, MISIL = 13, VOLVER = 14, APUNTAR = 100, CAMINAR = 3000;
const CELDAS_FRENTE = F.COLS * F.FILAS; const CELDAS_NAVE = N.COLS * N.FILAS;
export const ACCIONES = [USAR, SOLTAR, FUEGO, ALTO_FUEGO, MISIL, VOLVER,
  ...Array.from({ length: CELDAS_FRENTE }, (_, k) => APUNTAR + k), ...Array.from({ length: CELDAS_NAVE }, (_, k) => CAMINAR + k)];
export const esMira = (a) => a >= APUNTAR;

// Tiempos (a 60 pasos por segundo).
export const PRIMERA_ALERTA = 720, ALERTA = 420, OLEADA = 1260, LIMPIEZA = 900, DANO = 1.2;
const calma = (oleada) => Math.max(1260, 2100 - oleada * 90);

export function crear(semilla, n) {
  const e = N.crear(semilla, n);
  e.sinMeteoros = true; e.f = F.crear((semilla * 7 + 13) >>> 0, n);
  e.f.casco = e.casco; e.f.cascoMax = e.cascoMax; e.f.cierre = true; e.f.sinAyuda = false;
  e.f.jug.forEach((p) => { p.fuera = true; });
  e.vista = Array.from({ length: n }, () => 'nave');
  e.fase = 'calma'; e.proxAlerta = PRIMERA_ALERTA; e.finAlerta = 0; e.finOleada = 0; e.oleada = 0; e.danoOleada = 0;
  e.urgente = urgente; e.queCuarto = queCuarto;
  return e;
}

export const enLinea = N.enLinea; // en línea se suaviza a los demás igual que en La nave
export const vista = (e, j) => (e.vista && e.vista[j]) || 'nave';
export const enCanones = (e) => e.vista.filter((v) => v === 'frente').length;

function entrar(e, j) {
  e.vista[j] = 'frente'; e.jug[j].usar = false;
  const p = e.f.jug[j]; p.fuera = false; p.fuego = false;
  e.eventos.push({ tipo: 'a-los-canones', j });
}
function salir(e, j) {
  e.vista[j] = 'nave'; const p = e.f.jug[j]; p.fuera = true; p.fuego = false;
}

export function avanzar(e, acciones) {
  if (e.fin) return;
  // Lo que pidió cada quien, según dónde está.
  const nave = acciones.map(() => 0); const frente = acciones.map(() => 0); const entran = []; const salen = [];
  for (let j = 0; j < e.n; j += 1) {
    const a = acciones[j]; if (!a) continue;
    if (vista(e, j) === 'nave') {
      if (a === USAR && e.jug[j].cuarto === 'artilleria' && e.fase !== 'calma') entran.push(j);
      else if (a === USAR || a === SOLTAR) nave[j] = a;
      else if (a >= CAMINAR && a < CAMINAR + CELDAS_NAVE) nave[j] = N.MIRA + (a - CAMINAR);
    } else if (a === VOLVER) salen.push(j);
    else if (a === FUEGO) frente[j] = F.FUEGO;
    else if (a === ALTO_FUEGO) frente[j] = F.ALTO_FUEGO;
    else if (a === MISIL) frente[j] = F.MISIL;
    else if (a >= APUNTAR && a < APUNTAR + CELDAS_FRENTE) frente[j] = F.MIRA + (a - APUNTAR);
  }
  // La nave: durante la alerta y la oleada no llegan otros eventos (fugas, gravedad).
  e.pausaEventos = e.fase !== 'calma';
  N.avanzar(e, nave);
  for (const j of entran) entrar(e, j);
  for (const j of salen) salir(e, j);
  // Los cañones: se mueven durante la alerta y la oleada. Sin energía no disparan.
  const f = e.f;
  if (e.fase !== 'calma') {
    if (e.energia <= 0) { for (let j = 0; j < e.n; j += 1) { if (frente[j] === F.FUEGO || frente[j] === F.MISIL) frente[j] = 0; f.jug[j].fuego = false; } }
    f.casco = e.casco; const desde = f.casco;
    F.avanzar(f, frente);
    const golpe = Math.max(0, desde - f.casco);
    if (golpe > 0) {
      const dano = golpe * DANO * (e.activos.piloto ? 0.5 : 1);
      e.casco -= dano; e.danoOleada += dano; e.golpe = 14;
      for (const ev of f.eventos) if (ev.tipo === 'impacto' && e.r() < 0.25) N.incendiar(e);
      if (e.activos.piloto) e.eventos.push({ tipo: 'esquiva' });
    }
    f.fin = false; f.casco = Math.max(0, e.casco); f.cascoMax = e.cascoMax;
  }
  // Las fases: calma → alerta → oleada → calma.
  if (e.fase === 'calma' && e.paso >= e.proxAlerta) {
    e.fase = 'alerta'; e.finAlerta = e.paso + ALERTA; e.eventos.push({ tipo: 'alerta' });
  } else if (e.fase === 'alerta' && e.paso >= e.finAlerta) {
    e.fase = 'oleada'; e.oleada += 1; e.danoOleada = 0; e.finOleada = e.paso + OLEADA + 120 * Math.min(5, e.oleada - 1);
    f.cierre = false; e.eventos.push({ tipo: 'oleada', n: e.oleada });
  } else if (e.fase === 'oleada' && e.paso >= e.finOleada) {
    f.cierre = true;
    if (!f.rocas.length || e.paso >= e.finOleada + LIMPIEZA) {
      f.rocas = []; f.misiles = [];
      for (let j = 0; j < e.n; j += 1) salir(e, j);
      e.fase = 'calma'; e.proxAlerta = e.paso + calma(e.oleada); e.casco = Math.min(e.cascoMax, e.casco + 4);
      e.eventos.push({ tipo: 'oleada-fin', n: e.oleada, dano: Math.round(e.danoOleada) });
    }
  }
  e.puntos = Math.floor(e.distancia / 20) + e.rotos * 5 + f.puntos;
  e.nivel = Math.max(e.nivel, e.oleada);
  e.ultimo = e.eventos.length ? e.eventos[e.eventos.length - 1].tipo : null;
  if (e.casco <= 0) { e.casco = 0; e.fin = true; }
}

// ---------- Controles ----------
export function controles(yo, n, v = 'nave') {
  if (v === 'frente') {
    return [
      { etiqueta: 'DISPARAR', accion: FUEGO, soltar: ALTO_FUEGO, principal: true, aria: 'Disparar el arma común (mantén presionado)', fila: 1, ancho: 2 },
      { etiqueta: 'MISIL', accion: MISIL, aria: 'Lanzar un misil a donde apunta tu mira', fila: 1 },
      { etiqueta: 'NAVE', accion: VOLVER, aria: 'Dejar los cañones y volver a la nave', fila: 1 },
    ];
  }
  return [{ etiqueta: 'USAR', accion: USAR, soltar: SOLTAR, principal: true, aria: 'Usar el cuarto donde estás (mantén presionado). En la artillería, durante una alerta, te pone en los cañones.', fila: 1 }];
}
export function apuntar(x, y, v = 'nave') {
  if (v === 'frente') return APUNTAR + (F.apuntar(x, y) - F.MIRA);
  return CAMINAR + (N.apuntar(x, y) - N.MIRA);
}
export function palancaDe(v = 'nave') {
  if (v === 'frente') return { ...F.palanca, mira: (e, j) => e.f && e.f.jug[j] && [e.f.jug[j].meta[0] / ANCHO, e.f.jug[j].meta[1] / ALTO] };
  return N.palanca;
}
export const palanca = N.palanca;
// La mira que se dibuja al instante (solo en los cañones).
export const miraDe = (e, j) => (vista(e, j) === 'frente' && e.f ? e.f.jug[j] : null);

// ---------- Lo que se ve en la nave ----------
const segundos = (pasos) => Math.max(0, Math.ceil(pasos / 60));
function urgente(e, j) {
  if (e.fase !== 'calma' && vista(e, j) === 'nave') return 'artilleria';
  return N.urgente(e, j);
}
function queCuarto(e, j, k) {
  if (k === 'artilleria') return e.fase === 'calma' ? 'Aquí te subes a los cañones cuando suene la alerta' : 'Mantén USAR para subir a los cañones';
  return '';
}

export function resumen(e, nombres) {
  const reloj = (pasos) => { const s = Math.floor(pasos / 60); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const lineas = [`La nave aguantó ${reloj(e.paso)} y ${e.oleada === 1 ? '1 oleada' : `${e.oleada} oleadas`} de meteoros.`, `${e.puntos} puntos en equipo · ${e.f.puntos} de la artillería · ${e.apagados} incendios apagados.`, ''];
  e.jug.forEach((p, j) => {
    const top = Object.entries(p.por).sort((a, b) => b[1] - a[1])[0];
    const partes = [`${e.f.jug[j].rotas} meteoros rotos`];
    if (top) partes.push(`más tiempo en ${N.NOMBRE_CORTO[top[0]]} (${Math.round(top[1] / 60)} s)`);
    if (p.apago) partes.push(`apagó ${p.apago} ${p.apago === 1 ? 'incendio' : 'incendios'}`);
    if (p.tapo) partes.push(`tapó ${p.tapo} ${p.tapo === 1 ? 'fuga' : 'fugas'}`);
    lineas.push(`${nombres[j] || `Jugador ${j + 1}`}: ${partes.join(', ')}.`);
  });
  return lineas.join('\n');
}

// ---------- Bot de práctica ----------
// En calma hace su puesto en la nave. Con la alerta corre a la artillería y se sube a los cañones; ahí cuida su zona
// como el bot de frente.js. Al terminar la oleada vuelve a la nave.
export function bot(e, j) {
  if (vista(e, j) === 'frente') {
    const a = F.bot(e.f, j);
    if (a === F.FUEGO) return FUEGO; if (a === F.ALTO_FUEGO) return ALTO_FUEGO; if (a === F.MISIL) return MISIL;
    if (a >= F.MIRA) return APUNTAR + (a - F.MIRA);
    return 0;
  }
  if (e.fase !== 'calma') {
    const p = e.jug[j];
    if (p.cuarto === 'artilleria') return (e.paso + j * 5) % 20 ? 0 : USAR; // tarda un poco en subirse
    const [ex, ey] = N.CUARTOS.artilleria.estacion;
    if (Math.abs(p.meta[0] - ex) > N.CELDA || Math.abs(p.meta[1] - ey) > N.CELDA) return (e.paso + j * 3) % 10 ? 0 : CAMINAR + (N.apuntar(ex / ANCHO, ey / ALTO) - N.MIRA);
    return 0;
  }
  const a = N.bot(e, j);
  if (a >= N.MIRA) return CAMINAR + (a - N.MIRA);
  return a;
}
