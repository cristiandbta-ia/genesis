// Persever Z · llegada, posiciones de la carrera y tabla general. Dos columnas que se ajustan a 30, 25 o 20 autos; tú vas resaltado, los tres ases llevan estrella y los eliminados salen en rojo.
import * as M from './marco.js';
import { rgb, mez32, TRAMA, suave, limite, azarFijo } from './marco.js';
import { C, CROMO, FUEGO, HIELO, FLOR, panel, marco, icono, bandera, brillo, R, RA, P, O, L, texto, ancho, cabe, entra, aparece } from './ui.js';
import { MAPAS, pilotosDe, CARRERAS, ELIMINA } from '../datos.js';
import { JUGADOR, puntosDe } from '../sim.js';
import { esAs } from './tablero.js';

const LUGAR = (n) => `${n}º`, PUNTOS = (n) => (n === 1 ? 'PUNTO' : 'PUNTOS');
export const reloj = (p) => { const c = Math.round((p * 100) / 60), m = Math.floor(c / 6000), s = Math.floor(c / 100) % 60; return `${m}:${String(s).padStart(2, '0')}.${String(c % 100).padStart(2, '0')}`; }; // pasos → 1:08.42
export function oscurecer() { // deja la foto de la carrera como fondo de las tablas: oscura, violeta y tramada
  const { W, H, px } = M, a = rgb(16, 8, 40), b = rgb(46, 18, 84); for (let y = 0; y < H; y += 1) { const c = mez32(a, b, Math.round((y / H) * 32)), t = (y & 3) << 2; for (let x = 0; x < W; x += 1) { const i = y * W + x; px[i] = mez32(px[i], c, TRAMA[t | (x & 3)] < 8 ? 25 : 27); } }
}

// ---------- confeti que cae por la pantalla (llegada y fiesta)
const PAPEL = (() => { const r = azarFijo(33); return Array.from({ length: 90 }, () => [r() * 400 - 20, r() * 700, 0.8 + r() * 1.6, r() * 6.3, 2.2 + r() * 2.6, Math.floor(r() * 6)]); })(), TINTES = [C.mag, C.cian, C.oro, C.verde, C.nar, C.blanco];
export function confeti(t, k = 1) { PAPEL.forEach(([x, y, v, f, g, c], i) => { if (i > PAPEL.length * k) return; const yy = ((y + t * v * 1.5) % 700) - 40 - Math.max(0, (1 - t / 40)) * 500, w = g * Math.abs(Math.cos(t * 0.09 * v + f)); R(x + Math.sin(t * 0.03 + f) * 14, yy, Math.max(0.8, w), g * 0.8, w > g * 0.5 ? TINTES[c] : mez32(TINTES[c], C.tinta, 10)); }); }

// ---------- cruzas la meta: el auto sigue solo y aparece tu lugar
export function llegada(e, t, vis) {
  const n = e.posFinal, bien = e.motivo === 'meta' || e.motivo === 'tiempo', gana = n === 1 && bien, pts = puntosDe(e, n), k = aparece(t, 0, 14); const F = M.AN, y0 = M.ACOSTADO ? 20 : 128; RA(0, y0, F, 214 * k, C.tinta, 21); R(0, y0, F * k, 2, gana ? C.oro : C.cian); R(F - F * k, y0 + 212 * k, F, 2, gana ? C.oro : C.mag); if (M.ACOSTADO) M.origen(F / 2 - 180, -108); if (gana || (n <= 3 && bien)) confeti(t, n === 1 ? 1 : 0.5);
  const tit = { meta: gana ? '¡GANASTE!' : '¡META!', tiempo: '¡TIEMPO!', vidas: 'AUTO DESTRUIDO', gasolina: 'SIN GASOLINA' }[e.motivo] || '¡META!', tam = tit.length > 10 ? 27 : 40; texto(tit, 180 - (1 - entra(t, 2, 18)) * 340, 146 + (40 - tam) / 2, { t: tam, g: 0.23, i: 0.18, al: 'c', c: bien ? (gana ? FUEGO : CROMO) : FLOR, b: C.tinta, bg: 3, so: C.morado, sf: 3.4 });
  if (t > 16) { const s = 1 + (1 - Math.min(1, (t - 16) / 10)) * 1.2; texto(LUGAR(n), 180, 202 - (s - 1) * 30, { t: 60 * s, g: 0.21, i: 0.14, al: 'c', c: n === 1 ? FUEGO : n <= 3 ? FLOR : HIELO, b: C.tinta, bg: 3.4, so: n === 1 ? rgb(150, 50, 20) : C.morado, sf: 4 }); }
  if (t > 34) { const v = Math.round(pts * suave((t - 34) / 26)); texto(`+${v} ${PUNTOS(pts)}`, 180, 280, { t: 18, g: 0.21, al: 'c', c: C.oro, b: C.tinta, bg: 2 }); texto(e.motivo === 'meta' ? `${reloj(e.carreraT)} · ${e.adel} REBASES` : `${e.adel} REBASES`, 180, 306, { t: 9.4, g: 0.19, al: 'c', c: C.blanco, b: C.tinta, bg: 1.4 }); if (e.mejorV) texto(`MEJOR VUELTA ${reloj(e.mejorV)}`, 180, 323, { t: 7.4, g: 0.18, al: 'c', c: C.cian, b: C.tinta, bg: 1.4 }); } vis.aviso = null; M.origen(); if (t > 84 && !M.ACOSTADO) pista('TOCA PARA VER LA TABLA', t);
}
const pista = (tx, t, y = 616) => { const u = 0.5 + 0.5 * Math.sin(t * 0.14); texto(tx, 180, y, { t: 8.6, g: 0.19, al: 'c', c: mez32(C.gris, C.blanco, Math.round(u * 32)), b: C.tinta, bg: 1.4 }); };

// ---------- filas
const Y0 = 82, ANCHO = 168; let N = 30, FILA = 28.6, COL = 15;
const medir = (n) => { N = n; COL = Math.ceil(n / 2); FILA = Math.min(35, 430 / COL); };
const sitio = (i) => [i < COL ? 8 : 184, Y0 + (i % COL) * FILA];
function fila(e, k, i, x, y, der, t, { cambio = 0, lider = false, sale = 0, as = false } = {}) { // k: piloto; i: lugar (0 = primero); sale: 0 a 1, eliminado
  const yo = k === JUGADOR, p = yo ? null : pilotosDe(e)[k], h = FILA - 3, metal = i === 0 ? C.oro : i === 1 ? C.plata : i === 2 ? C.bronce : null, rojo = sale > 0;
  if (yo) { brillo(x + ANCHO / 2, y + h / 2, 60, rojo ? C.rojo : C.mag, 0.3 + 0.1 * Math.sin(t * 0.12)); panel(x, y, ANCHO, h, { f: rojo ? [rgb(200, 34, 50), rgb(96, 20, 56)] : [rgb(236, 44, 170), rgb(120, 40, 190)], k: 32, b: C.blanco, g: 1.3, c: 4 }); marco(x, y, ANCHO, h, rojo ? C.rojo : C.mag, t, 4); } else panel(x, y, ANCHO, h, { f: rojo ? mez32(C.noche, C.rojo, Math.round(9 * sale)) : metal ? mez32(C.noche, metal, 5) : i % 2 ? C.noche : C.panel, k: 27, b: rojo ? mez32(C.rojo, C.tinta, 14) : metal ? mez32(metal, C.tinta, 14) : null, g: 1, c: 4 });
  if (metal) { O(x + 14, y + h / 2, 9.4, mez32(metal, C.tinta, 12)); O(x + 14, y + h / 2, 8, metal); texto(String(i + 1), x + 14.3, y + h / 2 - 5, { t: 10, g: 0.21, al: 'c', c: C.tinta }); } else texto(String(i + 1), x + 21, y + h / 2 - 4.6, { t: 9.4, g: 0.19, al: 'd', c: yo ? C.blanco : C.gris, tab: true });
  if (yo) { P([x + 27, y + h / 2 - 5, x + 35, y + h / 2, x + 27, y + h / 2 + 5], C.oro); texto('TÚ', x + 42, y + h / 2 - 5.4, { t: 11, g: 0.23, c: C.blanco, so: rgb(90, 20, 90), sf: 1.2 }); } else { bandera(p.pais, x + 27, y + h / 2 - 4.6, 13.6, 9.2); texto(p.nombre, x + 46, y + h / 2 - 4.2, { t: 8.4, g: 0.19, c: rojo ? mez32(C.gris, C.rojo, 10) : metal ? C.blanco : mez32(C.gris, C.blanco, 18) }); } let xi = x + 46 + ancho(yo ? 'TÚ' : p.nombre, { t: yo ? 11 : 8.4, g: 0.19 }) + 9; if (as) { icono('estrella', xi, y + h / 2, 4.4, rojo ? mez32(C.oro, C.tinta, 12) : C.oro); xi += 12; } if (lider) icono('corona', xi + 1, y + h / 2, 5.4, C.oro);
  if (sale > 0.5) { texto('FUERA', x + ANCHO - 7, y + h / 2 - 4.2, { t: 8.6, g: 0.21, al: 'd', c: yo ? C.blanco : C.rojo }); if (!yo) L(x + 44, y + h / 2, x + 50 + ancho(p.nombre, { t: 8.4, g: 0.19 }), y + h / 2, C.rojo, 1.2); return; }
  texto(der, x + ANCHO - (cambio ? 20 : 7), y + h / 2 - 4.8, { t: 9.6, g: 0.2, al: 'd', c: yo ? C.blanco : metal || C.blanco, tab: true }); if (cambio) { icono(cambio > 0 ? 'sube' : 'baja', x + ANCHO - 11, y + h / 2, 4.4, cambio > 0 ? C.verde : C.rojo); }
}
function encabezado(t, a, b) { const u = entra(t, 0, 18); RA(0, 0, 360, 70, C.tinta, 20); R(0, 70, 360, 1.6, C.mag); R(0, 72.6, 360, 0.8, C.cian); texto(a, 180 - (1 - u) * 340, 14, { t: 24, g: 0.22, i: 0.17, al: 'c', c: CROMO, b: C.tinta, bg: 2.4, so: C.morado, sf: 2.4 }); texto(b, 180 + (1 - u) * 340, 50, { t: 8.6, g: 0.19, al: 'c', c: C.oro }); }
function pie(t, desde, n, borde) { const y = 520 + (1 - entra(t, desde, 16)) * 130; panel(14, y, 332, 82, { f: [C.panel, C.noche], k: 31, b: borde, g: 1.6, c: 7 }); texto(LUGAR(n), 74, y + 18, { t: 44, g: 0.21, i: 0.14, al: 'c', c: n === 1 ? FUEGO : n <= 3 ? FLOR : HIELO, b: C.tinta, bg: 2.4 }); return y; }

// Tabla de la carrera: puntos por lugar
export function resultado(e, t) {
  const n = e.orden.length; medir(n); encabezado(t, 'POSICIONES', e.modo === 0 ? `CARRERA ${e.ronda + 1} DE ${CARRERAS} · ${MAPAS[e.mapa].nombre}` : `${MAPAS[e.mapa].nombre} · 5 VUELTAS`); let yo = null;
  e.orden.forEach((k, i) => { const d = 4 + (n - 1 - i) * (34 / n), u = entra(t, d, 14); if (t < d) return; const [x, y] = sitio(i), xx = x + (1 - u) * (i < COL ? -190 : 190); if (k === JUGADOR) { yo = [k, i, xx, y]; return; } fila(e, k, i, xx, y, `+${puntosDe(e, i + 1)}`, t, { as: esAs(e, k) }); }); if (yo) fila(e, yo[0], yo[1], yo[2], yo[3], `+${puntosDe(e, yo[1] + 1)}`, t);
  if (t > 36) { const p = e.posFinal, y = pie(t, 36, p, C.mag), rec = e.motivo === 'meta'; texto(`+${puntosDe(e, p)} ${PUNTOS(puntosDe(e, p))}`, 138, y + 13, { t: 17, g: 0.21, c: C.oro }); texto(rec ? `${reloj(e.carreraT)} · ${e.adel} REBASES` : `${e.adel} REBASES`, 138, y + 40, { t: 9, g: 0.19, c: C.blanco }); texto(p === 1 ? '¡CARRERA GANADA!' : p <= 3 ? '¡PODIO!' : p <= 10 ? 'ENTRE LOS 10 MEJORES' : 'GUARDA REBUFO Y SUÉLTALO AL REBASAR', 138, y + 60, { t: p <= 10 ? 8 : 6.8, g: 0.18, c: C.cian }); }
  if (t > 44) pista(e.modo === 0 ? 'TOCA PARA VER LA GENERAL' : 'TOCA PARA SEGUIR', t);
}

// Tabla general: las filas se acomodan de su lugar anterior al nuevo mientras suben los puntos; luego cae el corte
const CORRE0 = 26, CORRE = 42, CORTE0 = 74;
export function general(e, t) {
  const ultima = e.ronda >= CARRERAS - 1, n = e.ordenG.length, corta = e.salen.length > 0; medir(n); encabezado(t, ultima ? 'TABLA FINAL' : 'TABLA GENERAL', ultima ? 'DESPUÉS DE LAS 3 CARRERAS' : `VAN ${e.ronda + 1} DE ${CARRERAS} CARRERAS · SALEN LOS ${ELIMINA} CON MENOS PUNTOS`);
  const antes = e.ordenAntes.length ? e.ordenAntes.filter((k) => e.ordenG.includes(k)) : null, u = suave((t - CORRE0) / CORRE), gano = {}; e.orden.forEach((k, i) => { gano[k] = puntosDe(e, i + 1); }); let yo = null; const lista = [...e.ordenG]; if (antes && u < 1) lista.sort((a, b) => antes.indexOf(b) - antes.indexOf(a));
  for (const k of lista) { const i = e.ordenG.indexOf(k), j = antes ? antes.indexOf(k) : i, a = sitio(j), b = sitio(i), x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u, pts = Math.round(e.gral[k] - gano[k] * (1 - u)), ap = antes ? 1 : entra(t, 2 + i * (24 / n), 14), xx = x + (1 - ap) * (i < COL ? -190 : 190), sale = corta && i >= n - ELIMINA ? limite((t - CORTE0 - (i - n + ELIMINA) * 5) / 8, 0, 1) : 0, q = [k, u > 0.5 ? i : j, xx, y, String(pts), t, { cambio: antes && u > 0.6 ? Math.sign(j - i) : 0, lider: i === 0 && u > 0.9, sale, as: esAs(e, k) }]; if (k === JUGADOR) { yo = q; continue; } fila(e, ...q); } if (yo) fila(e, ...yo);
  if (corta && t > CORTE0 - 8) { const [x, y] = sitio(n - ELIMINA), w = ANCHO * aparece(t, CORTE0 - 8, 12), on = Math.floor(t / 8) % 2; brillo(x + w / 2, y - 1.6, 40, C.rojo, 0.4); R(x, y - 2.6, w, 2.2, on ? C.blanco : C.rojo); if (t > CORTE0) { panel(x + ANCHO / 2 - 28, y - 8, 56, 13, { f: C.rojo, k: 32, c: 3 }); texto('CORTE', x + ANCHO / 2, y - 4.6, { t: 7, g: 0.21, al: 'c', c: C.blanco }); } }
  if (t > CORTE0 + 6) { const p = e.ordenG.indexOf(JUGADOR) + 1, l = e.ordenG[0], y = pie(t, CORTE0 + 6, p, e.eliminado ? C.rojo : p === 1 ? C.oro : C.cian), mios = e.gral[JUGADOR], iguales = e.ordenG.some((k) => k !== JUGADOR && e.gral[k] === mios); texto(`${mios} ${PUNTOS(mios)}`, 138, y + 13, { t: 17, g: 0.21, c: e.eliminado ? C.rojo : C.oro });
    if (iguales) { panel(282, y + 13, 56, 17, { f: C.morado, k: 32, c: 4 }); texto('EMPATE', 310, y + 17.6, { t: 7.8, g: 0.2, al: 'c', c: C.blanco }); }
    if (e.eliminado) { texto('QUEDASTE ELIMINADO', 138, y + 40, { t: 10, g: 0.2, c: C.blanco }); const salvo = e.ordenG[n - ELIMINA - 1], falta = e.gral[salvo] - mios; cabe(falta ? `TE QUEDASTE A ${falta} ${PUNTOS(falta)} DE SEGUIR` : `EMPATE CON ${pilotosDe(e)[salvo].nombre}, QUE LLEGÓ ANTES`, 138, y + 60, 198, { t: 7, g: 0.18, c: C.gris }); }
    else { const seg = e.ordenG[1], difer = p === 1 ? mios - e.gral[seg] : e.gral[l] - mios; if (p === 1) { icono('corona', 146, y + 45, 6.4, C.oro); cabe(ultima ? (difer ? '¡ERES CAMPEÓN!' : '¡CAMPEÓN POR DESEMPATE!') : difer ? `LE SACAS ${difer} A ${pilotosDe(e)[seg].nombre}` : `EMPATAS CON ${pilotosDe(e)[seg].nombre}`, 159, y + 41, 178, { t: 8.6, g: 0.19, c: C.blanco }); } else { bandera(pilotosDe(e)[l].pais, 138, y + 40, 13.6, 9.2); cabe(`${pilotosDe(e)[l].nombre} ${ultima ? (difer ? 'GANA LA COPA' : 'GANA EL DESEMPATE') : `LIDERA CON ${e.gral[l]}`}`, 157, y + 41, 180, { t: 8.4, g: 0.19, c: C.blanco }); }
      const margen = corta ? mios - e.gral[e.salen[0]] : 0, apura = corta && p > n - ELIMINA - 5; cabe(ultima ? `EN TOTAL: ${e.rebases} REBASES` : apura ? `${margen ? `¡TE SALVASTE POR ${margen}!` : '¡TE SALVÓ EL DESEMPATE!'} SIGUE ${MAPAS[e.mapas[e.ronda + 1]].nombre}` : `SIGUE: ${MAPAS[e.mapas[e.ronda + 1]].nombre} · QUEDAN ${n - ELIMINA} AUTOS`, 138, y + 60, 198, { t: 7.2, g: 0.18, c: apura ? C.nar : C.cian }); } }
  if (t > 96) pista(e.eliminado || ultima ? 'TOCA PARA SEGUIR' : 'TOCA PARA LA SIGUIENTE CARRERA', t);
}
export { pista, limite };
