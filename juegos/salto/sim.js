// Salto · corredor, versión 6: seis mundos con meta. Toca para saltar; en el aire, una vez más para el doble salto.
// Novedades de la v4: la partida solo termina si pierdes (antes se cortaba a los 90 s); el camino sube y baja (rampas,
// escalones, huecos, islas y túneles); cada mundo tiene sus habitantes y al entrar la velocidad vuelve a empezar;
// algunos monstruos se vencen cayéndoles encima. v5: el último tercio de cada mundo es un cierre a toda velocidad.
// v6: el cierre entra con un jalón y llega a la mitad más rápido. Aquí no se dibuja nada.
import { azar } from '../motor.js';
import { mundoDe, MUNDOS, VUELTA_EXTRA, CIERRE, JALON, EMPUJON, V_MAX } from './mundos.js';
export const ID = 'salto', VERSION = 7, ACCIONES = [1];
export const ANCHO = 360, ALTO = 640, PASOS_POR_SEGUNDO = 60, PASOS_MAX = 60 * 60 * 40, FRENESI = 60 * 60 * 20; // tope de seguridad: 40 min · frenesí desde los 20 min
export const JX = 64, JW = 28, JH = 40, MAX_ESCUDOS = 3, TECHO = 172;
export const META_PASOS = 84, ENTRA_PASOS = 70, CAE_PASOS = 56; // cruzar la meta, entrar al mundo, caída final
const SUBE = 11.6, SUBE2 = 9.4, GRAVEDAD = 0.55, DOBLE_EN = 16, REBOTE = 15.6, PISOTON = 8.8;
const TREPA = 16, ALTURA_MAX = 230, DELANTE = 900, DETRAS = 420, MARGEN_META = 260;

// Alturas se miden hacia arriba (z). Trayectoria al saltar desde el piso: [paso, altura]. Misma física que avanzar().
function trayecto(doble, v0 = SUBE) {
  let z = 0, vz = v0; const pts = [[0, 0]];
  for (let k = 1; k < 200; k += 1) { if (doble && k === DOBLE_EN) vz = SUBE2; vz -= GRAVEDAD; z += vz; if (z <= 0) { pts.push([k, 0]); break; } pts.push([k, z]); }
  return pts;
}
export const SALTO = trayecto(false), DOBLE = trayecto(true), VUELO = trayecto(false, REBOTE);
const DURA = SALTO[SALTO.length - 1][0], DURA2 = DOBLE[DOBLE.length - 1][0];

// Obstáculos: ancho, alto, altura sobre el piso, avance hacia ti (px por paso) y si se vence cayéndole encima.
export const TIPOS = {
  bajo: { w: 26, h: 32, z: 0 }, alto: { w: 22, h: 58, z: 0 },
  andante: { w: 30, h: 28, z: 0, v: 0.9, pisable: true }, rodante: { w: 30, h: 28, z: 0, v: 1.9 },
  volador: { w: 32, h: 22, z: 64, v: 0.7, pisable: true }, rasante: { w: 30, h: 22, z: 24, v: 0.7, pisable: true },
  colgante: { w: 24, h: 0, z: 62 },
  resorte: { w: 34, h: 16, z: 0 },
};

// ---------- Velocidad y mundo ----------
// La velocidad depende de cuánto llevas del mundo: sube parejo de v0 a v1 y, desde CIERRE, da un jalón y sigue subiendo hasta la meta.
const v0De = (n) => mundoDe(n).v0 + Math.floor(n / MUNDOS.length) * VUELTA_EXTRA;
export const largoDe = (n) => Math.floor((v0De(n) + (mundoDe(n).v1 - mundoDe(n).v0) / 2) * mundoDe(n).pasos);
function ritmo(n, d) {
  const M = mundoDe(n), k = Math.max(0, Math.min(1, d / largoDe(n))), u = Math.max(0, (k - CIERRE) / (1 - CIERRE));
  return Math.min(V_MAX, v0De(n) + (M.v1 - M.v0) * k + M.v1 * (JALON * Math.min(1, u / 0.14) + (EMPUJON - JALON) * u));
}
// El frenesí (desde los 20 min) sube la velocidad poco a poco y de forma permanente. Antes de los 20 min el factor es 1: nada cambia.
export const factorFrenesi = (paso) => (paso < FRENESI ? 1 : 1 + 0.5 * Math.min(1, (paso - FRENESI) / (FRENESI * 0.75)));
export const velocidad = (e) => ritmo(e.mundo, e.dist) * factorFrenesi(e.paso);
export const avance = (e) => (e.fase === 'meta' ? 1 : Math.max(0, Math.min(1, e.dist / (e.meta - JX - JW / 2)))); // 0 a 1 dentro del mundo

export function crear(semilla) {
  const e = { r: azar(semilla), paso: 0, mundo: 0, puntos: 0, vidas: 1, escudos: 0, intocable: 0, pisados: 0, sucesos: [], fin: false, ultimo: null };
  entrar(e);
  return e;
}
function entrar(e) {
  Object.assign(e, { sucesos: [], fase: 'entra', tf: 0, t: 0, dist: 0, z: 0, vz: 0, piso: true, saltos: 0, aire: 0, espera: 0, cam: 0,
    segs: [], plats: [], bocas: [], obs: [], monedas: [], hasta: -400, h: 0, previa: '', piezas: 0, tuneles: 0, techo: 0, cerrado: false, meta: largoDe(e.mundo) + JX + JW / 2 });
  plano(e, 400 + ANCHO + 180);
}

// ---------- Camino ----------
// Un tramo: { x, w, a, b, hueco, techo }: va de la altura a a la b. En un hueco no hay piso. techo > 0: es túnel.
function tramo(e, w, b, mas) { w = Math.max(2, Math.round(w)); const s = { x: e.hasta, w, a: e.h, b, hueco: false, techo: e.techo || 0, ...mas }; e.segs.push(s); e.hasta += w; e.h = b; return s; }
const plano = (e, w) => tramo(e, w, e.h);
const hueco = (e, w) => tramo(e, w, e.h, { hueco: true });
function segEn(e, x) { const l = e.segs; for (let i = 0; i < l.length; i += 1) if (x < l[i].x + l[i].w) return l[i]; return l[l.length - 1]; }
const linea = (s, x) => s.a + ((s.b - s.a) * Math.max(0, Math.min(s.w, x - s.x))) / s.w;
export function sueloEn(e, x) { const s = segEn(e, x); return s.hueco ? null : linea(s, x); }
export function techoEn(e, x) { const s = segEn(e, x); return s.techo ? linea(s, x) + s.techo : null; }
export function nivelEn(e, x) { return linea(segEn(e, x), x); } // como sueloEn, pero también sobre un hueco
// Lo más alto que te sostiene en x sin estar por encima de tus pies.
function apoyo(e, x, z, holgura) {
  let g = sueloEn(e, x);
  for (const p of e.plats) if (x >= p.x && x <= p.x + p.w && p.h <= z + holgura && (g === null || p.h > g)) g = p.h;
  return g;
}

// Velocidad que llevarás cuando llegues a x: las piezas se miden con ella para que siempre sean justas.
const vEn = (e, x) => ritmo(e.mundo, x - JX) * factorFrenesi(e.paso);
// Pasos libres antes de cada reto: más al entrar al mundo, menos cerca de la meta.
const respiro = (e, v) => v * (64 - 12 * Math.min(1, e.hasta / e.meta) + e.r() * 34);

// Tramo libre antes de un reto: casi siempre sube o baja un poco y termina plano, para que saltar siempre sea justo.
function camina(e, v, k = 1) {
  const w = respiro(e, v) * k, q = e.r();
  if (w > 130 && q < 0.72) { const a = w * 0.52, d = Math.floor(a * (0.14 + e.r() * 0.26)), s = e.h - d < 0 ? 1 : e.h + d > ALTURA_MAX ? -1 : e.r() < 0.58 - (e.h / ALTURA_MAX) * 0.3 ? 1 : -1; tramo(e, a, Math.max(0, e.h + d * s)); plano(e, w - a); } else plano(e, w);
}
function pon(e, tipo, centro, mas) {
  const T = TIPOS[tipo], base = nivelEn(e, centro);
  const o = { tipo, x: centro - T.w / 2, w: T.w, h: T.h, z: base + T.z, m: 0, k: 0, n: Math.floor(e.r() * 4), pisable: Boolean(T.pisable), pasado: false, roto: '', ...mas };
  // Los que caminan se encuentran contigo justo en su centro: su lugar depende de cuánto te falta para llegar.
  if (T.v) { o.m = centro; o.k = T.v / vEn(e, centro); o.x += Math.min(110, (centro - e.dist - JX - JW / 2) * o.k); }
  e.obs.push(o); return o;
}
const ficha = (e, x, z, mas) => e.monedas.push({ x, z, valor: 1, ...mas });
// Monedas guía: dibujan el salto que pasa el reto; la primera, con aro, dice dónde tocar (y la otra, dónde va el doble).
function guia(e, centro, v, base, t = SALTO, siempre = false) {
  // Antes de los 20 min, exactamente como la v6. En el frenesí las guías desaparecen (salvo las imprescindibles), para no avisar cuándo saltar.
  if (!siempre) { if (e.paso >= FRENESI) return; if (e.mundo + e.piezas > 6 && e.r() >= 0.72) return; }
  const total = t[t.length - 1][0], mitad = total / 2;
  for (const [k, y] of t) {
    const doble = t === DOBLE && k === DOBLE_EN;
    if ((k % 5 !== 0 && !doble) || (t === DOBLE && Math.abs(k - DOBLE_EN) < 3 && !doble) || (k !== 0 && k === total)) continue;
    const x = centro + v * (k - mitad), z = base + y + JH / 2;
    if (k && z < nivelEn(e, x) + 14) continue;
    ficha(e, x, z, { guia: t === VUELO ? 'aire' : k === 0 ? 'salta' : doble ? 'doble' : 'aire' });
  }
}
function filaPiso(e, x0, x1, paso = 24) { for (let x = x0; x <= x1; x += paso) { const g = sueloEn(e, x); if (g !== null) ficha(e, x, g + 20, { guia: 'suelo' }); } }

// ---------- Piezas del camino. Cada una deja el piso listo para la siguiente. ----------
const sube = (e, dh) => { e.h = Math.max(0, Math.min(ALTURA_MAX, e.h + dh)); };
function reto(tipo) {
  return (e, v) => {
    camina(e, v); const c = e.hasta + TIPOS[tipo].w / 2, base = e.h;
    plano(e, TIPOS[tipo].w + Math.max(v * 12, 120)); pon(e, tipo, c);
    if (tipo === 'volador' || tipo === 'colgante') filaPiso(e, c - 44, c + 44, 22); else guia(e, c, v, base);
  };
}
const PIEZAS = {
  bajo: reto('bajo'), alto: reto('alto'), andante: reto('andante'), rodante: reto('rodante'), volador: reto('volador'), rasante: reto('rasante'), colgante: (e, v) => { reto('colgante')(e, v); const o = e.obs[e.obs.length - 1]; o.h = e.techo - TIPOS.colgante.z; },
  doble(e, v) { camina(e, v); const c = e.hasta, sep = 62 + Math.floor(e.r() * 26); plano(e, sep + 40 + v * 12); pon(e, 'bajo', c + 13); pon(e, 'bajo', c + 13 + sep); guia(e, c + 13 + sep / 2, v, e.h, DOBLE); },
  escalon(e, v) { camina(e, v); const x = e.hasta, base = e.h; sube(e, 34 + Math.floor(e.r() * 24)); plano(e, v * 26); if (e.h > base + TREPA) guia(e, x + v * 3, v, base); },
  baja(e, v) { camina(e, v); const x = e.hasta, base = e.h; sube(e, -(34 + Math.floor(e.r() * 40))); plano(e, v * 26); for (let k = 2; k < 16; k += 4) { const z = base - 0.275 * k * k + 20; if (z > e.h + 14) ficha(e, x + 14 + v * k, z); } },
  // Pirámide: escalones chicos que se suben corriendo, cima con reto y bajada.
  escalera(e, v) {
    camina(e, v, 0.7); const n = 4 + Math.floor(e.r() * 3), x0 = e.hasta, cabe = e.h + n * 14 <= ALTURA_MAX;
    for (let k = 0; k < n; k += 1) { sube(e, cabe ? 14 : -14); plano(e, 26); }
    filaPiso(e, x0 + 13, e.hasta - 10, 26);
    if (cabe) { const c = e.hasta + v * 34, base = e.h; plano(e, v * 58); const tipo = e.r() < 0.6 ? 'andante' : 'bajo'; pon(e, tipo, c); guia(e, c, v, base); for (let k = 0; k < n; k += 1) { sube(e, -14); plano(e, 26); } }
  },
  rampa(e, v) { plano(e, respiro(e, v) * 0.6); const w = 130 + Math.floor(e.r() * 110), d = Math.floor(w * (0.24 + e.r() * 0.2)), s = e.h + d > ALTURA_MAX || (e.h > d && e.r() < 0.45) ? -1 : 1, x = e.hasta; tramo(e, w, Math.max(0, e.h + d * s)); plano(e, 40); filaPiso(e, x + 16, x + w, 26); },
  // Colina: sube, reto en la cima y baja.
  colina(e, v) {
    const w = 120 + Math.floor(e.r() * 80), d = Math.floor(w * (0.26 + e.r() * 0.16)); if (e.h + d > ALTURA_MAX) { tramo(e, 200, Math.max(0, e.h - 90)); }
    const x = e.hasta; tramo(e, w, e.h + d); const base = e.h, c = e.hasta + v * 36; plano(e, v * 60);
    const q = e.r(); if (q < 0.4) { pon(e, 'bajo', c); guia(e, c, v, base); } else if (q < 0.75) { pon(e, 'volador', c); } else filaPiso(e, x + w, x + w + v * 50, 28);
    filaPiso(e, x + 16, x + w - 8, 30); const y = e.hasta; tramo(e, w + 20, Math.max(0, e.h - d)); filaPiso(e, y + 16, y + w, 30); plano(e, v * 16);
  },
  hueco(e, v) { camina(e, v); const w = v * (13 + e.r() * (6 + Math.min(4, e.mundo))), x = e.hasta, base = e.h; hueco(e, w); if (!e.techo && e.r() < 0.35) sube(e, e.r() < 0.5 ? 26 : -30); plano(e, v * 26); guia(e, x + w / 2 + v, v, base); },
  // Islas: huecos con plataformas en medio.
  islas(e, v) {
    camina(e, v); const n = 1 + Math.floor(e.r() * Math.min(3, 1.4 + e.mundo * 0.4)), base = e.h; let ant = base;
    for (let k = 0; k <= n; k += 1) {
      const w = v * (15 + e.r() * 5), x = e.hasta; hueco(e, w); guia(e, x + w / 2 + v, v, ant);
      if (k < n) { const an = Math.round(v * (40 + e.r() * 12) * (e.paso >= FRENESI ? 0.7 : 1)), alto = Math.max(0, Math.min(ALTURA_MAX, base + Math.floor(e.r() * 5 - 2) * 12)); e.plats.push({ x: e.hasta, w: an, h: alto, isla: true, n: Math.floor(e.r() * 4) }); hueco(e, an); ant = alto; }
    }
    plano(e, v * 28);
  },
  // Camino alto: plataformas con monedas grandes; abajo queda la ruta normal con monstruos.
  alta(e, v) {
    camina(e, v); const n = 2 + Math.floor(e.r() * 2), x0 = e.hasta, an = v * 34 * (e.paso >= FRENESI ? 0.78 : 1), paso = an + v * 14, base = e.h;
    guia(e, x0 - v * 4, v, base, SALTO, true); plano(e, paso * n + v * 30);
    for (let k = 0; k < n; k += 1) { const x = x0 + k * paso; e.plats.push({ x, w: Math.round(an), h: base + 82, isla: false, n: k }); for (let q = 0; q < 3; q += 1) ficha(e, x + an * (0.3 + q * 0.27), base + 82 + 22, { valor: q === 1 ? 5 : 1 }); }
    pon(e, 'andante', x0 + paso * (n - 1) + an * 0.6);
  },
  // Resorte (hongo o nube): te lanza por encima de un hueco largo. También se pasa con doble salto.
  resorte(e, v) { camina(e, v); const c = e.hasta + 17, base = e.h; plano(e, 40); pon(e, 'resorte', c); hueco(e, v * 26); plano(e, v * 34); guia(e, c + (v * VUELO[VUELO.length - 1][0]) / 2, v, base + 10, VUELO, true); },
};
const DE_TUNEL = [['bajo', 4], ['andante', 4], ['colgante', 3], ['hueco', 2], ['rasante', 1], ['rampa', 2]];

function elegir(e, lista) {
  let total = 0; for (const [n, p] of lista) if (n !== e.previa) total += p;
  let q = e.r() * total; for (const [n, p] of lista) { if (n === e.previa) continue; q -= p; if (q < 0) return n; }
  return lista[0][0];
}
function tunel(e, v) {
  plano(e, v * 40); const n = 3 + Math.floor(e.r() * 2); e.techo = TECHO; const x = e.hasta; plano(e, v * 26); filaPiso(e, x + 30, e.hasta - 20, 28);
  for (let k = 0; k < n; k += 1) { const p = elegir(e, DE_TUNEL); PIEZAS[p](e, vEn(e, e.hasta)); e.previa = p; }
  plano(e, v * 34); e.bocas.push([x, e.hasta]); e.techo = 0; plano(e, v * 24);
}
function generar(e) {
  while (e.hasta < e.dist + DELANTE) {
    if (e.cerrado) { if (e.hasta < e.meta + 1100) plano(e, 400); else break; continue; } // recta final: piso libre hasta la meta
    const M = mundoDe(e.mundo), v = vEn(e, e.hasta), a = e.hasta / e.meta, antes = e.hasta;
    if (e.tuneles < M.tunel.length && a >= M.tunel[e.tuneles] && a < 0.82) { e.tuneles += 1; tunel(e, v); e.previa = 'tunel'; }
    else {
      const facil = e.piezas < 2; // las dos primeras piezas de cada mundo son sencillas
      let p;
      if (facil) p = e.piezas ? 'andante' : 'bajo';
      else if (e.paso < FRENESI) p = elegir(e, Object.entries(M.piezas)); // antes de los 20 min, idéntico a la v6
      else {
        // En el frenesí el orden de peligros cambia por vuelta y mandan los peligros, para que no se sienta siempre igual.
        const vuelta = Math.floor(e.mundo / MUNDOS.length), foco = ['hueco', 'islas', 'volador', 'rodante', 'escalera', 'alto'][vuelta % 6];
        const peligro = { hueco: 1, islas: 1, doble: 1, alto: 1, rodante: 1, volador: 1, rasante: 1 };
        p = elegir(e, Object.entries(M.piezas).map(([k, w]) => [k, w * (k === foco ? 2.2 : 1) * (peligro[k] ? 1.7 : 0.55)]));
      }
      PIEZAS[facil && !M.piezas[p] ? 'bajo' : p](e, v); e.previa = p;
    }
    e.piezas += 1;
    // Escudo en el aire, entre un reto y el siguiente (si aún no tienes 3). En el frenesí no aparecen escudos nuevos.
    const s = segEn(e, e.hasta - 30);
    if (e.paso < FRENESI && e.escudos < MAX_ESCUDOS && e.mundo + e.piezas > 4 && !s.hueco && !s.techo && e.hasta > antes && e.r() < 0.13) { plano(e, v * 30); e.monedas.push({ x: e.hasta - v * 14, z: e.h + 86, escudo: true }); }
    // Última pieza: la meta se recorre si salió larga.
    if (e.hasta > e.meta - MARGEN_META) { e.cerrado = true; e.meta = Math.max(e.meta, Math.round(e.hasta + MARGEN_META)); }
  }
}

// ---------- Un paso ----------
// Lo que acaba de pasar y dónde: el dibujo lo usa para chispas, polvo y letreros (se olvida al segundo).
const suceso = (e, tipo, x, z, n = 0) => { e.sucesos.push({ p: e.paso, tipo, x, z, n }); if (e.sucesos.length > 12) e.sucesos.shift(); };
const choca = (ax, az, aw, ah, bx, bz, bw, bh) => ax < bx + bw && ax + aw > bx && az < bz + bh && az + ah > bz;

function saltar(e) {
  if (e.piso || (e.saltos === 0 && e.aire <= 7)) { e.vz = SUBE; e.saltos = 1; e.piso = false; e.aire = 9; e.ultimo = 'salto'; suceso(e, 'salto', e.dist + JX + JW / 2, e.z); return true; }
  if (e.saltos < 2) { e.vz = SUBE2; e.saltos = 2; e.ultimo = 'doble'; suceso(e, 'doble', e.dist + JX + JW / 2, e.z); return true; }
  return false;
}
// Un golpe: gasta un escudo o termina la partida (primero se ve la caída).
function golpe(e, motivo) {
  if (e.escudos > 0) { e.escudos -= 1; e.ultimo = 'salvado'; suceso(e, 'salvado', e.dist + JX + JW / 2, e.z + JH / 2); return true; }
  suceso(e, 'golpe', e.dist + JX + JW / 2, e.z + JH / 2); e.vidas = 0; e.fase = 'cae'; e.tf = 0; e.vz = motivo === 'hueco' ? 17.5 : 9.5; e.piso = false; e.ultimo = motivo; e.motivo = motivo; return false;
}

export function avanzar(e, a) {
  if (e.fin) return;
  e.ultimo = null;
  if (e.fase === 'cae') { // caída final: el mundo se detiene
    e.vz -= GRAVEDAD; e.z += e.vz; e.tf += 1; e.paso += 1; if (e.tf >= CAE_PASOS || e.paso >= PASOS_MAX) e.fin = true;
    return;
  }
  generar(e);
  if (e.fase === 'entra') { e.tf += 1; if (e.tf >= ENTRA_PASOS) { e.fase = 'corre'; e.tf = 0; } }
  if (e.fase === 'meta') {
    e.tf += 1;
    if (e.tf >= META_PASOS) { e.mundo += 1; entrar(e); generar(e); e.ultimo = 'mundo'; }
  } else if (a === 1 && !saltar(e)) e.espera = 8; // tocar justo antes de caer también cuenta

  const vel = velocidad(e); e.t += e.fase === 'meta' ? 0 : 1;
  e.dist += vel; const cx = e.dist + JX + JW / 2;
  const zAntes = e.z;
  if (e.piso) {
    let g = apoyo(e, cx, e.z, TREPA); if (g === null) g = apoyo(e, cx - 9, e.z, TREPA) ?? apoyo(e, cx + 9, e.z, TREPA);
    if (g !== null && g >= e.z - TREPA - 1 && g <= e.z + TREPA) e.z = g; // sigue rampas y escalones chicos
    else if (g === null || g < e.z) { e.piso = false; e.vz = 0; e.saltos = 0; e.aire = 0; }
  }
  if (!e.piso) {
    e.aire += 1; e.vz -= GRAVEDAD; e.z += e.vz;
    const t = techoEn(e, cx); if (t !== null && e.z + JH > t) { e.z = Math.max(t - JH, e.z - 12); if (e.vz > 0) e.vz = 0; }
    if (e.vz <= 0) {
      let g = null; for (const dx of [0, -9, 9]) { const q = apoyo(e, cx + dx, zAntes, 1); if (q !== null && (g === null || q > g)) g = q; }
      if (g !== null && e.z <= g && e.z >= g - TREPA - 12) { e.z = g; e.vz = 0; e.piso = true; e.saltos = 0; if (e.aire > 12) suceso(e, 'cae', cx, g); e.aire = 0; if (e.espera > 0) { e.espera = 0; saltar(e); } else if (!e.ultimo) e.ultimo = 'cae'; }
    }
  }
  if (e.espera > 0) e.espera -= 1;
  if (e.intocable > 0) e.intocable -= 1;
  // Pared: un escalón alto de frente.
  const frente = sueloEn(e, cx + 11);
  if (frente !== null && frente > e.z + TREPA && e.fase !== 'meta') {
    const gratis = e.intocable > 0; if (!gratis && !golpe(e, 'pared')) { e.paso += 1; return; }
    e.z = frente; e.vz = 7; e.piso = false; e.saltos = 0; e.aire = 9; e.intocable = Math.max(e.intocable, 50);
  }
  // Hueco: caíste.
  if (e.z < nivelEn(e, cx) - 150) {
    if (!golpe(e, 'hueco')) { e.paso += 1; return; }
    e.vz = 16.5; e.saltos = 0; e.aire = 9; e.piso = false; e.intocable = 90;
  }

  // Caja del jugador con 3 px de margen para que se sienta justo.
  const jx = e.dist + JX;
  for (const o of e.obs) {
    if (o.k) { o.x = o.m - o.w / 2 + Math.max(-110, Math.min(110, (o.m - cx) * o.k)); if (o.tipo === 'andante' || o.tipo === 'rodante') o.z = nivelEn(e, o.x + o.w / 2); }
    if (!o.roto && choca(jx + 3, e.z + 3, JW - 6, JH - 6, o.x + 2, o.z, o.w - 4, o.h - 2)) {
      if (o.tipo === 'resorte') { if (e.vz <= 0) { e.vz = REBOTE; e.piso = false; e.saltos = 1; e.aire = 9; e.ultimo = 'rebote'; o.uso = e.paso; suceso(e, 'salto', cx, e.z); } }
      else if (o.pisable && e.vz < 0 && zAntes >= o.z + o.h - 11) { o.roto = 'pisado'; o.uso = e.paso; e.vz = PISOTON; e.piso = false; e.saltos = 1; e.aire = 9; e.puntos += 3; e.pisados += 1; e.ultimo = 'pisoton'; suceso(e, 'pisoton', o.x + o.w / 2, o.z + o.h, 3); }
      else if (e.intocable === 0) { if (!golpe(e, 'monstruo')) { o.culpable = true; e.paso += 1; return; } o.roto = 'escudo'; o.uso = e.paso; e.intocable = 30; }
    }
    if (!o.pasado && o.x + o.w < jx) { o.pasado = true; if (!o.roto && o.tipo !== 'resorte') e.puntos += 1; }
  }
  for (const m of e.monedas) {
    if (m.tomada || !choca(jx - 2, e.z - 2, JW + 4, JH + 4, m.x - 9, m.z - 9, 18, 18)) continue;
    m.tomada = true;
    if (m.escudo) { e.escudos = Math.min(MAX_ESCUDOS, e.escudos + 1); e.ultimo = 'escudo'; suceso(e, 'escudo', m.x, m.z); }
    else { e.puntos += m.valor; suceso(e, 'moneda', m.x, m.z, m.valor); if (!e.ultimo || e.ultimo === 'cae') e.ultimo = m.valor > 1 ? 'gema' : 'moneda'; }
  }
  if (e.fase === 'corre' && cx >= e.meta) { e.fase = 'meta'; e.tf = 0; const premio = e.paso < FRENESI ? 25 : 50 + 25 * Math.floor(e.mundo / MUNDOS.length); e.puntos += premio; if (e.paso < FRENESI && e.escudos < MAX_ESCUDOS) e.escudos += 1; e.ultimo = 'meta'; suceso(e, 'meta', e.meta, e.z + 60, premio); }

  // La cámara sigue la altura del camino, con calma.
  const mira = (nivelEn(e, cx) + nivelEn(e, cx + 130)) / 2; e.cam += (mira - e.cam) * 0.06;
  if (e.paso % 30 === 0) { // limpia lo que ya quedó atrás
    const x = e.dist - DETRAS; e.segs = e.segs.filter((s) => s.x + s.w > x); e.plats = e.plats.filter((p) => p.x + p.w > x);
    e.obs = e.obs.filter((o) => o.x + o.w > e.dist - 60); e.monedas = e.monedas.filter((m) => !m.tomada && m.x > e.dist - 30);
  }
  e.paso += 1;
  if (e.paso >= PASOS_MAX) { e.fin = true; e.completo = true; }
}
