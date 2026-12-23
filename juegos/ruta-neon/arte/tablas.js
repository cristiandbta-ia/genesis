// Ruta Neón · llegada, tabla de posiciones de la carrera y tabla general del campeonato. Los 30 pilotos en dos columnas; tú vas resaltado.
import * as M from './marco.js';
import { rgb, mez32, TRAMA, suave, limite, azarFijo } from './marco.js';
import { C, CROMO, FUEGO, HIELO, FLOR, panel, marco, icono, bandera, brillo, R, RA, P, O, texto, ancho, entra, aparece } from './ui.js';
import { MAPAS, PILOTOS, CAMPEONATO } from '../datos.js';
import { JUGADOR, TABLA } from '../sim.js';

const LUGAR = (n) => `${n}º`;
export function oscurecer() { // deja la foto de la carrera como fondo de las tablas: oscura, violeta y tramada
  const { W, H, px } = M, a = rgb(16, 8, 40), b = rgb(46, 18, 84); for (let y = 0; y < H; y += 1) { const c = mez32(a, b, Math.round((y / H) * 32)), t = (y & 3) << 2; for (let x = 0; x < W; x += 1) { const i = y * W + x; px[i] = mez32(px[i], c, TRAMA[t | (x & 3)] < 8 ? 25 : 27); } }
}

// ---------- confeti que cae por la pantalla (llegada y fiesta)
const PAPEL = (() => { const r = azarFijo(33); return Array.from({ length: 90 }, () => [r() * 400 - 20, r() * 700, 0.8 + r() * 1.6, r() * 6.3, 2.2 + r() * 2.6, Math.floor(r() * 6)]); })(), TINTES = [C.mag, C.cian, C.oro, C.verde, C.nar, C.blanco];
export function confeti(t, k = 1) { PAPEL.forEach(([x, y, v, f, g, c], i) => { if (i > PAPEL.length * k) return; const yy = ((y + t * v * 1.5) % 700) - 40 - Math.max(0, (1 - t / 40)) * 500, w = g * Math.abs(Math.cos(t * 0.09 * v + f)); R(x + Math.sin(t * 0.03 + f) * 14, yy, Math.max(0.8, w), g * 0.8, w > g * 0.5 ? TINTES[c] : mez32(TINTES[c], C.tinta, 10)); }); }

// ---------- cruzas la meta: el auto sigue solo y aparece tu lugar
export function llegada(e, t, vis) {
  const n = e.posFinal, bien = e.motivo === 'meta' || e.motivo === 'tiempo', gana = n === 1 && bien, pts = TABLA[n - 1], k = aparece(t, 0, 14); RA(0, 128 - 0 * k, 360, 214 * k, C.tinta, 21); R(0, 128, 360 * k, 2, gana ? C.oro : C.cian); R(360 - 360 * k, 128 + 212 * k, 360, 2, gana ? C.oro : C.mag); if (gana || (n <= 3 && bien)) confeti(t, n === 1 ? 1 : 0.5);
  const tit = { meta: gana ? '¡GANASTE!' : '¡META!', tiempo: '¡TIEMPO!', vidas: 'AUTO DESTRUIDO', gasolina: 'SIN GASOLINA' }[e.motivo] || '¡META!', tam = tit.length > 10 ? 27 : 40; texto(tit, 180 - (1 - entra(t, 2, 18)) * 340, 146 + (40 - tam) / 2, { t: tam, g: 0.23, i: 0.18, al: 'c', c: bien ? (gana ? FUEGO : CROMO) : FLOR, b: C.tinta, bg: 3, so: C.morado, sf: 3.4 });
  if (t > 16) { const s = 1 + (1 - Math.min(1, (t - 16) / 10)) * 1.2, tx = LUGAR(n); texto(tx, 180, 204 - (s - 1) * 30, { t: 62 * s, g: 0.21, i: 0.14, al: 'c', c: n === 1 ? FUEGO : n <= 3 ? FLOR : HIELO, b: C.tinta, bg: 3.4, so: n === 1 ? rgb(150, 50, 20) : C.morado, sf: 4 }); }
  if (t > 34) { const v = Math.round(pts * suave((t - 34) / 26)); texto(`+${v} PUNTOS`, 180, 284, { t: 19, g: 0.21, al: 'c', c: C.oro, b: C.tinta, bg: 2 }); texto(`${e.adel} REBASES`, 180, 312, { t: 9.4, g: 0.19, al: 'c', c: C.blanco, b: C.tinta, bg: 1.4 }); } vis.aviso = null; if (t > 104) pista('TOCA PARA VER LA TABLA', t);
}
const pista = (tx, t, y = 616) => { const u = 0.5 + 0.5 * Math.sin(t * 0.14); texto(tx, 180, y, { t: 8.6, g: 0.19, al: 'c', c: mez32(C.gris, C.blanco, Math.round(u * 32)), b: C.tinta, bg: 1.4 }); };

// ---------- filas
const FILA = 28.6, Y0 = 82, ANCHO = 168, sitio = (i) => [i < 15 ? 8 : 184, Y0 + (i % 15) * FILA];
function fila(k, i, x, y, der, t, { cambio = 0, lider = false } = {}) { // k: piloto; i: lugar (0 = primero)
  const yo = k === JUGADOR, p = yo ? null : PILOTOS[k], h = FILA - 3, metal = i === 0 ? C.oro : i === 1 ? C.plata : i === 2 ? C.bronce : null;
  if (yo) { brillo(x + ANCHO / 2, y + h / 2, 60, C.mag, 0.3 + 0.1 * Math.sin(t * 0.12)); panel(x, y, ANCHO, h, { f: [rgb(236, 44, 170), rgb(120, 40, 190)], k: 32, b: C.blanco, g: 1.3, c: 4 }); marco(x, y, ANCHO, h, C.mag, t, 4); } else panel(x, y, ANCHO, h, { f: metal ? mez32(C.noche, metal, 5) : (i % 15) % 2 ? C.noche : C.panel, k: 27, b: metal ? mez32(metal, C.tinta, 14) : null, g: 1, c: 4 });
  if (metal) { O(x + 14, y + h / 2, 9.4, mez32(metal, C.tinta, 12)); O(x + 14, y + h / 2, 8, metal); texto(String(i + 1), x + 14.3, y + h / 2 - 5, { t: 10, g: 0.21, al: 'c', c: C.tinta }); } else texto(String(i + 1), x + 21, y + h / 2 - 4.6, { t: 9.4, g: 0.19, al: 'd', c: yo ? C.blanco : C.gris, tab: true });
  if (yo) { P([x + 27, y + h / 2 - 5, x + 35, y + h / 2, x + 27, y + h / 2 + 5], C.oro); texto('TÚ', x + 42, y + h / 2 - 5.4, { t: 11, g: 0.23, c: C.blanco, so: rgb(90, 20, 90), sf: 1.2 }); } else { bandera(p.pais, x + 27, y + h / 2 - 4.6, 13.6, 9.2); texto(p.nombre, x + 46, y + h / 2 - 4.2, { t: 8.4, g: 0.19, c: metal ? C.blanco : mez32(C.gris, C.blanco, 18) }); } if (lider) icono('corona', x + 46 + ancho(yo ? 'TÚ' : p.nombre, { t: yo ? 11 : 8.4, g: 0.19 }) + 10, y + h / 2, 5.4, C.oro);
  texto(der, x + ANCHO - (cambio ? 20 : 7), y + h / 2 - 4.8, { t: 9.6, g: 0.2, al: 'd', c: yo ? C.blanco : metal || C.blanco, tab: true }); if (cambio) { icono(cambio > 0 ? 'sube' : 'baja', x + ANCHO - 11, y + h / 2, 4.4, cambio > 0 ? C.verde : C.rojo); }
}
function encabezado(t, a, b) { const u = entra(t, 0, 18); RA(0, 0, 360, 70, C.tinta, 20); R(0, 70, 360, 1.6, C.mag); R(0, 72.6, 360, 0.8, C.cian); texto(a, 180 - (1 - u) * 340, 14, { t: 24, g: 0.22, i: 0.17, al: 'c', c: CROMO, b: C.tinta, bg: 2.4, so: C.morado, sf: 2.4 }); texto(b, 180 + (1 - u) * 340, 50, { t: 8.6, g: 0.19, al: 'c', c: C.oro }); }

// Tabla de la carrera: puntos por lugar
export function resultado(e, t) {
  encabezado(t, 'POSICIONES', e.modo === 0 ? `CARRERA ${e.ronda + 1} DE ${CAMPEONATO.length} · ${MAPAS[e.mapa].nombre}` : `${MAPAS[e.mapa].nombre} · 5 VUELTAS`); let yo = null;
  e.orden.forEach((k, i) => { const u = entra(t, 4 + (29 - i) * 1.2, 14); if (t < 4 + (29 - i) * 1.2) return; const [x, y] = sitio(i), xx = x + (1 - u) * (i < 15 ? -190 : 190); if (k === JUGADOR) { yo = [k, i, xx, y]; return; } fila(k, i, xx, y, `+${TABLA[i]}`, t); }); if (yo) fila(yo[0], yo[1], yo[2], yo[3], `+${TABLA[yo[1]]}`, t);
  if (t > 44) { const n = e.posFinal, y = 520 + (1 - entra(t, 44, 16)) * 130; panel(14, y, 332, 78, { f: [C.panel, C.noche], k: 31, b: C.mag, g: 1.6, c: 7 }); texto(LUGAR(n), 74, y + 16, { t: 44, g: 0.21, i: 0.14, al: 'c', c: n === 1 ? FUEGO : n <= 3 ? FLOR : HIELO, b: C.tinta, bg: 2.4 }); texto(`+${TABLA[n - 1]} PUNTOS`, 138, y + 14, { t: 17, g: 0.21, c: C.oro }); texto(`${e.adel} REBASES`, 138, y + 41, { t: 9, g: 0.19, c: C.blanco }); texto(n === 1 ? '¡CARRERA GANADA!' : n <= 3 ? '¡PODIO!' : n <= 10 ? 'ENTRE LOS 10 MEJORES' : 'SIGUE SUMANDO', 138, y + 58, { t: 7.6, g: 0.18, c: C.cian }); }
  if (t > 60) pista(e.modo === 0 ? 'TOCA PARA VER LA GENERAL' : 'TOCA PARA SEGUIR', t);
}

// Tabla general: las filas se acomodan de su lugar anterior al nuevo mientras suben los puntos
const CORRE0 = 36, CORRE = 54;
export function general(e, t) {
  const ultima = e.ronda >= CAMPEONATO.length - 1; encabezado(t, ultima ? 'TABLA FINAL' : 'TABLA GENERAL', ultima ? `CAMPEONATO · DESPUÉS DE LAS ${CAMPEONATO.length} CARRERAS` : `CAMPEONATO · VAN ${e.ronda + 1} DE ${CAMPEONATO.length} CARRERAS`);
  const antes = e.ordenAntes.length ? e.ordenAntes : null, u = suave((t - CORRE0) / CORRE), gano = {}; e.orden.forEach((k, i) => { gano[k] = TABLA[i]; }); let yo = null; const lista = [...e.ordenG]; if (antes && u < 1) lista.sort((a, b) => antes.indexOf(b) - antes.indexOf(a));
  for (const k of lista) { const i = e.ordenG.indexOf(k), j = antes ? antes.indexOf(k) : i, a = sitio(j), b = sitio(i), x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u, pts = Math.round(e.gral[k] - gano[k] * (1 - u)), ap = antes ? 1 : entra(t, 2 + i * 0.8, 14), xx = x + (1 - ap) * (i < 15 ? -190 : 190), q = [k, u > 0.5 ? i : j, xx, y, String(pts), t, { cambio: antes && u > 0.6 ? Math.sign(j - i) : 0, lider: i === 0 && u > 0.9 }]; if (k === JUGADOR) { yo = q; continue; } fila(...q); } if (yo) fila(...yo);
  if (t > 84) { const p = e.ordenG.indexOf(JUGADOR) + 1, l = e.ordenG[0], y = 520 + (1 - entra(t, 84, 16)) * 130; panel(14, y, 332, 78, { f: [C.panel, C.noche], k: 31, b: p === 1 ? C.oro : C.cian, g: 1.6, c: 7 }); texto(LUGAR(p), 74, y + 16, { t: 44, g: 0.21, i: 0.14, al: 'c', c: p === 1 ? FUEGO : p <= 3 ? FLOR : HIELO, b: C.tinta, bg: 2.4 }); texto(`${e.gral[JUGADOR]} PUNTOS`, 138, y + 14, { t: 17, g: 0.21, c: C.oro });
    const seg = e.ordenG[1], difer = p === 1 ? e.gral[JUGADOR] - e.gral[seg] : e.gral[l] - e.gral[JUGADOR]; if (p === 1) { icono('corona', 146, y + 46, 6.4, C.oro); texto(ultima ? '¡ERES CAMPEÓN!' : `LE SACAS ${difer} A ${PILOTOS[seg].nombre}`, 159, y + 42, { t: 8.6, g: 0.19, c: C.blanco }); } else { bandera(PILOTOS[l].pais, 138, y + 41, 13.6, 9.2); texto(`${PILOTOS[l].nombre} ${ultima ? 'ES CAMPEÓN' : `LIDERA CON ${e.gral[l]}`}`, 157, y + 42, { t: 8.4, g: 0.19, c: C.blanco }); }
    texto(ultima ? `EN TOTAL: ${e.rebases} REBASES` : p === 1 ? `SIGUE: ${MAPAS[CAMPEONATO[e.ronda + 1]].nombre}` : `TE FALTAN ${difer} · SIGUE: ${MAPAS[CAMPEONATO[e.ronda + 1]].nombre}`, 138, y + 58, { t: 7.6, g: 0.18, c: C.cian }); }
  if (t > 114) pista(ultima ? 'TOCA PARA SEGUIR' : 'TOCA PARA LA SIGUIENTE CARRERA', t);
}
export { pista, limite };
