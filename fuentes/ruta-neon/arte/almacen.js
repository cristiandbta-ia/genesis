// Persever Z · almacén de dibujos. Forjar autos y edificios toma tiempo: se hace aparte (en otro hilo) mientras ves la portada y los menús,
// y el juego pide aquí lo que ya está listo. Si algo falta, usa lo más parecido: la carrera nunca se detiene a dibujar.
import * as M from './marco.js';
import { familia, claveCosa, deTamano, COSAS } from './cosas.js';
import { spriteAuto, CARROCERIAS } from './autos.js';
import { hacerCapa, recibirCapa } from './cielos.js';
import { azarFijo } from './marco.js';
import { fabricar } from '../sintes.js';

const LISTO = new Map(), PIDIENDO = new Set(); // clave → sprite o familia de tamaños
let cola = [], hilo = null, enviados = 0, sincrono = false; const ENVIAR = 2;
export const enSincronia = (v) => { sincrono = v; };

// Un trabajo: { k: clave, t: 'auto' | 'cosa' | 'capa' | 'son', … }
export function hacer(j) {
  if (j.t === 'auto') return spriteAuto(j.id, j.g, j.a, { cabeceo: j.c === undefined ? 13 : j.c, alabeo: j.al || 0, exacto: true });
  if (j.t === 'cosa') return familia(j.tipo, j.v, j.esp);
  if (j.t === 'son') return { d: fabricar(j.n, j.m, j.sr) }; // una nota de un instrumento (sintes.js)
  return hacerCapa(j.n, j.S);
}
const guardar = (j, r) => { if (j.t === 'capa') recibirCapa(j.n, j.S, r); LISTO.set(j.k, r); PIDIENDO.delete(j.k); };
export const listo = (k) => LISTO.get(k);
export const pendientes = () => cola.length + enviados;

function arrancar() {
  if (hilo !== null) return; hilo = false;
  if (typeof Worker === 'undefined' || typeof document === 'undefined') return;
  try {
    const w = new Worker(new URL('/juegos/ruta-neon/obrero.js', location.href), { type: 'module' }); hilo = w; const espera = [];
    w.onmessage = (ev) => { enviados -= 1; const j = espera.shift(); guardar(j, ev.data || hacer(j)); surtir(); };
    w.onerror = (ev) => { if (ev.preventDefault) ev.preventDefault(); hilo = false; cola = [...espera.splice(0), ...cola]; enviados = 0; }; // si el teléfono no puede, se hace por ratos en el hilo principal
    w.pedir = (j) => { espera.push(j); w.postMessage(j); };
  } catch (_) { hilo = false; }
}
function surtir() { while (hilo && enviados < ENVIAR && cola.length) { const j = cola.shift(); enviados += 1; hilo.pedir(j); } }
// Pide trabajos. urgente: van primero en la fila.
export function pedir(lista, urgente = false) {
  arrancar(); const n = [];
  for (const j of lista) { if (LISTO.has(j.k)) continue; if (sincrono) { guardar(j, hacer(j)); continue; } if (PIDIENDO.has(j.k)) { if (urgente) { const i = cola.findIndex((q) => q.k === j.k); if (i >= 0) { cola.splice(i, 1); n.push(j); } } continue; } PIDIENDO.add(j.k); n.push(j); }
  cola = urgente ? [...n, ...cola] : [...cola, ...n]; surtir();
}
// Sin hilo aparte: hace trabajos un rato por cuadro.
export function trabajar(ms) {
  if (hilo || !cola.length) return; const fin = performance.now() + ms; do { const j = cola.shift(); guardar(j, hacer(j)); } while (cola.length && performance.now() < fin);
}

// ---------- autos: tamaños maestros forjados y tamaños intermedios sacados de ellos
const MAESTROS = [12, 19, 30, 47, 75, 112, 146, 190], GIROS = [[0, 15], [0, 10, 20], [0, 7.5, 15, 22.5], [0, 5, 10, 15, 20, 27.5], [0, 5, 10, 15, 20, 27.5, 35], [0, 5, 10, 15, 20, 27.5, 35], [0, 5, 10, 15, 20, 25, 32, 40], [0, 5, 10, 15, 20, 25, 32, 40]], DIRECTO = 96; // de este ancho en adelante se escala directo del maestro: pasa rápido y no vale la pena afinarlo
const claveAuto = (id, m, g) => `A|${id}|${m}|${g}`, trabajoAuto = (id, m, g) => ({ k: claveAuto(id, m, g), t: 'auto', id, g, a: MAESTROS[m] });
const PESO = new Float32Array(192).fill(1); for (const c of [29, 30, 31, 32]) PESO[c] = 2.4; PESO[45] = 0.7;
const INTER = new Map(); let gasto = 0;
export const nuevoCuadro = () => { gasto = 0; };
const cercano = (l, g) => { let b = 0; for (let i = 1; i < l.length; i += 1) if (Math.abs(l[i] - g) < Math.abs(l[b] - g)) b = i; return b; };
// El mejor dibujo disponible de un auto: { s, e: escala, espejo }
const SAL = { s: null, e: 1, espejo: false };
export function auto(id, giro, ancho) {
  const g = Math.abs(giro); SAL.espejo = giro < 0; let m = 0; while (m < MAESTROS.length - 1 && MAESTROS[m] < ancho * 0.97) m += 1;
  let s = null, M0 = 0, G0 = 0;
  for (let q = 0; q < MAESTROS.length && !s; q += 1) { const mm = q === 0 ? m : m + q < MAESTROS.length ? m + q : m - (q - (MAESTROS.length - 1 - m)); if (mm < 0) continue; const l = GIROS[mm], i = cercano(l, g); for (const d of [0, -1, 1, -2, 2, -3, 3]) { const G = l[i + d]; if (G === undefined) continue; if (sincrono && !LISTO.has(claveAuto(id, mm, G))) guardar(trabajoAuto(id, mm, G), hacer(trabajoAuto(id, mm, G))); s = LISTO.get(claveAuto(id, mm, G)); if (s) { M0 = mm; G0 = G; break; } } }
  if (!s) { const j = trabajoAuto(id, 0, 0); s = hacer(j); guardar(j, s); M0 = 0; G0 = 0; }
  const am = MAESTROS[M0]; if (ancho > am * 0.93 || am < 14 || ancho > DIRECTO) { SAL.s = s; SAL.e = ancho / am; return SAL; }
  let t = am; while (t > ancho * 1.03) t *= 0.915; t = Math.round(t); const k = `${id}|${M0}|${G0}|${t}`; let r = INTER.get(k);
  if (!r) { if (gasto > 12000) { SAL.s = s; SAL.e = ancho / am; return SAL; } gasto += s.w * s.h; r = M.reducir(s, (s.w * t) / am, (s.h * t) / am, 0.42, PESO); if (s.huella) r.huella = s.huella.map((q) => q.map((v, i) => (i & 1 ? (v * r.h) / s.h : (v * r.w) / s.w))); if (INTER.size > 1600) INTER.clear(); INTER.set(k, r); }
  SAL.s = r; SAL.e = ancho / t; return SAL;
}

// Tu auto: un dibujo exacto por cada posición del volante (gira y se ladea), y una vuelta completa para trompos, garaje y celebración.
export const PASOS_MIO = 11, GRADOS_MIO = 3, anchoMio = (id = '') => Math.round(101.4 * M.S * (M.ACOSTADO ? 0.852 : 1) * (id.startsWith('monster') ? 0.88 : 1)); // el monster se dibuja un poco más chico para que deje ver la ruta
const claveMio = (id, q) => `M|${id}|${M.S}${M.ACOSTADO ? 'a' : ''}|${q}`, trabajoMio = (id, q) => ({ k: claveMio(id, q), t: 'auto', id, g: q * GRADOS_MIO, a: anchoMio(id), al: -q * 0.42 });
export function mio(id, giro) {
  const q = Math.max(-PASOS_MIO, Math.min(PASOS_MIO, Math.round(giro / GRADOS_MIO))); if (sincrono && !LISTO.has(claveMio(id, q))) guardar(trabajoMio(id, q), hacer(trabajoMio(id, q)));
  for (let d = 0; d <= PASOS_MIO; d += 1) { const a = LISTO.get(claveMio(id, q - d)) || LISTO.get(claveMio(id, q + d)); if (a) return a; }
  const j = trabajoMio(id, 0), s = hacer(j); guardar(j, s); return s;
}
export const N_VUELTA = 24;
const claveVuelta = (id, a, i, c) => `V|${id}|${a}|${i}|${c}`, trabajoVuelta = (id, a, i, c) => ({ k: claveVuelta(id, a, i, c), t: 'auto', id, g: (i * 360) / N_VUELTA, a, c });
export function vuelta(id, grados, ancho, cabeceo = 13) { // la posición lista más cercana de la vuelta completa, o null
  const i0 = M.mod(Math.round((grados * N_VUELTA) / 360), N_VUELTA); if (sincrono) { const j = trabajoVuelta(id, ancho, i0, cabeceo); if (!LISTO.has(j.k)) guardar(j, hacer(j)); }
  for (let d = 0; d <= N_VUELTA / 2; d += 1) for (const s of [1, -1]) { const r = LISTO.get(claveVuelta(id, ancho, M.mod(i0 + d * s, N_VUELTA), cabeceo)); if (r) return r; } return null;
}

// ---------- cosas del escenario
export function cosaLista(tipo, v, alto, esp) { const k = claveCosa(tipo, v, esp); let l = LISTO.get(k); if (!l) { if (!sincrono) return null; const j = trabajoCosa(tipo, v, esp); l = hacer(j); guardar(j, l); } return deTamano(l, alto); }
export const altoCosa = (tipo, v, esp) => { const c = COSAS[tipo]; if (c.alto) return c.alto; const l = LISTO.get(claveCosa(tipo, v, esp)); return l ? l[0].altoMundo : 1600; };
const trabajoCosa = (tipo, v, esp) => { const c = COSAS[tipo]; return { k: claveCosa(tipo, v, esp), t: 'cosa', tipo, v: v % c.v, esp: Boolean(esp && c.voltea) }; };
const trabajoCapa = (n) => ({ k: `C|${n}|${M.S}`, t: 'capa', n, S: M.S });

// ---------- qué pedir en cada momento
export const pedirMio = (id) => { const l = []; for (let q = 0; q <= PASOS_MIO; q += 1) { l.push(trabajoMio(id, q)); if (q) l.push(trabajoMio(id, -q)); } pedir(l, true); };
export const pedirVuelta = (id, ancho, cabeceo = 13, urgente = true) => { const l = []; for (const salto of [6, 3, 1]) for (let i = 0; i < N_VUELTA; i += salto) if (!l.some((j) => j.i === i)) { const j = trabajoVuelta(id, ancho, i, cabeceo); j.i = i; l.push(j); } pedir(l, urgente); };
export function pedirRivales() { const l = []; for (let m = 0; m < MAESTROS.length; m += 1) for (let i = 0; i < GIROS[m].length; i += 1) for (const id of CARROCERIAS) l.push({ o: (m < 5 ? m : m + 0.6) * 2 + i * 1.5, j: trabajoAuto(id, m, GIROS[m][i]) }); l.sort((a, b) => a.o - b.o); pedir(l.map((q) => q.j)); }
export function pedirPista(lista, capas, urgente = false) { // cosas de una pista (de lo más usado a lo menos) y sus fondos
  const n = new Map(); for (const q of lista) { const j = q.arco ? trabajoCosa(`a_${q.arco}`, q.dato, false) : trabajoCosa(q.tipo, q.v, q.esp), a = n.get(j.k); if (a) a.n += 1; else n.set(j.k, { n: 1, j }); }
  pedir([...capas.map(trabajoCapa), ...[...n.values()].sort((a, b) => b.n - a.n).map((q) => q.j)], urgente);
}
export const pistaLista = (lista, capas) => capas.every((c) => LISTO.has(trabajoCapa(c).k)) && lista.every((q) => LISTO.has((q.arco ? trabajoCosa(`a_${q.arco}`, q.dato, false) : trabajoCosa(q.tipo, q.v, q.esp)).k));
export { azarFijo };
