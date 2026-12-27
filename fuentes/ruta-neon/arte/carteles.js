// Persever Z · postales de las seis pistas, el sorteo del campeonato y la presentación de cada carrera sobre su parrilla.
import * as M from './marco.js';
import { rgb, mez32, mod, limite, suave, TRAMA } from './marco.js';
import * as B from './almacen.js';
import { escena, libreaDe, listaDe, capasDe } from './escena.js';
import { C, CROMO, FUEGO, HIELO, FLOR, panel, icono, bandera, brillo, R, RA, L, texto, ancho, entra, aparece } from './ui.js';
import { dibujaTrazo, esAs } from './tablero.js';
import { MAPAS, pilotosDe, CARRERAS, ELIMINA } from '../datos.js';
import { JUGADOR, PREVIA_PASOS, CUADROS, autosEnPista, puntosDe } from '../sim.js';

// color de cada pista en los menús, y de dónde se toma su postal: [distancia, hora, desde qué altura se recorta]
export const TINTE = [C.nar, C.verde, C.mag, rgb(110, 190, 255), rgb(255, 86, 40), rgb(255, 170, 40)];
export const VISTA = [[4300, 0.22, 226], [16300, 0.78, 192], [7100, 0.12, 226], [6100, 0.36, 196], [1500, 0.22, 176], [13300, 0.72, 186]];
export const POSTAL_W = 332, POSTAL_H = 112;
const POSTAL = new Array(MAPAS.length).fill(null), CHICA = new Array(MAPAS.length).fill(null); let turno = 0;
const pocos = (k) => { const l = []; for (let q = 0; q < 5; q += 1) { const a = libreaDe(q * 3 + k); l.push({ z: 460 + q * 620, lat: ((q * 2) % 3 - 1) * 560, id: a.id, c: a.c, vel: 20 }); } return l; };
function hacerPostal(k) {
  const m = MAPAS[k], [d, h, PY] = VISTA[k], { S } = M; M.recortar(Math.round((PY + POSTAL_H) * S) + 40); escena({ m, dist: d, x: 0, hora: h, t: 240, autos: pocos(k), mio: false, vel: 10, calidad: 1, sube: 300 }); M.recortar();
  const w = Math.round(POSTAL_W * S), hh = Math.round(POSTAL_H * S), x0 = Math.round(14 * S), y0 = Math.round(PY * S), p = new Uint32Array(w * hh); for (let y = 0; y < hh; y += 1) p.set(M.px.subarray((y0 + y) * M.W + x0, (y0 + y) * M.W + x0 + w), y * w); POSTAL[k] = { w, h: hh, d: p };
  // la chica: el centro de la postal a la mitad, promediando de a cuatro
  const cw = Math.round(53 * S), ch = Math.round(56 * S), c = new Uint32Array(cw * ch), cx = (w >> 1) - cw; for (let y = 0; y < ch; y += 1) for (let x = 0; x < cw; x += 1) { const i = Math.min(hh - 2, y * 2) * w + cx + x * 2, a = p[i], b = p[i + 1], e = p[i + w], f = p[i + w + 1]; c[y * cw + x] = mez32(mez32(a, b, 16), mez32(e, f, 16), 16); } CHICA[k] = { w: cw, h: ch, d: c };
}
export const olvidarPostales = () => { POSTAL.fill(null); CHICA.fill(null); };
// Rehace una postal por llamada mientras se siguen forjando dibujos; borra el lienzo: va antes de pintar la pantalla.
export function atenderPostales(todas = false) { for (let q = 0; q < MAPAS.length; q += 1) if (!POSTAL[q]) { hacerPostal(q); if (!todas) return; } if (B.pendientes() > 0 && mod(turno += 1, 24) === 0) hacerPostal((turno / 24) % MAPAS.length); }
export const pedirPostales = (orden) => { for (const k of orden) B.pedirPista(listaDe(MAPAS[k]).filter((q) => q.w > VISTA[k][0] - 100 && q.w < VISTA[k][0] + 5000), capasDe(MAPAS[k])); };
function pega(s, x, y, w, h, { sy = 0, corte = 5, apaga = 0, tinte = 0 } = {}) { // imagen con esquinas cortadas; sy: fila de la imagen donde empieza; se repite hacia abajo
  if (!s) return; const { S, W, H, px } = M, x0 = Math.round(x * S), y0 = Math.round(y * S), an = Math.min(s.w, Math.round(w * S)), al = Math.round(h * S), ce = Math.round(corte * S); for (let j = 0; j < al; j += 1) { const yy = y0 + j; if (yy < 0 || yy >= H) continue; const co = Math.max(0, ce - j, ce - (al - 1 - j)), a = Math.max(0, x0 + co), b = Math.min(W, x0 + an - co), f = mod(Math.round(sy * S) + j, s.h) * s.w; if (b <= a) continue; if (!apaga) px.set(s.d.subarray(f + a - x0, f + b - x0), yy * W + a); else for (let i = a; i < b; i += 1) px[yy * W + i] = mez32(s.d[f + i - x0], tinte, apaga); }
}
export const postal = (k, x, y, h = POSTAL_H, o = {}) => pega(POSTAL[k], x, y, POSTAL_W, h, o);
export const chica = (k, x, y, o = {}) => pega(CHICA[k], x, y, 53, 56, o);
export const hayPostal = (k) => Boolean(POSTAL[k]);
// fondo de los menús: violeta tramado con líneas que corren
export function fondoMenu(t, a = rgb(20, 10, 46), b = rgb(58, 22, 92)) { for (let y = 0; y < M.H; y += 1) M.px.fill(mez32(a, b, Math.min(32, Math.round((y / M.H) * 32 + (TRAMA[(y & 3) << 2] - 7) / 16))), y * M.W, (y + 1) * M.W); for (let k = 0; k < 15; k += 1) L(k * 40 - 130 + mod(t * 0.3, 40), 640, k * 40 + 60 + mod(t * 0.3, 40), 0, mez32(b, C.morado, 12), 1); }

// ---------- sorteo: tres ventanas que giran y se detienen en las pistas del campeonato
const PARA = [46, 88, 130], VH = 132;
export function sorteo(e, t) {
  if (t < 3) atenderPostales(true); else { const k = e.mapas.find((q) => !POSTAL[q]); if (k !== undefined) hacerPostal(k); } /* si cambió la finura a medio sorteo, se rehacen */ fondoMenu(t); const u = entra(t, 0, 16); RA(0, 0, 360, 74, C.tinta, 20); R(0, 74, 360, 1.6, C.mag); R(0, 76.6, 360, 0.8, C.cian); texto('EL SORTEO', 180 - (1 - u) * 340, 14, { t: 27, g: 0.22, i: 0.17, al: 'c', c: CROMO, b: C.tinta, bg: 2.4, so: C.morado, sf: 2.4 }); texto('3 DE LAS 6 PISTAS, AL AZAR', 180 + (1 - u) * 340, 54, { t: 8.6, g: 0.19, al: 'c', c: C.oro });
  e.mapas.forEach((k, i) => {
    const y = 92 + i * (VH + 14), h = VH, ya = t >= PARA[i], q = t - PARA[i], c = ya ? TINTE[k] : C.sombra; if (ya && q < 16) brillo(180, y + h / 2, 210, TINTE[k], 0.8 * (1 - q / 16)); panel(12, y - 2, 336, h + 4, { f: C.tinta, k: 32, b: c, g: 2, c: 7 });
    if (!ya) { const v = Math.min(1, t / 16) * (PARA[i] - t < 16 ? 0.35 + (PARA[i] - t) / 24 : 1), d = (t * 23 * v) / POSTAL_H, n = Math.floor(d), f = d - n; for (let w = 0; w < 2; w += 1) { const yy = (w - f) * POSTAL_H, a = Math.max(0, yy), b = Math.min(POSTAL_H, yy + POSTAL_H); if (b > a) postal(mod(n + w + i * 2, 6), 14, y + a, b - a, { sy: a - yy, corte: 0, apaga: 7, tinte: C.tinta }); } for (let w = 0; w < 9; w += 1) RA(14, y + mod(w * 13 + t * 9, POSTAL_H), 332, 2, C.blanco, 5); }
    else { postal(k, 14, y); if (q < 7) RA(14, y, 332, POSTAL_H, C.blanco, Math.round(26 * (1 - q / 7))); }
    RA(14, y + POSTAL_H - 2, 332, h - POSTAL_H + 2, C.tinta, 28); R(14, y + POSTAL_H - 2, 332, 1.6, c); texto(`${i + 1}`, 32, y + 12, { t: 24, g: 0.22, al: 'c', c: ya ? FUEGO : C.gris, b: C.tinta, bg: 2.4 });
    if (ya) { const g = entra(q, 0, 14), m = MAPAS[k]; texto(m.nombre, 26 - (1 - g) * 200, y + POSTAL_H - 24, { t: 30, g: 0.23, i: 0.17, c: [C.blanco, C.blanco, mez32(c, C.blanco, 14), c], b: C.tinta, bg: 2.6, so: C.tinta, sf: 2 }); texto(m.lema, 28, y + POSTAL_H + 9, { t: 7.4, g: 0.18, c: C.blanco }); dibujaTrazo(m, 288, y + 8, 48, { g: 2, c: C.blanco }); } else texto('?', 180, y + 38, { t: 40, g: 0.22, al: 'c', c: C.blanco, b: C.tinta, bg: 3 });
  });
  if (t > 146) { const k = 0.5 + 0.5 * Math.sin(t * 0.14); texto('TOCA PARA IR A LA PARRILLA', 180, 544, { t: 11, g: 0.2, al: 'c', c: mez32(C.gris, C.blanco, Math.round(k * 32)), b: C.tinta, bg: 1.6 }); } const y3 = COPA_L(e) ? 570 : 576; texto(`EL 1º GANA ${puntosDe(e, 1)} PUNTOS, EL 2º ${puntosDe(e, 2)}, EL 3º ${puntosDe(e, 3)}...`, 180, y3, { t: 8, g: 0.18, al: 'c', c: C.oro, b: C.tinta, bg: 1.4 }); texto(`30 AUTOS · EN CADA CARRERA SALEN LOS ${ELIMINA} CON MENOS`, 180, y3 + 17, { t: 8, g: 0.18, al: 'c', c: C.cian, b: C.tinta, bg: 1.4 }); if (COPA_L(e)) texto('COPA LEYENDA: RIVALES MÁS RÁPIDOS, PREMIO DOBLE', 180, 604, { t: 7.4, g: 0.18, al: 'c', c: C.mag, b: C.tinta, bg: 1.4 });
}
const COPA_L = (e) => e.copa === 1;

// ---------- presentación: los datos encima del vuelo sobre la parrilla (lo dibuja la carrera). Al final se quitan y queda tu auto listo.
export function previa(e, t) {
  const m = MAPAS[e.mapa], c = TINTE[e.mapa], n = autosEnPista(e), sale = suave((t - 158) / 30), u = entra(t, 0, 20), v = entra(t, 8, 20), y0 = -sale * 200, y1 = sale * 240; if (sale >= 1) return;
  RA(0, y0, 360, 176, C.tinta, 13); RA(0, 424 + y1, 360, 216, C.tinta, 18); R(0, 176 + y0, 360 * aparece(t, 4, 20), 2, c); R(360 - 360 * aparece(t, 4, 20), 422 + y1, 360, 2, c);
  texto(e.modo === 0 ? `${e.copa ? 'COPA LEYENDA' : 'CAMPEONATO'} · CARRERA ${e.ronda + 1} DE ${CARRERAS}` : 'CARRERA RÁPIDA', 180 - (1 - u) * 300, 36 + y0, { t: 11, g: 0.2, al: 'c', c: C.oro, b: C.tinta, bg: 1.6 }); const g = m.nombre.length > 6 ? 45 : 60; texto(m.nombre, 180 + (1 - u) * 340, 70 + (60 - g) / 2 + y0, { t: g, g: 0.23, i: 0.18, al: 'c', c: CROMO, b: C.tinta, bg: 3, so: mez32(c, C.tinta, 6), sf: 4 }); texto(m.lema, 180 - (1 - u) * 300, 148 + y0, { t: 9, g: 0.19, al: 'c', c: C.blanco, b: C.tinta, bg: 1.6 });
  const x = 14 + (1 - v) * 360; panel(x, 436 + y1, 122, 126, { f: C.noche, k: 28, b: c, g: 1.4, c: 7 }); dibujaTrazo(m, x + 15, 453 + y1, 92, { g: 3.4, c: C.blanco, hasta: aparece(t, 14, 50) });
  const ases = e.rivales.filter((q) => esAs(e, q.k)).sort((a, b) => a.salio - b.salio), brilla = e.v > 2 ? ases.filter((q) => q.fino).sort((a, b) => b.v - a.v)[0] : ases.find((q) => e.forma[q.k] === Math.max(...e.forma)), luego = e.modo === 0 && e.ronda > 0;
  const f = [['cuadros', `${m.vueltas} VUELTAS · SALES ${n}º`, C.blanco], ['gas', `GASOLINA PARA ${CUADROS} VUELTAS`, C.nar], luego && ases.length ? ['estrella', `${ases.length > 1 ? 'ASES' : 'AS'}: SALE${ases.length > 1 ? 'N' : ''} ${ases.map((q) => `${q.salio}º`).join(', ').replace(/, (\S+)$/, ' Y $1')}`, C.oro] : ['llave', 'PITS TRAS LA CURVA 3', C.cian], ...(e.modo === 0 && e.ronda < 2 ? [['baja', e.v === 1 ? `SALEN LOS ÚLTIMOS ${ELIMINA}` : `SALEN LOS ${ELIMINA} CON MENOS`, C.rojo]] : e.modo === 0 ? [['copa', 'LA ÚLTIMA: AQUÍ SE DECIDE', C.oro]] : [['copa', 'GANA Y CELEBRA EN LA PISTA', C.oro]])]; f.forEach(([ic, tx, q], k) => { const y = 439 + k * 16.4 + y1, xx = 148 + (1 - entra(t, 12 + k * 5, 18)) * 360; icono(ic, xx + 8, y + 5, 7, q); texto(tx, xx + 21, y + 1, { t: 8.2, g: 0.18, c: C.blanco, b: C.tinta, bg: 1.4 }); });
  const xx = 148 + (1 - entra(t, 28, 18)) * 360, y = 506 + y1; if (e.modo === 0 && e.ronda > 0) { const p = e.ordenG.indexOf(JUGADOR) + 1, l = e.ordenG[0]; panel(xx, y, 198, 56, { f: C.panel, k: 29, b: p === 1 ? C.oro : C.mag, g: 1.4, c: 5 }); texto(`VAS ${p}º`, xx + 10, y + 9, { t: 15, g: 0.21, c: p <= 3 ? FLOR : HIELO }); texto(`${e.gral[JUGADOR]} PTS`, xx + 188, y + 12, { t: 10, g: 0.2, al: 'd', c: C.blanco }); if (l === JUGADOR) { icono('corona', xx + 17, y + 40, 6, C.oro); texto('¡DEFIENDE EL LIDERATO!', xx + 30, y + 36, { t: 7.6, g: 0.18, c: C.oro }); } else { bandera(pilotosDe(e)[l].pais, xx + 10, y + 35, 13, 9); texto(e.gral[l] > e.gral[JUGADOR] ? `${pilotosDe(e)[l].nombre} TE LLEVA ${e.gral[l] - e.gral[JUGADOR]}` : `${pilotosDe(e)[l].nombre} VA IGUAL QUE TÚ`, xx + 29, y + 36, { t: 7.6, g: 0.18, c: C.oro }); } }
  else if (ases.length) { // los tres favoritos: de dónde salen y cuál viene más rápido hoy
    panel(xx, y, 198, 56, { f: C.panel, k: 29, b: C.oro, g: 1.4, c: 5 }); texto(ases.length > 2 ? 'LOS TRES ASES: LOS FAVORITOS' : 'LOS ASES: LOS FAVORITOS', xx + 10, y + 7, { t: 6, g: 0.17, c: C.oro });
    ases.forEach((q, k) => { const p = pilotosDe(e)[q.k], yy = y + 19 + k * 12, w = ancho(p.nombre, { t: 7.4, g: 0.19 }); icono('estrella', xx + 13, yy + 3.6, 4.4, C.oro); bandera(p.pais, xx + 22, yy - 0.6, 12, 8); texto(p.nombre, xx + 40, yy, { t: 7.4, g: 0.19, c: C.blanco }); if (q === brilla) { icono('flama', xx + 40 + w + 9, yy + 3.2, 5, C.nar, C.oro); texto('EN RACHA', xx + 40 + w + 17, yy + 1, { t: 5.6, g: 0.17, c: C.nar }); } texto(`SALE ${q.salio}º`, xx + 188, yy, { t: 7.4, g: 0.19, al: 'd', c: C.cian }); });
  } else { panel(xx, y, 198, 56, { f: C.panel, k: 29, b: C.sombra, g: 1.4, c: 5 }); texto('SALEN ADELANTE', xx + 10, y + 7, { t: 6.4, g: 0.17, c: C.gris }); e.rivales.slice(0, 3).forEach((q, k) => { const p = pilotosDe(e)[q.k]; texto(String(k + 1), xx + 14, y + 19 + k * 12, { t: 7.4, g: 0.2, al: 'c', c: C.oro }); bandera(p.pais, xx + 22, y + 18.4 + k * 12, 12, 8); texto(p.nombre, xx + 40, y + 19 + k * 12, { t: 7.4, g: 0.19, c: C.blanco }); }); }
  if (t > 45) { const k = 0.5 + 0.5 * Math.sin(t * 0.14); texto('TOCA PARA ARRANCAR', 180, 584 + y1, { t: 12, g: 0.2, al: 'c', c: mez32(C.gris, C.blanco, Math.round(k * 32)), b: C.tinta, bg: 1.6 }); } R(60, 606 + y1, 240, 3, C.tinta); R(60, 606 + y1, 240 * limite(t / PREVIA_PASOS, 0, 1), 3, c);
}
export { ancho };
