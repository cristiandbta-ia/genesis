// Ruta Neón · celebración: el auto hace trompos frente a las gradas, baja la copa dorada, hay fuegos artificiales y confeti. También el podio cuando gana otro y la salida del que queda eliminado.
import * as M from './marco.js';
import { rgb, mez32, suma32, mod, suave, limite, TRAMA, luz, azarFijo } from './marco.js';
import * as B from './almacen.js';
import { escena, soltar, libreaDe, V, PJ } from './escena.js';
import { modeloDe } from './autos.js';
import { luzPiso, colorHumo } from './estilo.js';
import { C, CROMO, FUEGO, HIELO, FLOR, panel, icono, bandera, brillo, R, RA, P, L, texto, ancho, entra, aparece } from './ui.js';
import { confeti, pista } from './tablas.js';
import { exhibe, CABECEO } from './portada.js';
import { copa, destello, caja, neon } from './trofeos.js';
import { MAPAS, AUTOS, PILOTOS, ELIMINA, largoMapa } from '../datos.js';
import { CAJAS, cajaDe, premioDe } from '../garaje.js';
import { JUGADOR, lugarFinal } from '../sim.js';

function rayosLuz(cx, cy, t, k) { // siete rayos que giran: triángulos de luz tramada
  const { W, S, px } = M, x0 = cx * S, y0 = cy * S, R1 = 330 * S, c = rgb(70, 48, 12) & 0xffffff, yf = 468 * S, i2 = 1 / (R1 * R1);
  for (let q = 0; q < 7; q += 1) { const a = (q * Math.PI * 2) / 7 + t * 0.0012 * Math.PI, b = a + Math.PI / 7, xa = x0 + Math.cos(a) * R1, ya = y0 + Math.sin(a) * R1, xb = x0 + Math.cos(b) * R1, yb = y0 + Math.sin(b) * R1, P3 = [x0, y0, xa, ya, xb, yb], y1 = Math.min(M.H - 1, yf, Math.max(y0, ya, yb));
    for (let y = Math.max(0, Math.ceil(Math.min(y0, ya, yb))); y <= y1; y += 1) { let l = 1e9, r = -1e9; for (let n = 0; n < 3; n += 1) { const m = (n + 1) % 3, u0 = P3[n * 2 + 1], u1 = P3[m * 2 + 1]; if ((u0 <= y) !== (u1 <= y)) { const x = P3[n * 2] + ((y - u0) / (u1 - u0)) * (P3[m * 2] - P3[n * 2]); if (x < l) l = x; if (x > r) r = x; } } if (r < l) continue; const fila = y * W, tr = (y & 3) << 2, dy = (y - y0) * (y - y0), g = 15 * k * Math.min(1, (yf - y) / (150 * S)); for (let x = Math.max(0, Math.round(l)), f = Math.min(W, Math.round(r)); x < f; x += 1) if ((1 - ((x - x0) * (x - x0) + dy) * i2) * g > TRAMA[tr | (x & 3)]) px[fila + x] = suma32(px[fila + x], c); } }
}

// ---------- fuegos artificiales: cada uno es función del tiempo
const CHISPAS = (() => { const r = azarFijo(51); return Array.from({ length: 40 }, (_, k) => [(k / 40) * Math.PI * 2 + r() * 0.2, 0.55 + r() * 0.6]); })(), TIN = [C.mag, C.cian, C.oro, C.verde, C.nar, rgb(190, 140, 255)];
export function fuegos(t, cada = 30) {
  for (let i = Math.max(0, Math.floor(t / cada) - 3); i <= t / cada; i += 1) {
    const q = t - i * cada, h = Math.imul(i * 7919 + 13, 0x9e3779b1) >>> 0, x = 36 + (h % 288), y = 60 + ((h >>> 9) % 150), c = TIN[(h >>> 17) % 6]; if (q < 18) { const u = q / 18, yy = 330 - (330 - y) * (1 - (1 - u) ** 2); R(x, yy, 1.4, 5, C.oro); continue; } const u = (q - 18) / 62; if (u > 1) continue;
    if (u < 0.2) brillo(x, y, 44 * (1 - u * 2), c, 0.8 - u * 4); const c2 = TIN[(h >>> 21) % 6]; CHISPAS.forEach(([a, v], n) => { const doble = n % 3 === 0, r = (doble ? 44 : 80) * v * (1 - (1 - u) ** 2.4), r0 = r * (0.66 + u * 0.3), cae = u * u * 34, ca = Math.cos(a), sa = Math.sin(a); if (u > 0.62 && ((a * 17 + t * 0.4) | 0) % 2) return; const q2 = doble ? c2 : c; L(x + ca * r0, y + sa * r0 + cae * 0.8, x + ca * r, y + sa * r + cae, mez32(q2, C.tinta, 5 + Math.round(u * 14)), 1); const g = u < 0.5 ? 2.4 : 1.6; R(x + ca * r - g / 2, y + sa * r + cae - g / 2, g, g, u < 0.35 ? mez32(q2, C.blanco, 20) : q2); });
  }
}

// ---------- la fiesta en la pista
let ult = -1, marcas = []; export const vaciarFiesta = () => { ult = -1; marcas = []; };
const HUMO = [rgb(236, 226, 250), rgb(255, 190, 236), rgb(190, 240, 252)];
// Lo que te llevas, en una línea: neones y caja
function premio(e, x, y, t) { const l = lugarFinal(e), p = premioDe(l, e.lugares, e.copa), n = p.base + p.extra, k = cajaDe(l, e.copa), w = ancho(`${n}`, { t: 13, g: 0.21 }) + (k >= 0 ? 62 : 22), x0 = x - w / 2; neon(x0 + 8, y + 6.5, 8, t); texto(`${n}`, x0 + 22, y, { t: 13, g: 0.21, c: rgb(170, 255, 150) }); if (k >= 0) { texto('+', x0 + w - 34, y + 1, { t: 11, g: 0.2, al: 'c', c: C.gris }); caja(x0 + w - 12, y + 15, 0.3, k, t); } return k; }
export function fiesta(e, t, vis) {
  const m = MAPAS[e.mapa], L0 = largoMapa(m), id = vis.modelo, K = e.look, dist = m.vueltas * L0 + L0 - 430, cam = dist - PJ, camp = e.modo === 0, ent = suave(t / 46), gira = limite((t - 40) / 176, 0, 1), vueltas = 4 * (gira * gira * (3 - 2 * gira)), rad = Math.sin(Math.min(1, gira * 1.6) * Math.PI * 0.5) * (1 - suave((gira - 0.8) / 0.2));
  const th = vueltas * Math.PI * 2 + 0.6, lat = Math.sin(th) * 210 * rad, z = 86 + 118 * ent + Math.cos(th) * 15 * rad, fin = 214, grados = gira < 1 ? vueltas * 360 + (gira > 0 ? 34 * Math.min(1, gira * 6) * (1 - suave((gira - 0.82) / 0.18)) + suave((gira - 0.7) / 0.3) * fin : 0) : fin, activo = gira > 0.02 && gira < 0.94;
  for (let s = Math.max(ult + 1, Math.floor(t) - 5); s <= Math.floor(t); s += 1) { if (activo) for (let k = 0; k < (s % 2 ? 1 : 2); k += 1) { const a = (grados * Math.PI) / 180 + (Math.random() - 0.5) * 0.9, sx = -Math.sin(a), sz = -Math.cos(a), f = 120 + Math.random() * 160; soltar({ k: 'humo', x: lat + sx * f + (Math.random() - 0.5) * 90, w: cam + z + (sz * f) / 9 + (Math.random() - 0.5) * 8, h: 10 + Math.random() * 30, vx: sx * (3 + Math.random() * 5), vh: 2.4 + Math.random() * 3.4, vw: sz * 0.35, T: 50 + Math.random() * 34, r0: 90, r1: 270 + Math.random() * 130, c: K[7] ? colorHumo(K[7], t) : HUMO[Math.floor(Math.random() * 3)], n: 13 }); } if (activo && s % 2 === 0) { const w = cam + z; marcas.push({ a: w - 6, b: w + 6, la: lat - 20, lb: lat + 20, k: 12 }); if (marcas.length > 90) marcas.shift(); } } ult = Math.floor(t);
  const autos = [{ z, lat, id, c: K[0], rin: K[2], brillo: luzPiso(K[5], t), mio: true, vel: activo || t < 46 ? 20 : 0, trompo: gira > 0 ? grados : null, freno: t > 40, salto: activo ? Math.abs(Math.sin(t * 0.9)) * 5 : 0 }]; for (let k = 0; k < 8; k += 1) { const l = libreaDe(e.orden[k + 1] === JUGADOR || e.orden[k + 1] === undefined ? 9 : e.orden[k + 1]); autos.push({ z: 760 + Math.floor(k / 2) * 330, lat: k % 2 ? 640 : -640, id: l.id, c: l.c, vel: 0, freno: true }); }
  escena({ m, dist, x: 0, camX: 0, hora: 1, t, autos, mio: false, vel: 0, sube: 330, marcas, fuegos: 0.8 });
  // flashes en las gradas
  for (let k = 0; k < 5; k += 1) { const h = Math.imul(Math.floor(t / 4) * 31 + k * 977, 0x9e3779b1) >>> 0, x = h & 1 ? 4 + ((h >>> 4) % 74) : 282 + ((h >>> 4) % 74), y = 330 + ((h >>> 12) % 64); if ((h >>> 20) % 3) destello(x, y, 3.4); }
  const q = t - 214, baja = q > 0; fuegos(t + 20, t > 200 ? 20 : 34); if (baja) { const cae = q < 26 ? (q / 26) ** 2 : 1, bote = q > 26 && q < 56 ? Math.abs(Math.sin(((q - 26) / 15) * Math.PI)) * 14 * (1 - (q - 26) / 30) : 0, S = M.S, techo = (V.hor / S) + 0, r = 440 - techo * 0, yy = r - (1 - cae) * 480 - bote; rayosLuz(180, yy - 90, t, Math.min(1, q / 40)); if (q > 24 && q < 40) brillo(180, 400, 200, rgb(255, 236, 170), (40 - q) / 18); brillo(180, yy - 80, 110, rgb(255, 190, 70), 0.42); copa(180, yy, 1.06, t * 0.035); for (let k = 0; k < 4; k += 1) { const f = mod(t * 0.022 + k * 0.27, 1), h = Math.imul(Math.floor(t * 0.022 + k * 0.27) * 97 + k * 31, 0x9e3779b1) >>> 0; destello(140 + (h % 80), yy - 140 + ((h >>> 8) % 96), 9 * Math.sin(f * Math.PI)); } }
  if (t > 90) confeti(t - 90, Math.min(1, (t - 90) / 120));
  const pal = camp ? (e.copa ? '¡LEYENDA!' : '¡CAMPEÓN!') : '¡GANASTE!', tam = 44; if (q > 6) { const w = ancho(pal, { t: tam, g: 0.23 }); let x = 180 - w / 2; [...pal].forEach((ch, k) => { const u = entra(q, 6 + k * 3, 16), an = ancho(ch, { t: tam, g: 0.23 }); if (q > 6 + k * 3) texto(ch, x, 66 - (1 - u) * 90 + Math.sin(t * 0.09 + k * 0.7) * 3, { t: tam, g: 0.23, i: 0.16, c: FUEGO, b: C.tinta, bg: 3.2, so: rgb(170, 40, 60), sf: 4 }); x += an + tam * 0.17; }); }
  else if (t > 12 && t < 200) { const a = aparece(t, 12, 14) * (1 - aparece(t, 186, 14)); if (a > 0.4) texto(camp ? '¡PRIMER LUGAR DEL CAMPEONATO!' : '¡PRIMER LUGAR!', 180, 92, { t: camp ? 13 : 24, g: 0.21, i: 0.16, al: 'c', c: CROMO, b: C.tinta, bg: 2.4 }); }
  if (q > 46) { const y = 544 + (1 - entra(q, 46, 18)) * 110; panel(24, y, 312, 60, { f: [C.panel, C.noche], k: 30, b: C.oro, g: 1.8, c: 8 }); if (camp) { texto(`${e.gral[JUGADOR]} PUNTOS`, 100, y + 11, { t: 14, g: 0.21, al: 'c', c: C.oro }); premio(e, 246, y + 11, t); texto(`LUGARES: ${e.lugares.map((n) => `${n}º`).join(' · ')}   REBASES: ${e.rebases}`, 180, y + 39, { t: 8.4, g: 0.19, al: 'c', c: C.blanco }); } else { texto(`1º EN ${m.nombre}`, 180, y + 10, { t: 17, g: 0.21, al: 'c', c: C.oro }); texto(`${e.adel} REBASES · DESDE EL ÚLTIMO LUGAR`, 180, y + 37, { t: 8.4, g: 0.19, al: 'c', c: C.blanco }); } }
  if (t > 300) pista('TOCA PARA TERMINAR', t, 618);
}

// ---------- cierre: el podio cuando la copa la ganó otro, o la salida si quedaste eliminado
export const pedirCierre = (e, id) => { if (e.eliminado) { B.pedirVuelta(id, B.anchoMio(id), 13, false); return; } const l = []; for (let i = 0; i < 3; i += 1) { const k = e.ordenG[i], yo = k === JUGADOR, q = yo ? id : modeloDe(libreaDe(k).id, null), a = Math.round(54 * M.S), n = Math.round([205, 160, 215][i] / 15) % 24; l.push({ k: `V|${q}|${a}|${n}|${CABECEO}`, t: 'auto', id: q, g: n * 15, a, c: CABECEO }); } B.pedir(l, true); };
export function cierre(e, t, vis) { if (e.eliminado) eliminado(e, t, vis); else podio(e, t, vis); }

// Eliminado: el auto se queda a la orilla con las intermitentes puestas mientras el pelotón se pierde en el horizonte
function eliminado(e, t, vis) {
  const m = MAPAS[e.mapa], L0 = largoMapa(m), w = 5 * L0 + 1500, K = e.look, autos = [{ z: 210, lat: -1270, id: vis.modelo, c: K[0], rin: K[2], brillo: luzPiso(K[5], t), mio: true, zoom: 0.8, vel: 0, trompo: 334, freno: Math.floor(t / 26) % 2 === 0, salto: 0 }], cam = w - PJ;
  for (let k = 0; k < 9; k += 1) { const l = libreaDe(k * 3 + 1), z = 60 + t * (13 + (k % 3)) - k * 190 - (k % 3) * 60; autos.push({ z, lat: ((k * 2) % 3 - 1) * 520 + 90, id: l.id, c: l.c, vel: 20, freno: false }); }
  for (let s = Math.max(ult + 1, Math.floor(t) - 5); s <= Math.floor(t); s += 1) if (s % 5 === 0) soltar({ k: 'humo', x: -1230 + Math.random() * 60, w: cam + 214, h: 230, vx: 0.8 + Math.random(), vh: 6 + Math.random() * 3, vw: 0, T: 80, r0: 50, r1: 260, c: rgb(120, 108, 140), n: 9 }); ult = Math.floor(t);
  escena({ m, dist: w, x: 0, camX: -260, hora: 0.96, t, autos, mio: false, vel: 0, sube: 60 }); const u = entra(t, 6, 20), p = lugarFinal(e); RA(0, 0, 360, 150, C.tinta, 15); R(0, 150, 360 * aparece(t, 4, 20), 2, C.rojo);
  texto('ELIMINADO', 180, 38 - (1 - u) * 120, { t: 42, g: 0.23, i: 0.17, al: 'c', c: [rgb(255, 230, 220), rgb(255, 150, 130), rgb(240, 60, 70), rgb(170, 20, 60)], b: C.tinta, bg: 3, so: C.morado, sf: 4 }); texto(`EN LA CARRERA ${e.ronda + 1} DE 3 · ${m.nombre}`, 180, 96, { t: 10, g: 0.19, al: 'c', c: C.blanco, b: C.tinta, bg: 1.6 }); texto(`TERMINASTE ${p}º DEL CAMPEONATO`, 180, 118, { t: 12, g: 0.2, al: 'c', c: C.oro, b: C.tinta, bg: 1.6 });
  const y = 474 + (1 - entra(t, 26, 20)) * 190; panel(14, y, 332, 128, { f: [C.panel, C.noche], k: 30, b: C.rojo, g: 1.8, c: 8 }); texto('TU PREMIO', 90, y + 14, { t: 8, g: 0.18, al: 'c', c: C.gris }); premio(e, 90, y + 32, t); texto('REBASES', 270, y + 14, { t: 8, g: 0.18, al: 'c', c: C.gris }); texto(String(e.rebases), 270, y + 30, { t: 17, g: 0.21, al: 'c', c: C.blanco });
  R(30, y + 60, 300, 1, C.sombra); const c = CONSEJO[(e.rebases + e.ronda) % CONSEJO.length]; icono('sube', 42, y + 84, 9, C.cian); texto(c[0], 62, y + 74, { t: 8.4, g: 0.19, c: C.cian }); texto(c[1], 62, y + 90, { t: 8.4, g: 0.19, c: C.blanco }); texto(`DESPUÉS DE CADA CARRERA SALEN LOS ÚLTIMOS ${ELIMINA}`, 180, y + 110, { t: 6.6, g: 0.18, al: 'c', c: C.gris }); if (t > 90) pista('TOCA PARA COBRAR TU PREMIO', t, 618);
}
const CONSEJO = [['FRENO + REBUFO', 'PÉGATE ATRÁS, JUNTA PUNTOS Y REBASA'], ['UNA SOLA PARADA', 'ENTRA A PITS EN LA VUELTA 3 O 4'], ['SALIDA PERFECTA', 'TOCA NITRO JUSTO EN EL ¡YA!'], ['AL RAS', 'REBASAR DE CERCA CARGA MÁS NITRO']];

export function podio(e, t, vis) {
  const { W, H, S, px } = M; for (let y = 0; y < H; y += 1) { const u = y / H, c0 = u < 0.6 ? rgb(16, 9, 40) : rgb(44, 24, 82), c1 = u < 0.6 ? rgb(62, 28, 108) : rgb(14, 8, 34), k = (u < 0.6 ? u / 0.6 : (u - 0.6) / 0.4) * 17 - 0.5, tr = (y & 3) << 2, f = y * W; for (let x = 0; x < 4; x += 1) px[f + x] = k > TRAMA[tr | x] ? c1 : c0; for (let n = 4; n < W; n *= 2) px.copyWithin(f + n, f, f + Math.min(n, W - n)); }
  rayosLuz(180, 190, t, 0.8); for (const [x, q] of [[60, C.cian], [180, C.oro], [300, C.mag]]) P([x - 9, 0, x + 9, 0, x + 62, 384, x - 62, 384], q, 2); fuegos(t + 30, 46); confeti(t, 0.6);
  texto('PODIO DEL CAMPEONATO', 180, 26 - (1 - entra(t, 0, 16)) * 60, { t: 18, g: 0.21, i: 0.16, al: 'c', c: CROMO, b: C.tinta, bg: 2.4 });
  [[1, 62, 308, 1], [2, 298, 322, 2], [0, 180, 272, 0]].forEach(([i, x, y0, n]) => { const k = e.ordenG[i], yo = k === JUGADOR, u = entra(t, 8 + (2 - i) * 10, 20), y = y0 + (1 - u) * (402 - y0), metal = [C.oro, C.plata, C.bronce][i], w = 108, l = yo ? { id: vis.modelo, look: e.look } : { id: libreaDe(k).id, look: [libreaDe(k).c, 0, 0, 0, 0, 0, 0, 0] }, nom = yo ? 'TÚ' : PILOTOS[k].nombre;
    P([x - w / 2, y, x - w / 2 + 12, y - 14, x + w / 2 - 12, y - 14, x + w / 2, y], mez32(metal, C.blanco, 8)); for (let j = 0; y + j < 402; j += 1) R(x - w / 2, y + j, w, 1, mez32(yo ? C.mag : C.morado, C.tinta, Math.min(26, 4 + Math.round(j * 0.2)))); R(x - w / 2, y, w, 2, metal); if (u > 0.9) { texto(String(i + 1), x, y + 9, { t: n === 0 ? 32 : 26, g: 0.23, al: 'c', c: metal, b: C.tinta, bg: 2 }); const yy = y + (n === 0 ? 52 : 43); texto(nom, x, yy, { t: nom.length > 7 ? 9 : 10.5, g: 0.2, al: 'c', c: yo ? C.oro : C.blanco, b: C.tinta, bg: 1.4 }); if (!yo) bandera(PILOTOS[k].pais, x - 34, yy + 17, 13, 8.8); texto(`${e.gral[k]} PTS`, x + (yo ? 0 : 10), yy + 18, { t: 7.6, g: 0.19, al: 'c', c: C.gris }); }
    exhibe(l.id, l.look, [205, 160, 215][i], x, y - 6, t, { ancho: Math.round(54 * S), amb: [0.98, 0.94, 1.08] }); });
  R(0, 402, 360, 2, C.oro); copa(180, 214 - (1 - entra(t, 34, 22)) * 260, 0.62, t * 0.03); if (t > 40) destello(158 + ((Math.floor(t / 24) * 17) % 44), 132 + ((Math.floor(t / 24) * 29) % 50), 7 * Math.sin(((t % 24) / 24) * Math.PI));
  const p = e.ordenG.indexOf(JUGADOR) + 1, falta = e.gral[e.ordenG[0]] - e.gral[JUGADOR], y = 416 + (1 - entra(t, 30, 20)) * 240; panel(14, y, 332, 192, { f: [C.panel, C.noche], k: 31, b: p <= 3 ? C.oro : C.cian, g: 1.8, c: 8 }); texto(p <= 3 ? '¡SUBISTE AL PODIO!' : 'TERMINASTE', 180, y + 12, { t: 12, g: 0.2, al: 'c', c: C.blanco }); texto(`${p}º`, 92, y + 36, { t: 54, g: 0.21, i: 0.14, al: 'c', c: p <= 3 ? FLOR : HIELO, b: C.tinta, bg: 3, so: C.morado, sf: 3 }); texto(`${e.gral[JUGADOR]} PUNTOS`, 166, y + 36, { t: 16, g: 0.21, c: C.oro }); texto(`A ${falta} PUNTOS DE LA COPA`, 166, y + 60, { t: 7.4, g: 0.18, c: C.cian });
  const k = premio(e, 212, y + 78, t); texto(k >= 0 ? CAJAS[k].nombre.replace('CAJA DE ', '') : `${e.rebases} REBASES`, 334, y + 81, { t: 7, g: 0.18, al: 'd', c: C.gris });
  e.lugares.forEach((n, i) => { const x = 26 + i * 104; panel(x, y + 112, 98, 40, { f: C.noche, k: 32, b: C.sombra, g: 1, c: 4 }); texto(MAPAS[e.mapas[i]].nombre, x + 49, y + 118, { t: 7.4, g: 0.18, al: 'c', c: C.gris }); texto(`${n}º`, x + 49, y + 131, { t: 14, g: 0.21, al: 'c', c: n <= 3 ? C.oro : C.blanco }); }); texto(`${e.rebases} REBASES · ${e.rebufos} REBUFOS EN TOTAL`, 180, y + 168, { t: 8, g: 0.18, al: 'c', c: C.nar }); if (t > 90) pista('TOCA PARA COBRAR TU PREMIO', t, 618);
}
