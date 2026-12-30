// Persever Z · dibujo: decide qué pantalla toca, mueve lo que solo se ve (humo, chispas, avisos) y pasa el cuadro terminado al lienzo.
// Todo se pinta en memoria (arte/marco.js) y se vuelca de una vez. Solo lee la partida: nunca la cambia.
import * as M from './arte/marco.js';
import { rgb, limite, suave } from './arte/marco.js';
import * as B from './arte/almacen.js';
import { escena, ambiente, soltar, moverPartes, PARTES, libreaDe, mecanicos, listaDe, capasDe, PJ } from './arte/escena.js';
import { ZONAS } from './arte/escenarios.js';
import { modeloDe } from './arte/autos.js';
import { luzPiso, colorHumo, PUNTO_C } from './arte/estilo.js';
import { tablero, tableroAcostado, rotuloNitro, esAs } from './arte/tablero.js';
import { C, FUEGO, HIELO, FLOR, CROMO, texto, velo } from './arte/ui.js';
import * as TABLAS from './arte/tablas.js';
import * as CARTEL from './arte/carteles.js';
import { fiesta, cierre, pedirCierre, vaciarFiesta } from './arte/fiesta.js';
import { consejoNuevo, vibrar, guardarAjustes, AJ, CURVA } from './arte/ajustes.js';
import { MAPAS, AUTOS, autosDe, largoMapa, zonaEn, curvaEn } from './datos.js';
import { NITRO_PASOS, NITRO, VERDE, lugarFinal, autosEnPista, filasDe, pidePits, alcanza } from './sim.js';
export { sonar } from './arte/sonido.js';
export { vestibulo } from './arte/vestibulo.js';
export { pausa } from './arte/pausa.js';
export { MANDOS as mandosAcostado } from './arte/tablero.js';

// ---------- lo que se ve pero no es parte de las reglas
const nuevaVista = () => ({ e: null, paso: 0, t: 0, fase: '', vx: 0, giro: 0, atras: 0, freno: 0, x: 0, vel: 0, adel: 0, vuelta: 1, vueltaT: 0, vueltaIni: 0, choqueT: 0, roceT: 0, pit: 0, largada: 0, turboT: 0, resT: 0, pos: 30, posT: 0, vidas: 3, golpe: 0, embiste: 0, aviso: null, consejo: null, ultimoConsejo: -999, flotan: [], riv: new Map(), foto: null, trompo: 0, rueda: 0, modelo: 'ligero', look: new Array(9).fill(0), tierra: 0xffc8a090 });
let vis = nuevaVista();
const avisar = (t1, c, t2 = null, dura = 80, tam = 24) => { vis.aviso = { t1, t2, c, desde: vis.t, dura, tam }; };
const flotar = (t, c, tam = 9, x = 286, y = 462) => { // globos de texto junto al nitro; los repetidos seguidos se juntan en uno: «¡REBASE! ×3»
  const u = vis.flotan[vis.flotan.length - 1], q = u ? vis.t - u.desde : 99; if (u && u.base === t && q < 40) { u.n += 1; u.t = `${t} ×${u.n}`; u.y -= (q / 50) * 34 - 4; u.desde = vis.t - 6; return; }
  vis.flotan.push({ t, base: t, n: 1, c, x, y: q < 22 ? Math.max(y - 60, u.y - (q / 50) * 34 - 15) : y, tam, desde: vis.t }); if (vis.flotan.length > 3) vis.flotan.shift();
};
const HUMO2 = rgb(150, 138, 176), NEGRO = rgb(46, 38, 60);

function chispas(e, lado, n, fuerte = 1) { for (let k = 0; k < n; k += 1) soltar({ k: 'chispa', x: e.x + lado * 230, h: 60 + Math.random() * 90, w: e.dist + 10 + Math.random() * 50, vx: -lado * (3 + Math.random() * 14) * fuerte, vh: (6 + Math.random() * 12) * fuerte, vw: e.vel * (0.72 + Math.random() * 0.2), cae: 1, T: 16 + Math.random() * 12, r0: 6, r1: 6 }); }
function nube(x, w, vw, c, { n = 11, T = 26, r0 = 50, r1 = 190, h = 30, vh = 3, vx = 0 } = {}) { soltar({ k: 'humo', x: x + (Math.random() - 0.5) * 60, h, w, vx: vx + (Math.random() - 0.5) * 5, vh, vw, T: T * (0.8 + Math.random() * 0.4), r0, r1, c, n }); }

// Un paso de lo visual: lee lo que cambió en la partida y suelta efectos
function paso(e, A) {
  const enRuta = e.fase === 'carrera' || e.fase === 'llegada' || e.fase === 'cuenta';
  vis.posT = Math.max(0, vis.posT - 1); vis.golpe = Math.max(0, vis.golpe - 1); vis.freno = Math.max(0, vis.freno - 1); vis.vueltaT = Math.max(0, vis.vueltaT - 1); vis.embiste = Math.max(0, vis.embiste - 1);
  const meta = e.fase === 'carrera' ? e.lat * 0.5 + e.vol * 0.7 : 0, lejos = e.turboT > 0 ? 20 : e.resT > 0 ? 17 : e.arranqueT > 0 ? 13 : e.rebufo > 15 ? 7 : e.freno ? -4 : 0; vis.giro += (meta - vis.giro) * 0.2; vis.atras += (lejos - vis.atras) * (lejos > 9 ? 0.1 : 0.05); moverPartes(1);
  if (!enRuta) return; const w = e.dist, v = e.vel * 0.55, humo = () => colorHumo(e.look[7], vis.t), patina = e.fase === 'carrera' && e.suelo === 0 && Math.abs(e.lat) > A.giro * 0.62 && e.vel > A.vmax * 0.6 && e.pit === 0;
  if (e.fase === 'carrera' && e.suelo === 2 && e.vel > 5) for (const s of [-1, 1]) if (Math.random() < 0.8) nube(e.x + s * 170, w - 12, v, vis.tierra, { n: 13, T: 22, r1: 230, vh: 5 });
  if (patina && vis.t % 2 === 0) for (const s of [-1, 1]) nube(e.x + s * 180, w - 8, v * 1.2, humo(), { n: 8, T: 17, r0: 34, r1: 140 });
  if ((e.fase === 'carrera' && (e.carreraT < 40 || e.arranqueT > 0)) || (e.pit === 3 && e.vel < 14)) for (const s of [-1, 1]) nube(e.x + s * 180, w - 8, 0, humo(), { n: 11, T: 30, r1: 240 });
  if (e.vidas <= 2 && e.pit === 0 && vis.t % (e.vidas === 1 ? 4 : 9) === 0) nube(e.x + 60, w + 40, e.vel * 0.8, e.vidas === 1 ? NEGRO : HUMO2, { n: 9, T: 24, h: 230, vh: 9, r0: 40, r1: 150 });
  if (e.fase === 'carrera' && e.gas <= 0 && e.pit === 0 && e.vel > 1 && vis.t % 26 < 5) nube(e.x + 120, w - 10, e.vel * 0.4, vis.t % 52 < 26 ? NEGRO : HUMO2, { n: 11, T: 24, r1: 170, vh: 5 }); // tose
  if (e.suelo === 1 && e.vel > 12 && e.pit === 0 && vis.t % 5 === 0) chispas(e, Math.sign(e.x), 1); if (e.roceT > 12) chispas(e, e.roceLado, vis.embiste ? 4 : 2, vis.embiste ? 1.7 : 1); if (e.choqueT > 20) { chispas(e, e.choqueLado, 3); nube(e.x, w + 20, v, HUMO2, { n: 13, T: 34, r1: 300, h: 80, vh: 7 }); }
  for (const q of e.rivales) { const d = q.z - e.dist; if (d > 5200 || d < -60) continue; if (q.estado === 2 && vis.t % 3 === 0) nube(q.x, q.z - 6, q.vel * 0.6, HUMO2, { n: 13, T: 34, r1: 320, h: 90, vh: 8 }); else if (q.estado === 3 && vis.t % 2 === 0) nube(q.x, q.z - 6, q.vel * 0.7, vis.tierra, { n: 13, T: 28, r1: 280, h: 30, vh: 6, vx: -q.lado * 4 }); else if (q.vel > 0.5 && q.vel < 8 && q.pit === 0 && vis.t % 3 === 0) nube(q.x, q.z - 6, 0, colorHumo(0), { n: 8, T: 26, r1: 210 }); else if (q.nit > 74) nube(q.x, q.z - 6, q.vel * 0.6, colorHumo(0), { n: 6, T: 16, r1: 150 }); }
}

// ---------- consejos: la primera vez que pasa cada cosa en este teléfono
const CONSEJOS = [
  ['arranque', (e) => e.v !== 1 && e.largada !== 3 && e.carreraT > 80 && e.carreraT < 300, 'TOCA ARRANCA CUANDO LA AGUJA ESTÉ EN VERDE', 'volante'],
  ['curva', (e, m) => e.carreraT > 90 && Math.abs(curvaEn(m, e.dist + 500)) > 20, 'EN LA CURVA, LLEVA LA PALANCA HACIA ADENTRO', 'volante'], ['rebufo', (e) => e.rebufo > 14, 'PÉGATE ATRÁS: GUARDAS REBUFO', 'sube'], ['resorte', (e) => e.pts > 0, 'HAZTE A UN LADO Y REBÁSALO: SALES LANZADO', 'sube'],
  ['freno', (e) => e.rebufo > 4 && !e.freno && e.rivales.some((q) => q.z - e.dist > 60 && q.z - e.dist < 330 && Math.abs(q.x - e.x) < 260 && e.vel - q.vel > 2), 'FRENO: IGUALAS SU VELOCIDAD SIN CHOCAR', 'llave'], ['nitro', (e) => e.turbo >= 100 && e.turboT === 0 && e.gas > 0, '¡NITRO LISTO! TÓCALO EN UNA RECTA', 'rayo'],
  ['recta', (e) => e.recta && e.turbo > 55 && e.carreraT > 500, 'EN RECTA Y SIN GIRAR, EL NITRO CARGA UN POCO', 'rayo'], ['ahorro', (e) => e.ahorra && e.rebufo > 40 && e.carreraT > 700, 'PEGADO ATRÁS GASTAS 10 % MENOS GASOLINA', 'gas'],
  ['cuadro', (e) => e.v !== 1 && e.vuelta > 1 && e.vueltaT > 20 && e.pit === 0, 'UN CUADRO = UNA VUELTA CON UN NITRO', 'gas'], ['gas', (e) => pidePits(e) && !alcanza(e) && AJ.visto.cuadro, 'LA GASOLINA NO ALCANZA: PARA EN PITS', 'gas'], ['golpe', (e) => e.vidas < 3 && e.choqueT === 0 && e.pit === 0, 'CADA CHOQUE TE HACE MÁS LENTO: REPARA EN PITS', 'llave'],
];
function aconsejar(e, m) { if (vis.consejo || vis.t - vis.ultimoConsejo < 200 || e.fase !== 'carrera' || e.carreraT < 80 || vis.repite) return; for (const [k, f, t, ic] of CONSEJOS) if (!AJ.visto[k] && f(e, m) && consejoNuevo(k)) { vis.consejo = { t, ic, desde: vis.t, dura: 170 }; vis.ultimoConsejo = vis.t + 170; return; } }

const RESORTE = ['', '¡RESORTE!', '¡RESORTE DOBLE!', '¡RESORTE TRIPLE!'];
function actualizar(e, n) {
  const A = AUTOS[e.auto], m = MAPAS[e.mapa]; if (vis.e !== e || e.paso < vis.paso) { vis = nuevaVista(); vis.e = e; vis.paso = e.paso; vis.repite = e.paso > 30; for (const k of ['adel', 'vuelta', 'pos', 'x', 'vel', 'vidas', 'choqueT', 'roceT', 'pit', 'largada', 'turboT', 'resT']) vis[k] = e[k]; // empezar a la mitad (repetición) no repite avisos viejos
    PARTES.length = 0; vaciarFiesta(); n = Math.min(n, 1); }
  if (vis.fase !== e.fase) { cambioFase(e, A); vis.fase = e.fase; }
  if (n <= 0) return; vis.vx = e.fase === 'carrera' || e.fase === 'llegada' ? limite((e.x - vis.x) / n, -30, 30) : 0; if ((e.vel < vis.vel - 0.45 * n || e.freno) && e.fase !== 'cuenta') vis.freno = 8; vis.x = e.x; vis.vel = e.vel; vis.rueda += rueda(e.vel) * n;
  for (const q of e.rivales) { const r = vis.riv.get(q.k); if (!r) { vis.riv.set(q.k, { x: q.x, vx: 0, vel: q.vel, f: 0, g: q.k }); continue; } r.vx = limite((q.x - r.x) / n, -18, 18); r.x = q.x; r.f = q.vel < r.vel - 0.3 * n ? 9 : Math.max(0, r.f - n); r.vel = q.vel; r.g += rueda(q.vel) * n; }
  if (e.fase === 'cuenta' && e.v !== 1 && !e.largada && e.cuentaT <= VERDE[0] && e.cuentaT + n > VERDE[0]) vibrar(20);
  if (e.fase === 'carrera' || e.fase === 'llegada') {
    const s = ambiente(m, horaDe(e, m)).H, ac = ZONAS[zonaEn(m, e.dist)].acera[0], ult = e.vuelta === m.vueltas; vis.tierra = rgb(ac[0] * 1.06 * s.amb[0] | 0, ac[1] * 1.03 * s.amb[1] | 0, ac[2] * s.amb[2] | 0);
    if (e.ultimo === 'embestida') { vis.embiste = 22; flotar('¡FUERA! +NITRO', FUEGO, 12); vibrar(40); } else if (e.adel > vis.adel) { const ras = e.ultimo === 'alras'; flotar(ras ? '¡AL RAS! +NITRO' : '¡REBASE!', ras ? FLOR : HIELO, ras ? 11 : 9.5); } if (e.pos !== vis.pos) vis.posT = 14;
    if (e.resT > vis.resT + 5) { flotar(RESORTE[e.resN], [HIELO, HIELO, FLOR, FUEGO][e.resN], 10 + e.resN * 1.6, 180, 372); vibrar(18 * e.resN); }
    if (e.vuelta > vis.vuelta) { const tv = e.carreraT - vis.vueltaIni; vis.vueltaIni = e.carreraT; vis.vueltaT = 40; avisar(ult ? '¡ÚLTIMA VUELTA!' : `VUELTA ${e.vuelta} DE ${m.vueltas}`, ult ? FUEGO : CROMO, tv <= e.mejorV && e.vuelta > 2 ? `${TABLAS.reloj(tv)} · ¡TU MEJOR VUELTA!` : ult ? 'A FONDO HASTA LA META' : TABLAS.reloj(tv), 90, ult ? 30 : 24); }
    if (e.choqueT > vis.choqueT + 5) { vis.golpe = 26; vis.trompo = e.choqueLado; vibrar([60, 40, 90]); avisar('¡CHOQUE!', FUEGO, e.vidas > 0 ? `TE ${e.vidas === 1 ? 'QUEDA 1 VIDA' : `QUEDAN ${e.vidas} VIDAS`}` : null, 60, 30); } if (e.roceT > vis.roceT + 5 && !vis.embiste) { vis.golpe = 6; vibrar(20); }
    if (e.largada === 3 && vis.largada !== 3) { vibrar(35); if (e.v === 1) avisar('¡SALIDA PERFECTA!', FUEGO, '+36 DE NITRO', 80, 26); } if (e.turboT > vis.turboT + 5) { flotar('¡NITRO!', FUEGO, 14); vibrar(25); } aconsejar(e, m);
  }
  Object.assign(vis, { adel: e.adel, vuelta: e.vuelta, pos: e.pos, choqueT: e.choqueT, roceT: e.roceT, pit: e.pit, largada: e.largada, turboT: e.turboT, resT: e.resT, vidas: e.vidas }); for (let k = Math.min(n, 6); k > 0; k -= 1) { vis.t += 1; paso(e, A); }
}
function cambioFase(e, A) {
  vis.look = e.look; vis.modelo = modeloDe(A.cuerpo, e.look); const id = vis.modelo;
  if (e.fase === 'sorteo') { B.pedirMio(id); for (const k of e.mapas) B.pedirPista([], capasDe(MAPAS[k]), true); }
  if (e.fase === 'previa') { PARTES.length = 0; vis.aviso = null; vis.consejo = null; vis.flotan = []; vis.riv.clear(); vis.giro = 0; vis.atras = 0; vis.vueltaIni = 0; B.pedirMio(id); B.pedirPista(listaDe(MAPAS[e.mapa]), capasDe(MAPAS[e.mapa]), true); }
  if (e.fase === 'general' && (e.ronda === 2 || e.eliminado)) pedirCierre(e, id); if (e.fase === 'fiesta' || e.fase === 'cierre') { PARTES.length = 0; vaciarFiesta(); }
  if (e.fase === 'cuenta') PARTES.length = 0; if (e.fase === 'llegada') { B.pedirVuelta(id, B.anchoMio(id), 13, false); if (e.modo === 0 && e.ronda < 2) B.pedirPista(listaDe(MAPAS[e.mapas[e.ronda + 1]]), capasDe(MAPAS[e.mapas[e.ronda + 1]])); }
  if (e.fase !== 'general') vis.foto = null; // en la general se queda la misma foto de fondo que en la tabla de la carrera
}
const rueda = (vel) => (vel > 0 ? 2.5 * Math.min(1, Math.sqrt(vel / 56)) : 0); // pasos del labrado por paso del juego: más rápido gira más, sin llegar a verse al revés (6 pasos = un taco)
export const horaDe = (e, m) => limite(e.dist / (m.vueltas * largoMapa(m)), 0, 1);

// ---------- la carrera. vuelo (opcional): { dist, sube }, para pasar la cámara sobre la parrilla en la presentación
const AUTOS_V = [], LIBREA = [], ORO_AS = rgb(255, 196, 60); let CALIDAD = 2; // ORO_AS: luz de piso de los tres ases
function carrera(e, resto, vuelo = null) {
  const m = MAPAS[e.mapa], r = e.fin || vuelo ? 0 : resto, A = autosDe(e)[e.auto], yo = e.dist + e.vel * r, dist = vuelo ? vuelo.dist : yo, x = e.x + vis.vx * r, t = vis.t + r + (vuelo ? e.faseT : 0), cam = dist - vis.atras - PJ, L = vis.look; AUTOS_V.length = 0; let guia = null;
  for (const q of e.rivales) { const z = q.z + (q.espera > 0 && e.fase !== 'llegada' ? 0 : q.vel * r) - cam; if (z < 80 || z > 15000) continue; const v = vis.riv.get(q.k), l = LIBREA[q.k] || (LIBREA[q.k] = libreaDe(q.k)), lat = q.x + (v ? v.vx * r : 0); if (q.k === e.presa) guia = { lat, z }; AUTOS_V.push({ z, lat, id: l.id, c: l.c, brillo: esAs(e, q.k) ? ORO_AS : 0, vel: q.vel, fase: v ? v.g + rueda(q.vel) * r : 0, giro: q.estado ? Math.sin(q.t * (q.estado === 3 ? 0.5 : 0.35)) * 36 : v ? v.vx * 0.9 : 0, freno: (v && v.f > 0) || q.pit === 1 || ((e.fase === 'cuenta' || vuelo) && q.vel < 0.5), nitro: q.nit > 0, salto: q.estado === 3 ? Math.abs(Math.sin(q.t * 0.4)) * 40 * Math.min(1, q.t / 40) : q.vel > 2 ? Math.sin(t * 0.9 + q.k * 2) * 3 : 0 }); }
  const golpe = e.choqueT > 0 ? e.choqueT / 40 : 0, tierra = e.suelo === 2 && e.vel > 4 && e.pit === 0, sacude = golpe * Math.sin(t * 2.1) * 6 + (vis.embiste ? Math.sin(t * 2.4) * vis.embiste * 0.16 : 0) + (tierra ? Math.sin(t * 1.7) * 1.6 : 0) + (e.turboT > 0 ? Math.sin(t * 2.6) * 0.8 : 0), parpadea = e.inv > 0 && e.choqueT <= 0 && e.pit === 0 && Math.floor(t / 4) % 2 === 1, zm = yo - cam;
  if (!parpadea && zm > 87) AUTOS_V.push({ z: zm, lat: x, id: vis.modelo, c: L[0], rin: L[2], brillo: luzPiso(L[5], t), flama: L[6], cal: L[8], mio: true, zoom: vuelo ? PJ / zm : 1, vel: e.vel, fase: vis.rueda + rueda(e.vel) * r, giro: vis.giro, ladea: vis.giro * 0.4, freno: vis.freno > 0 || e.pit === 1 || e.pit === 2 || e.fase === 'cuenta', nitro: e.turboT > 0, estela: e.resT > 0 ? M.escala(PUNTO_C[e.resN], Math.min(1, e.resT / 30)) : 0, trompo: golpe > 0.05 ? (1 - golpe) * 360 * -vis.trompo : null, salto: tierra ? Math.abs(Math.sin(t * 0.8)) * 26 : e.suelo === 1 && e.vel > 6 ? Math.abs(Math.sin(t * 1.3)) * 14 : e.gas <= 0 && e.pit === 0 && e.vel > 1 && t % 26 < 6 ? 9 : e.vel > 3 ? Math.sin(t * 0.7) * 2.4 : 0 });
  vis.altoMio = B.mio(vis.modelo, 0).h / M.S;
  if (e.pit) mecanicos(AUTOS_V, e.pitCaja, cam, t, e.pit === 2);
  const quiere = pidePits(e), nitro = e.turboT > 0 ? Math.min(1, e.turboT / 24, (NITRO_PASOS - e.turboT) / 8 + 0.2) : e.resT > 0 ? Math.min(0.8, e.resT / 26) : e.arranqueT > 0 ? Math.min(0.6, e.arranqueT / 30) : e.rebufo > 24 ? 0.3 : 0, final = e.modo === 0 && e.ronda === 2, fuegos = e.fase === 'llegada' ? (e.posFinal <= 3 ? 1 : 0.4) : e.vuelta === m.vueltas && (final || m.id === 'feria') ? 0.6 : 0;
  escena({ m, dist, x: vuelo ? x * vuelo.lado : x, hora: horaDe(e, m), t, autos: AUTOS_V, sacude, atras: vis.atras, quiere, alerta: quiere, pit: e.pit > 0, vel: e.vel, nitro, rayo: e.turboT > 0 || e.resT <= 0 ? 0 : PUNTO_C[e.resN] & 0xffffff, faros: 1, filas: filasDe(autosEnPista(e)), fuegos, calidad: CALIDAD, sube: (vuelo ? vuelo.sube : 0) + (A.cuerpo === 'monster' ? 80 : 0), aire: guia && e.rebufo > 12 && e.pit === 0 ? { ...guia, k: Math.min(1, (e.rebufo - 12) / 20), n: Math.max(1, e.pts) } : null });
}
function presentacion(e, resto) { // la cámara nace adelante de la parrilla y retrocede, fila por fila, hasta quedar detrás de tu auto
  const t = e.faseT + resto, u = limite((t - 8) / 196, 0, 1), k = 1 - (1 - u) ** 2.6, sube = 620 * (1 - suave((t - 120) / 84)); carrera(e, resto, { dist: 420 + (e.dist - 420) * k, sube, lado: suave((t - 130) / 74) }); CARTEL.previa(e, t);
}

// ---------- pasar el cuadro al lienzo
let cv = null, cx = null, img = null, de = null;
export function volcar(g) {
  if (typeof document === 'undefined' || typeof ImageData === 'undefined') { g.fillRect(0, 0, M.AN, M.AL); return; } // en las pruebas no hay lienzo de verdad
  if (!cv) { cv = document.createElement('canvas'); cx = cv.getContext('2d', { alpha: false }); } if (de !== M.px) { de = M.px; cv.width = M.W; cv.height = M.H; img = new ImageData(new Uint8ClampedArray(M.px.buffer), M.W, M.H); }
  cx.putImageData(img, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(cv, 0, 0, M.AN, M.AL);
}

// ---------- finura: si el teléfono no alcanza a dibujar a tiempo, baja a 360×640; si aún no, quita reflejos y partículas. Lo aprendido se recuerda
// dos semanas en este teléfono. En los ajustes se puede fijar: finos o ligeros.
const RITMO = { n: 0, k: 0, suma: 0, malos: 0, fijo: false, nivel: 0 }, FORZADA = typeof location !== 'undefined' && /finura=/.test(location.search), hoy = () => Math.floor(Date.now() / 864e5);
if (FORZADA) { M.configurar(/finura=1(?!\.)/.test(location.search) ? 1 : 1.5); RITMO.fijo = true; }
function nivelar(n) { // 0 = finos · 1 = ligeros · 2 = con menos reflejos · 3 = sin ellos
  Object.assign(RITMO, { n: 0, k: 0, suma: 0, malos: 0, nivel: n }); CALIDAD = n < 2 ? 2 : 3 - n; if (M.S === (n ? 1 : 1.5)) return; M.configurar(n ? 1 : 1.5); vis.foto = null; CARTEL.olvidarPostales();
  if (vis.e) { B.pedirMio(vis.modelo); for (const k of [...new Set([vis.e.mapa, ...vis.e.mapas])]) B.pedirPista(listaDe(MAPAS[k]), capasDe(MAPAS[k]), true); }
}
export function aplicarFinura() { if (FORZADA) return; RITMO.fijo = AJ.finura > 0; nivelar(AJ.finura ? (AJ.finura === 1 ? 0 : 2) : hoy() - Math.floor(AJ.auto / 10) < 14 ? AJ.auto % 10 : 0); }
export function medir(ms, enCarrera = false) { // mientras el otro hilo trabaja el tiempo no es parejo: ahí solo cuentan los cuadros muy lentos, y solo para el primer cambio
  if (RITMO.fijo || (B.pendientes() > 0 && (RITMO.nivel > 0 || (!enCarrera && ms < 30)))) return; RITMO.n += 1; if (RITMO.n < 30) return; RITMO.suma += ms; RITMO.k += 1; if (RITMO.k < 25) return; const media = RITMO.suma / 25; RITMO.suma = 0; RITMO.k = 0; RITMO.media = media;
  RITMO.malos = media > 13.5 ? RITMO.malos + (media > 24 ? 4 : 1) : 0; if (RITMO.malos < 4 || RITMO.nivel >= 3) return; nivelar(RITMO.nivel + 1); AJ.auto = hoy() * 10 + RITMO.nivel; guardarAjustes();
}
export const tiempos = RITMO; // para las pruebas de rendimiento

let pedido = false, repetida = null;
export function preparar() { if (pedido) return; pedido = true; B.pedirRivales(); } // lo del vestíbulo se pide allá

// ---------- lo que llama el motor
export function dibujar(g, e, colores, fuente, resto = 0) {
  globalThis.quitarCarga?.(); const t0 = typeof performance === 'undefined' ? 0 : performance.now(); preparar(); B.nuevoCuadro(); const f = e.fase, n = vis.e === e ? e.paso - vis.paso : 1; actualizar(e, n); vis.paso = e.paso; if (repetida === e) vis.repite = true; const t = e.faseT + (e.fin ? 0 : resto);
  if (f === 'listo') { M.px.fill(C.tinta); texto('PERSEVER Z', 180, 304, { t: 24, g: 0.22, i: 0.18, al: 'c', c: CROMO, so: C.morado, sf: 2.4 }); }
  else if (f === 'sorteo') CARTEL.sorteo(e, t);
  else if (f === 'previa') presentacion(e, resto);
  else if (f === 'cuenta' || f === 'carrera' || f === 'llegada') { carrera(e, resto); if (f === 'llegada') TABLAS.llegada(e, t, vis); else (M.ACOSTADO ? tableroAcostado : tablero)(e, vis.t + resto, vis, e.vel); }
  else if (f === 'resultado' || f === 'general') { fondoTabla(e); if (f === 'resultado') TABLAS.resultado(e, t); else TABLAS.general(e, t); }
  else if (f === 'fiesta') fiesta(e, t, vis); else cierre(e, t, vis);
  if (f === 'cuenta' && t < 10) velo(20 * (1 - t / 10)); B.trabajar(f === 'carrera' ? 3 : 10); volcar(g); if (t0) medir(performance.now() - t0, f === 'carrera');
}
function fondoTabla(e) { // la última imagen de la carrera, quieta y oscura
  if (!vis.foto || vis.foto.length !== M.px.length) { carrera({ ...e, fase: 'llegada', fin: true }, 0); TABLAS.oscurecer(); vis.foto = M.px.slice(); } else M.px.set(vis.foto);
}
// El botón de la derecha cambia de nombre y de color: ARRANCA en la cuenta, NITRO en la carrera y SALIR en pits
export const rotulos = (e) => { const r = rotuloNitro(e); return r === 'NITRO' ? null : { [NITRO]: r }; };
export const zonas = (e) => (e.fase === 'cuenta' || e.fase === 'carrera' ? null : [{ x: 0, y: 0, w: 360, h: 640, accion: 138 }]);
export const sensibilidad = () => CURVA[AJ.palanca]; // curva de la palanca elegida en los ajustes
const lugar = (n) => `${n}.º`;
export function resumen(e) {
  if (e.modo === 0) return e.campeon ? `¡Campeón de ${e.copa ? 'la Copa Leyenda' : 'Persever Z'}!` : e.lugares.length ? `${e.eliminado ? 'Eliminado' : 'Terminaste'} en el ${lugar(lugarFinal(e))} lugar · Carreras: ${e.lugares.map(lugar).join(', ')}` : 'Campeonato';
  return `${lugar(e.posFinal || e.pos)} en ${MAPAS[e.mapa].nombre.charAt(0)}${MAPAS[e.mapa].nombre.slice(1).toLowerCase()} · ${e.adel} rebases`;
}
// Lo que se puede grabar: el campeonato desde que arranca la primera carrera, y cada carrera suelta. Nunca los menús.
export function clips(e) {
  if (!e.inicios.length) return []; const fin = (k) => (e.finales[k] || e.paso), l = [], nom = (k) => { const n = MAPAS[e.mapas[k]].nombre; return `${n.charAt(0)}${n.slice(1).toLowerCase()}`; }; if (e.modo === 0) l.push({ nombre: 'Campeonato completo', archivo: 'campeonato', desde: e.inicios[0], hasta: e.paso });
  e.inicios.forEach((d, k) => l.push({ nombre: e.modo === 0 ? `Carrera ${k + 1}: ${nom(k)}` : `Carrera: ${nom(k)}`, archivo: `carrera-${k + 1}`, desde: d, hasta: Math.min(e.paso, fin(k) + 150) })); return l;
}
export function sello(g, e) { // marca del video, chica y sin tapar nada. Solo se llama al repetir: desde ahí se quita el botón de pausa y se dibujan los mandos
  repetida = e; g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 11px Rubik, sans-serif'; g.fillStyle = 'rgba(12,7,28,.55)'; g.fillRect(140, 626, 80, 14); g.fillStyle = '#fff'; g.fillText('PERSEVER Z', 180, 633.5); g.restore();
}
