// Ruta Neón · dibujo: decide qué pantalla toca, mueve lo que solo se ve (humo, chispas, avisos) y pasa el cuadro terminado al lienzo.
// Todo se pinta en memoria (arte/marco.js) y se vuelca de una vez. Solo lee la partida: nunca la cambia.
import * as M from './arte/marco.js';
import { rgb, mod, limite, suave } from './arte/marco.js';
import * as B from './arte/almacen.js';
import { escena, ambiente, soltar, moverPartes, PARTES, libreaDe, mecanicos, listaDe, capasDe, PJ } from './arte/escena.js';
import { tablero } from './arte/tablero.js';
import { C, FUEGO, HIELO, FLOR, CROMO, texto } from './arte/ui.js';
import * as MENU from './arte/pantallas.js';
import * as TABLAS from './arte/tablas.js';
import { fiesta, podio, pedirPodio, vaciarFiesta } from './arte/fiesta.js';
import { MAPAS, AUTOS, largoMapa } from './datos.js';
import { JUGADOR, TABLA, NITRO_PASOS } from './sim.js';
export { sonar } from './arte/sonido.js';

// ---------- lo que se ve pero no es parte de las reglas
const nuevaVista = () => ({ e: null, paso: 0, t: 0, fase: '', vx: 0, giro: 0, atras: 0, freno: 0, x: 0, vel: 0, adel: 0, vuelta: 1, choqueT: 0, roceT: 0, pit: 0, largada: 0, turboT: 0, pos: 30, posT: 0, vidas: 3, golpe: 0, aviso: null, flotan: [], riv: new Map(), foto: null, trompo: 0, enPits: false });
let vis = nuevaVista();
const avisar = (t1, c, t2 = null, dura = 80, tam = 24) => { vis.aviso = { t1, t2, c, desde: vis.t, dura, tam }; };
const flotar = (t, c, x = 180, y = 440, tam = 9) => { // globos de texto; los repetidos seguidos se juntan en uno: «¡REBASE! ×3»
  const u = vis.flotan[vis.flotan.length - 1], q = u ? vis.t - u.desde : 99; if (u && u.base === t && q < 40) { u.n += 1; u.t = `${t} ×${u.n}`; u.y -= (q / 50) * 34 - 4; u.desde = vis.t - 6; return; }
  vis.flotan.push({ t, base: t, n: 1, c, x, y: q < 22 ? Math.max(y - 60, u.y - (q / 50) * 34 - 15) : y, tam, desde: vis.t }); if (vis.flotan.length > 3) vis.flotan.shift();
};
const HUMO = rgb(226, 214, 240), HUMO2 = rgb(150, 138, 176), NEGRO = rgb(46, 38, 60);

function chispas(e, lado, n) { for (let k = 0; k < n; k += 1) soltar({ k: 'chispa', x: e.x + lado * 230, h: 60 + Math.random() * 90, w: e.dist + 10 + Math.random() * 50, vx: -lado * (3 + Math.random() * 14), vh: 6 + Math.random() * 12, vw: e.vel * (0.72 + Math.random() * 0.2), cae: 1, T: 16 + Math.random() * 12, r0: 6, r1: 6 }); }
function nube(x, w, vw, c, { n = 11, T = 26, r0 = 50, r1 = 190, h = 30, vh = 3, vx = 0 } = {}) { soltar({ k: 'humo', x: x + (Math.random() - 0.5) * 60, h, w, vx: vx + (Math.random() - 0.5) * 5, vh, vw, T: T * (0.8 + Math.random() * 0.4), r0, r1, c, n }); }

// Un paso de lo visual: lee lo que cambió en la partida y suelta efectos
function paso(e, M0, A) {
  const enRuta = e.fase === 'carrera' || e.fase === 'llegada' || e.fase === 'cuenta';
  vis.posT = Math.max(0, vis.posT - 1); vis.golpe = Math.max(0, vis.golpe - 1); vis.freno = Math.max(0, vis.freno - 1);
  const meta = e.fase === 'carrera' ? e.lat * 0.5 + e.vol * 0.7 : 0; vis.giro += (meta - vis.giro) * 0.2; vis.atras += ((e.turboT > 0 ? 20 : e.rebufo > 15 ? 7 : 0) - vis.atras) * (e.turboT > 0 ? 0.1 : 0.05); moverPartes(1);
  if (!enRuta) return; const w = e.dist, v = e.vel * 0.55, patina = e.fase === 'carrera' && e.suelo === 0 && Math.abs(e.lat) > A.giro * 0.62 && e.vel > A.vmax * 0.6 && e.pit === 0;
  if (e.fase === 'carrera' && e.suelo === 2 && e.vel > 5) for (const s of [-1, 1]) if (Math.random() < 0.8) nube(e.x + s * 170, w - 12, v, vis.tierra, { n: 13, T: 22, r1: 230, vh: 5 });
  if (patina && vis.t % 2 === 0) for (const s of [-1, 1]) nube(e.x + s * 180, w - 8, v * 1.2, HUMO, { n: 7, T: 16, r0: 34, r1: 130 });
  if (e.fase === 'carrera' && e.carreraT < 40) for (const s of [-1, 1]) nube(e.x + s * 180, w - 8, 0, HUMO, { n: 10, T: 30, r1: 240 });
  if (e.vidas <= 2 && e.pit === 0 && vis.t % (e.vidas === 1 ? 4 : 9) === 0) nube(e.x + 60, w + 40, e.vel * 0.8, e.vidas === 1 ? NEGRO : HUMO2, { n: 9, T: 24, h: 230, vh: 9, r0: 40, r1: 150 });
  if (e.suelo === 1 && e.vel > 12 && e.pit === 0 && vis.t % 5 === 0) chispas(e, Math.sign(e.x), 1); if (e.roceT > 12) chispas(e, e.roceLado, 2); if (e.choqueT > 20) { chispas(e, e.choqueLado, 3); nube(e.x, w + 20, v, HUMO2, { n: 13, T: 34, r1: 300, h: 80, vh: 7 }); }
  for (const q of e.rivales) { const d = q.z - e.dist; if (d > 5200 || d < -60) continue; if (q.estado === 2 && vis.t % 3 === 0) nube(q.x, q.z - 6, q.vel * 0.6, HUMO2, { n: 13, T: 34, r1: 320, h: 90, vh: 8 }); else if (q.vel > 0.5 && q.vel < 8 && q.pit === 0 && vis.t % 3 === 0) nube(q.x, q.z - 6, 0, HUMO, { n: 8, T: 26, r1: 210 }); else if (q.nit > 74) nube(q.x, q.z - 6, q.vel * 0.6, HUMO, { n: 6, T: 16, r1: 150 }); }
}

function actualizar(e, n) {
  const A = AUTOS[e.auto], m = MAPAS[e.mapa]; if (vis.e !== e || e.paso < vis.paso) { vis = nuevaVista(); vis.e = e; vis.paso = e.paso; for (const k of ['adel', 'vuelta', 'pos', 'x', 'vel', 'vidas', 'choqueT', 'roceT', 'pit', 'largada', 'turboT']) vis[k] = e[k]; // empezar a la mitad (repetición) no repite avisos viejos
    PARTES.length = 0; vaciarFiesta(); n = Math.min(n, 1); }
  if (vis.fase !== e.fase) { cambioFase(e, vis.fase); vis.fase = e.fase; }
  if (n <= 0) return; vis.vx = e.fase === 'carrera' || e.fase === 'llegada' ? limite((e.x - vis.x) / n, -30, 30) : 0; if (e.vel < vis.vel - 0.45 * n && e.fase !== 'cuenta') vis.freno = 8; vis.x = e.x; vis.vel = e.vel;
  for (const q of e.rivales) { const r = vis.riv.get(q.k); if (!r) { vis.riv.set(q.k, { x: q.x, vx: 0, vel: q.vel, f: 0 }); continue; } r.vx = limite((q.x - r.x) / n, -18, 18); r.x = q.x; r.f = q.vel < r.vel - 0.3 * n ? 9 : Math.max(0, r.f - n); r.vel = q.vel; }
  if (e.fase === 'carrera' || e.fase === 'llegada') {
    const s = ambiente(m, horaDe(e, m)).H; vis.tierra = rgb(190 * s.amb[0] | 0, 150 * s.amb[1] | 0, 120 * s.amb[2] | 0);
    if (e.adel > vis.adel) { const ras = e.ultimo === 'alras'; flotar(ras ? '¡AL RAS! +NITRO' : '¡REBASE!', ras ? FLOR : HIELO, 180 + (Math.random() - 0.5) * 60, 452, ras ? 11 : 9.5); } if (e.pos !== vis.pos) vis.posT = 14;
    if (e.vuelta > vis.vuelta) avisar(e.vuelta === m.vueltas ? '¡ÚLTIMA VUELTA!' : `VUELTA ${e.vuelta} DE ${m.vueltas}`, e.vuelta === m.vueltas ? FUEGO : CROMO, e.vuelta === m.vueltas ? 'A FONDO HASTA LA META' : null, 90, e.vuelta === m.vueltas ? 30 : 24);
    if (e.choqueT > vis.choqueT + 5) { vis.golpe = 26; vis.trompo = e.choqueLado; avisar('¡CHOQUE!', FUEGO, e.vidas > 0 ? `TE ${e.vidas === 1 ? 'QUEDA 1 VIDA' : `QUEDAN ${e.vidas} VIDAS`}` : null, 60, 30); } if (e.roceT > vis.roceT + 5) vis.golpe = 6;
    if (e.pit === 3 && vis.pit === 2) avisar('¡TANQUE LLENO!', HIELO, 'SALES A TODA VELOCIDAD', 70, 24); if (e.largada === 3 && vis.largada !== 3) avisar('¡SALIDA PERFECTA!', FUEGO, '+36 DE NITRO', 80, 26); if (e.turboT > vis.turboT + 5) flotar('¡NITRO!', FUEGO, 180, 470, 14);
  }
  Object.assign(vis, { adel: e.adel, vuelta: e.vuelta, pos: e.pos, choqueT: e.choqueT, roceT: e.roceT, pit: e.pit, largada: e.largada, turboT: e.turboT, vidas: e.vidas, enPits: e.pit > 0 }); for (let k = Math.min(n, 6); k > 0; k -= 1) { vis.t += 1; paso(e, m, A); }
}
function cambioFase(e, antes) {
  const id = AUTOS[e.auto].id; if (e.fase === 'previa') { PARTES.length = 0; vis.aviso = null; vis.flotan = []; vis.riv.clear(); vis.giro = 0; vis.atras = 0; B.pedirMio(id); B.pedirPista(listaDe(MAPAS[e.mapa]), capasDe(MAPAS[e.mapa]), true); }
  if (e.fase === 'general' && e.ronda === 2) pedirPodio(e); if (e.fase === 'fiesta') { PARTES.length = 0; vaciarFiesta(); }
  if (e.fase === 'cuenta') PARTES.length = 0; if (e.fase === 'llegada') B.pedirVuelta(id, B.anchoMio(), 13, false);
  if (e.fase !== 'general') vis.foto = null; // en la general se queda la misma foto de fondo que en la tabla de la carrera
}
export const horaDe = (e, m) => limite(e.dist / (m.vueltas * largoMapa(m)), 0, 1);

// ---------- la carrera
const AUTOS_V = [], LIBREA = [];
function carrera(e, resto) {
  const m = MAPAS[e.mapa], id = AUTOS[e.auto].id, r = e.fin ? 0 : resto, dist = e.dist + e.vel * r, x = e.x + vis.vx * r, t = vis.t + r, cam = dist - vis.atras - PJ, pos0 = e.fase === 'cuenta' ? 0 : 1; AUTOS_V.length = 0;
  for (const q of e.rivales) { const z = q.z + (q.espera > 0 && e.fase !== 'llegada' ? 0 : q.vel * r) - cam; if (z < 80 || z > 15000) continue; const v = vis.riv.get(q.k), l = LIBREA[q.k] || (LIBREA[q.k] = libreaDe(q.k)); AUTOS_V.push({ z, lat: q.x + (v ? v.vx * r : 0), id: l.id, c: l.c, vel: q.vel, giro: q.estado === 2 ? Math.sin(q.t * 0.35) * 34 : v ? v.vx * 0.9 : 0, freno: (v && v.f > 0) || q.pit === 1 || (e.fase === 'cuenta' && q.vel < 0.5), nitro: q.nit > 0, salto: q.vel > 2 ? Math.sin(t * 0.9 + q.k * 2) * 3 : 0 }); }
  const golpe = e.choqueT > 0 ? e.choqueT / 40 : 0, tierra = e.suelo === 2 && e.vel > 4 && e.pit === 0, sacude = golpe * Math.sin(t * 2.1) * 6 + (tierra ? Math.sin(t * 1.7) * 1.6 : 0) + (e.turboT > 0 ? Math.sin(t * 2.6) * 0.8 : 0), parpadea = e.inv > 0 && e.choqueT <= 0 && Math.floor(t / 4) % 2 === 1;
  if (!parpadea) AUTOS_V.push({ z: PJ + vis.atras, lat: x, id, c: e.color, mio: true, vel: e.vel, giro: vis.giro, freno: vis.freno > 0 || e.pit === 1 || e.pit === 2 || (e.fase === 'cuenta'), nitro: e.turboT > 0, trompo: golpe > 0.05 && e.choqueT > 0 ? (1 - golpe) * 360 * -vis.trompo : null, salto: tierra ? Math.abs(Math.sin(t * 0.8)) * 26 : e.suelo === 1 && e.vel > 6 ? Math.abs(Math.sin(t * 1.3)) * 14 : e.vel > 3 ? Math.sin(t * 0.7) * 2.4 : 0 });
  if (e.pit) mecanicos(AUTOS_V, e.pitCaja, cam, t, e.pit === 2);
  const quiere = e.pit === 0 && e.fase === 'carrera' && (e.gas < 70 || e.vidas < 3) && e.vuelta < m.vueltas, nitro = e.turboT > 0 ? Math.min(1, e.turboT / 24, (NITRO_PASOS - e.turboT) / 8 + 0.2) : e.rebufo > 24 ? 0.3 : 0;
  escena({ m, dist, x, hora: horaDe(e, m), t, autos: AUTOS_V, sacude, atras: vis.atras, quiere, alerta: quiere, pit: e.pit > 0, vel: e.vel, nitro, faros: 1 });
}

// ---------- pasar el cuadro al lienzo
let cv = null, cx = null, img = null, de = null;
function volcar(g) {
  if (typeof document === 'undefined') { g.fillRect(0, 0, 360, 640); return; }
  if (!cv) { cv = document.createElement('canvas'); cx = cv.getContext('2d', { alpha: false }); } if (de !== M.px) { de = M.px; cv.width = M.W; cv.height = M.H; img = new ImageData(new Uint8ClampedArray(M.px.buffer), M.W, M.H); }
  cx.putImageData(img, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(cv, 0, 0, 360, 640);
}

// ---------- finura automática: si el teléfono no alcanza a dibujar a tiempo, baja a 360×640
const RITMO = { n: 0, suma: 0, malos: 0, fijo: false };
if (typeof location !== 'undefined' && /finura=/.test(location.search)) { M.configurar(/finura=1(?!\.)/.test(location.search) ? 1 : 1.5); RITMO.fijo = true; }
function medir(ms, enCarrera = false) { // mientras el otro hilo trabaja, el tiempo no es parejo y no cuenta
  if (RITMO.fijo || (!enCarrera && B.pendientes() > 0)) return; RITMO.n += 1; if (RITMO.n < 40) return; RITMO.suma += ms; if (RITMO.n % 50 !== 0) return; const media = RITMO.suma / 50; RITMO.suma = 0; RITMO.media = media;
  RITMO.malos = media > 13.5 ? RITMO.malos + 1 : 0; if (RITMO.malos >= 2) { M.configurar(1); RITMO.fijo = true; vis.foto = null; MENU.recalcular(); if (vis.e) { B.pedirMio(AUTOS[vis.e.auto].id); for (const m of MAPAS) B.pedirPista(listaDe(m), capasDe(m), true); } }
}
export const tiempos = RITMO; // para las pruebas de rendimiento

let pedido = false;
function preparar() { // qué dibujar primero en el otro hilo: lo de la portada, luego los rivales y las pistas
  if (pedido) return; pedido = true; MENU.pedirPortada(); B.pedirMio('neon'); B.pedirPista([], capasDe(MAPAS[0])); B.pedirPista([], capasDe(MAPAS[2])); B.pedirPista([], capasDe(MAPAS[1])); B.pedirPista(listaDe(MAPAS[0]), capasDe(MAPAS[0])); B.pedirRivales(); for (const k of [1, 2]) B.pedirPista(listaDe(MAPAS[k]), capasDe(MAPAS[k])); for (const a of AUTOS) B.pedirVuelta(a.id, MENU.ANCHO_GARAJE(), MENU.CABECEO, false);
}

// ---------- lo que llama el motor
export function dibujar(g, e, colores, fuente, resto = 0) {
  const t0 = typeof performance === 'undefined' ? 0 : performance.now(); preparar(); B.nuevoCuadro(); const f = e.fase, n = vis.e === e ? e.paso - vis.paso : 1; actualizar(e, n); vis.paso = e.paso; const t = e.faseT + (e.fin ? 0 : resto);
  if (f === 'menu' || f === 'ayuda' || f === 'pista' || f === 'auto') MENU.menus(e, t, vis);
  else if (f === 'previa') MENU.previa(e, t);
  else if (f === 'cuenta' || f === 'carrera' || f === 'llegada') { carrera(e, resto); if (f === 'llegada') TABLAS.llegada(e, t, vis); else tablero(e, vis.t + resto, vis, e.vel); }
  else if (f === 'resultado' || f === 'general') { fondoTabla(e); if (f === 'resultado') TABLAS.resultado(e, t); else TABLAS.general(e, t); }
  else if (f === 'fiesta') fiesta(e, t); else podio(e, t);
  B.trabajar(f === 'carrera' ? 3 : 10); volcar(g); if (t0) medir(performance.now() - t0, f === 'carrera');
}
function fondoTabla(e) { // la última imagen de la carrera, quieta y oscura
  if (!vis.foto || vis.foto.length !== M.px.length) { carrera({ ...e, fase: 'llegada', fin: true }, 0); TABLAS.oscurecer(); vis.foto = M.px.slice(); } else M.px.set(vis.foto);
}
export function portada(g, colores, fuente, ms) { const t0 = performance.now(); preparar(); B.nuevoCuadro(); MENU.portada(ms * 0.06); B.trabajar(10); volcar(g); medir(performance.now() - t0); }
export const zonas = (e) => MENU.zonas(e);
export function resumen(e) {
  const lugar = (n) => `${n}.º`; if (e.modo === 0) { const p = e.ordenG.indexOf(JUGADOR) + 1; return e.campeon ? '¡Campeón de Ruta Neón!' : e.lugares.length ? `${lugar(p)} del campeonato · Carreras: ${e.lugares.map(lugar).join(', ')}` : 'Campeonato'; }
  return `${lugar(e.posFinal || e.pos)} en ${MAPAS[e.mapa].nombre.charAt(0)}${MAPAS[e.mapa].nombre.slice(1).toLowerCase()} · ${e.adel} rebases`;
}
export { TABLA };
