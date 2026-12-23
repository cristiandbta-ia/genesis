// Ruta Neón · tablero de la carrera: mapa, posición, vueltas, velocímetro, gasolina, daño, nitro, avisos y semáforo. Medidas en 360×640.
// Deja libres la palanca (180, 591, radio 43) y el botón NITRO (310, 594, radio 36).
import * as M from './marco.js';
import { rgb, mez32, mod, limite, suave } from './marco.js';
import { C, CROMO, FUEGO, HIELO, FLOR, panel, R, RA, P, O, A, L, texto, ancho, icono, bandera, brillo, barra, entra, aparece } from './ui.js';
import { MAPAS, AUTOS, PILOTOS, largoMapa, curvaEn, inicioCurva } from '../datos.js';
import { RIVALES, TABLA, CUENTA_PASOS, AVISO_PITS, PIT_ANTES, GAS_PARA_PITS, GAS_BAJA, REBUFO_LLENO, ESPERA_TOQUE } from '../sim.js';
import { proyectar, V } from './pista.js';

// ---------- trazado de la pista visto desde arriba (se calcula una vez): 0 a 1 en los dos ejes
const TRAZO = {};
export function trazo(m) {
  if (TRAZO[m.id]) return TRAZO[m.id]; const n = 240, L0 = largoMapa(m), rum = [0]; let tot = 0; for (let i = 0; i < n; i += 1) { tot += curvaEn(m, ((i + 0.5) * L0) / n); rum.push(tot); }
  const k = ({ costa: 0.5, montana: 0.5, noche: 0.42 }[m.id] || 0.45) / n, p = [[0, 0]]; let x = 0, y = 0; for (let i = 0; i < n; i += 1) { const a = (Math.PI * 2 * i) / n + (rum[i] - (tot * i) / n) * k; x += Math.cos(a); y += Math.sin(a); p.push([x, y]); }
  const q = p.slice(0, n).map(([a, b], i) => [a - (x * i) / n, b - (y * i) / n]); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [a, b] of q) { x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); } const e = Math.max(x1 - x0, y1 - y0);
  TRAZO[m.id] = q.map(([a, b]) => [(a - (x0 + x1) / 2) / e + 0.5, (b - (y0 + y1) / 2) / e + 0.5]); return TRAZO[m.id];
}
const enTrazo = (m, d) => { const t = trazo(m), n = t.length, f = (mod(d, largoMapa(m)) / largoMapa(m)) * n, i = Math.floor(f) % n, u = f - Math.floor(f), a = t[i], b = t[(i + 1) % n]; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; };
export function dibujaTrazo(m, x, y, w, { g = 3, c = C.blanco, borde = C.tinta, hasta = 1, pits = true, cp = C.nar } = {}) {
  const t = trazo(m), n = t.length, S = M.S, pt = (i) => [(x + t[i % n][0] * w) * S, (y + t[i % n][1] * w) * S], fin = Math.round(n * hasta); if (borde !== null) for (let i = 0; i < fin; i += 1) { const [a, b] = pt(i), [q, r] = pt(i + 1); M.linea(a, b, q, r, borde, Math.round((g + 2.2) * S)); }
  for (let i = 0; i < fin; i += 1) { const [a, b] = pt(i), [q, r] = pt(i + 1); M.linea(a, b, q, r, c, Math.max(1, Math.round(g * S))); }
  if (pits) for (const [ent, , sal] of m.pits) { const L0 = largoMapa(m), a0 = Math.round((ent / L0) * n), a1 = Math.round((sal / L0) * n); for (let i = a0; i < Math.min(a1, fin); i += 1) { const [a, b] = pt(i), [q, r] = pt(i + 1); M.linea(a, b, q, r, cp, Math.max(1, Math.round(g * S))); } }
  if (hasta >= 1) { const a = enTrazo(m, 0), b = enTrazo(m, 120), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, u = (g + 2.4) * 0.9; L(x + a[0] * w - (dy / l) * u, y + a[1] * w + (dx / l) * u, x + a[0] * w + (dy / l) * u, y + a[1] * w - (dx / l) * u, C.tinta, 3.4); L(x + a[0] * w - (dy / l) * u, y + a[1] * w + (dx / l) * u, x + a[0] * w + (dy / l) * u, y + a[1] * w - (dx / l) * u, C.blanco, 1.6); }
}
export const puntoTrazo = enTrazo;

// El mapa quieto se guarda ya pintado para no trazarlo en cada cuadro
let MAPA = null; M.alCambiar(() => { MAPA = null; });
const MX = 8, MY = 8, MW = 86;
function minimapa(m, e, t, quiere) {
  panel(MX, MY, MW, MW, { f: C.noche, k: 21, b: mez32(C.cian, C.tinta, 10), g: 1, c: 6 }); const S = M.S, w = Math.round(MW * S), x0 = Math.round(MX * S), y0 = Math.round(MY * S), i0 = MX + 12, w0 = MW - 24;
  if (!MAPA || MAPA.id !== m.id) { const CLAVE = 0xff010203, guarda = new Uint32Array(w * w); for (let y = 0; y < w; y += 1) { guarda.set(M.px.subarray((y0 + y) * M.W + x0, (y0 + y) * M.W + x0 + w), y * w); M.px.fill(CLAVE, (y0 + y) * M.W + x0, (y0 + y) * M.W + x0 + w); } dibujaTrazo(m, i0, MY + 12, w0, { g: 2.6, c: C.gris }); const d = new Uint32Array(w * w); for (let y = 0; y < w; y += 1) { d.set(M.px.subarray((y0 + y) * M.W + x0, (y0 + y) * M.W + x0 + w), y * w); M.px.set(guarda.subarray(y * w, (y + 1) * w), (y0 + y) * M.W + x0); } MAPA = { id: m.id, d, CLAVE }; }
  for (let y = 0; y < w; y += 1) { const f = (y0 + y) * M.W + x0; for (let x = 0; x < w; x += 1) { const c = MAPA.d[y * w + x]; if (c !== MAPA.CLAVE) M.px[f + x] = c; } }
  const pt = (d) => { const [a, b] = enTrazo(m, d); return [i0 + a * w0, MY + 12 + b * w0]; };
  for (const q of e.rivales) { const [x, y] = pt(q.z); R(x - 1, y - 1, 2, 2, C.sombra); } if (e.rivales.length) { let l = e.rivales[0]; for (const q of e.rivales) if (q.z > l.z) l = q; const [x, y] = pt(l.z); R(x - 1.6, y - 1.6, 3.2, 3.2, C.oro); }
  for (const p of m.pits) { const [x, y] = pt((p[0] + p[2]) / 2), on = quiere && Math.floor(t / 14) % 2 === 0, cx = MX + MW / 2, cy = MY + MW / 2, l = Math.hypot(x - cx, y - cy) || 1, qx = x + ((x - cx) / l) * 7.5, qy = y + ((y - cy) / l) * 7.5; if (quiere) brillo(qx, qy, 13, C.nar, on ? 0.9 : 0.4); O(qx, qy, 5.4, C.tinta); O(qx, qy, 4.6, on ? C.oro : C.nar); texto('P', qx + 0.2, qy - 2.7, { t: 5.6, g: 0.24, al: 'c', c: C.tinta }); }
  const [x, y] = pt(e.dist), u = 0.5 + 0.5 * Math.sin(t * 0.2); brillo(x, y, 9, C.mag, 0.5 + 0.5 * u); O(x, y, 3.9, C.tinta); O(x, y, 3, C.mag); O(x, y, 1.5, C.blanco);
}

// ---------- velocímetro radial, gasolina y daño (abajo a la izquierda)
function velocimetro(e, t, v) {
  const cx = 52, cy = 588, r = 43, a0 = -2.2, a1 = 2.2, k = limite(v / 45, 0, 1), n = 26; O(cx, cy, r + 2.5, C.tinta, 17); for (let i = 0; i < n; i += 1) { const u = i / (n - 1), a = a0 + (a1 - a0) * u, on = u <= k + 0.001, c = u < 0.55 ? mez32(C.cian, C.azul, Math.round(u * 40)) : u < 0.8 ? mez32(C.azul, C.mag, Math.round((u - 0.55) * 128)) : mez32(C.mag, C.rojo, Math.round((u - 0.8) * 160)), s = Math.sin(a), q = -Math.cos(a); L(cx + s * (r - 7.5), cy + q * (r - 7.5), cx + s * r, cy + q * r, on ? c : mez32(C.morado, C.tinta, 12), 2.3); }
  const a = a0 + (a1 - a0) * k; L(cx + Math.sin(a) * 15, cy - Math.cos(a) * 15, cx + Math.sin(a) * (r - 9), cy - Math.cos(a) * (r - 9), C.blanco, 1.6); O(cx, cy, 17.5, C.tinta, 22);
  texto(String(Math.round(v * 7.4)), cx, cy - 8, { t: 14, g: 0.17, al: 'c', c: e.turboT > 0 ? FUEGO : C.blanco, tab: true }); texto('KM/H', cx, cy + 10, { t: 5.4, g: 0.16, al: 'c', c: C.gris });
  // gasolina: arco abierto de abajo; el número late cuando falta
  const baja = e.gas <= GAS_BAJA, g = e.gas / 100, cg = e.gas > 50 ? C.verde : baja ? C.rojo : C.oro, on = !baja || Math.floor(t / 12) % 2 === 0; panel(8, 520, 90, 15, { f: C.tinta, k: 20, c: 3 }); icono('gas', 17, 527.5, 5.2, on ? cg : C.sombra); barra(26, 524, 68, 7, g, on ? cg : mez32(cg, C.tinta, 14), 12);
  for (let i = 0; i < 3; i += 1) { const vivo = i < e.vidas, x = 27 + i * 15; if (i === 0) { panel(8, 502, 65, 15, { f: C.tinta, k: 20, c: 3 }); icono('llave', 17, 509.5, 5.2, e.vidas === 3 ? C.cian : e.vidas === 2 ? C.oro : C.rojo); } R(x, 506, 12, 7, vivo ? (e.vidas === 1 && Math.floor(t / 10) % 2 ? C.rojo : C.cian) : mez32(C.tinta, C.morado, 12)); if (vivo) R(x, 506, 12, 2, mez32(C.cian, C.blanco, 18)); }
}
// Anillo del nitro alrededor del botón: 30 segmentos. Qué pixel toca a cada segmento se calcula una sola vez.
let ANILLO = null; M.alCambiar(() => { ANILLO = null; });
function segmentos(cx, cy) { const S = M.S, l = [], r0 = 36.6 * S, r1 = 42 * S, X = cx * S, Y = cy * S; for (let y = Math.floor(Y - r1); y <= Y + r1; y += 1) for (let x = Math.floor(X - r1); x <= X + r1; x += 1) { const dx = x + 0.5 - X, dy = y + 0.5 - Y, d = dx * dx + dy * dy; if (d < r0 * r0 || d > r1 * r1 || y < 0 || y >= M.H || x < 0 || x >= M.W) continue; const a = (mod(Math.atan2(dx, -dy), Math.PI * 2) / (Math.PI * 2)) * 30, k = Math.floor(a); if (a - k > 0.18 && a - k < 0.92) l.push(y * M.W + x, k); } return Int32Array.from(l); }
const TINTE = new Uint32Array(30);
function anilloNitro(e, t) {
  const cx = 310, cy = 594, f = e.turboT > 0 ? e.turboT / 150 : e.turbo / 100, lleno = e.turbo >= 100 && e.turboT === 0, u = 0.5 + 0.5 * Math.sin(t * 0.22); if (lleno) brillo(cx, cy, 56, C.nar, 0.45 + 0.35 * u); O(cx, cy, 42, C.tinta, 15);
  for (let i = 0; i < 30; i += 1) { const on = f > i / 30 + 0.01; TINTE[i] = !on ? mez32(C.morado, C.tinta, 14) : e.turboT > 0 ? mez32(C.cian, C.blanco, (i * 3 + t) % 20 < 6 ? 20 : 0) : lleno ? mez32(C.nar, C.oro, Math.round(u * 32)) : mez32(C.nar, C.mag, Math.round((1 - i / 30) * 22)); }
  if (!ANILLO) ANILLO = segmentos(cx, cy); for (let k = 0; k < ANILLO.length; k += 2) M.px[ANILLO[k]] = TINTE[ANILLO[k + 1]];
  if (lleno) texto('¡LISTO!', cx, 541 - u * 1.5, { t: 9, g: 0.2, al: 'c', c: FUEGO, b: C.tinta, bg: 1.6 });
}

// ---------- posición y vueltas (arriba a la derecha)
const sufijo = 'º';
function posicion(e, m, vis) {
  const x = 352, salto = vis.posT > 0 ? Math.sin((vis.posT / 14) * Math.PI) * 5 : 0, t = 38 + salto, c = e.pos === 1 ? FUEGO : e.pos <= 3 ? FLOR : CROMO; texto('/30', x, 27, { t: 13, g: 0.19, al: 'd', i: 0.16, c: C.gris, b: C.tinta, bg: 1.6 }); const w = 31; texto(String(e.pos), x - w - 5, 7 - salto / 2, { t, g: 0.2, al: 'd', i: 0.16, c, b: C.tinta, bg: 2.4, so: C.morado, sf: 2.4 });
  const V0 = m.vueltas, tot = largoMapa(m), f = limite(e.dist / tot, 0, V0); texto(`VUELTA ${e.vuelta}/${V0}`, x, 56, { t: 9, g: 0.19, al: 'd', c: C.blanco, b: C.tinta, bg: 1.4 }); for (let k = 0; k < V0; k += 1) { const a = x - 90 + k * 18.2; R(a - 0.6, 69.4, 17.4, 6.2, C.tinta); R(a, 70, 16.2, 5, C.morado); const u = limite(f - k, 0, 1); if (u > 0) R(a, 70, 16.2 * u, 5, k === V0 - 1 ? C.mag : C.cian); }
  if (e.modo === 0) texto(`CARRERA ${e.ronda + 1}/3`, x, 81, { t: 6.6, g: 0.17, al: 'd', c: C.oro, b: C.tinta, bg: 1.2 });
}

// ---------- avisos grandes al centro. vis.avisos: [{ t1, t2, c, desde, dura }]
function avisos(vis, t) {
  const a = vis.aviso; if (!a) return; const q = t - a.desde; if (q > a.dura) { vis.aviso = null; return; } const e = entra(q, 0, 16), s = q > a.dura - 14 ? aparece(q, a.dura - 14, 14) : 0, y = 150 - s * 26, al = a.tam || 24; if (s > 0.9) return;
  const w = ancho(a.t1, { t: al, g: 0.21 }), x = 180 + (1 - e) * 240; const tam = w > 330 ? (al * 330) / w : al; texto(a.t1, x, y, { t: tam, g: 0.21, i: 0.18, al: 'c', c: a.c, b: C.tinta, bg: 2.6, so: C.morado, sf: 2.4 }); if (a.t2) texto(a.t2, 180 - (1 - e) * 240, y + tam + 9, { t: 10, g: 0.19, al: 'c', c: C.blanco, b: C.tinta, bg: 1.8 });
}
// Pits cerca: panel con la distancia y la flecha hacia la orilla derecha
function avisoPits(e, m, t) {
  const L0 = largoMapa(m), f = mod(e.dist, L0), p = m.pits[0], falta = p[0] - PIT_ANTES - f, boca = f > p[0] - PIT_ANTES && f < p[1] - 900; if (!boca && (falta < 0 || falta > AVISO_PITS)) return false; const on = Math.floor(t / 9) % 2 === 0, y = 104, c = boca ? (on ? C.oro : C.nar) : C.nar;
  panel(70, y, 220, 40, { f: C.tinta, k: 25, b: c, g: 1.6, c: 6 }); icono('gas', 90, y + 20, 11, c); texto(boca ? '¡ENTRA AHORA!' : `PITS A ${Math.max(0, Math.round(falta / 100) * 10)} M`, 110, y + 8, { t: 12, g: 0.2, c: boca ? C.blanco : c }); texto('TOCA LA LÍNEA NARANJA', 110, y + 26, { t: 6.8, g: 0.17, c: C.blanco }); const d = (t * 0.6) % 10; for (let k = 0; k < 3; k += 1) P([258 + k * 9 + d * 0.3, y + 11, 262 + k * 9 + d * 0.3, y + 11, 270 + k * 9 + d * 0.3, y + 20, 262 + k * 9 + d * 0.3, y + 29, 258 + k * 9 + d * 0.3, y + 29, 266 + k * 9 + d * 0.3, y + 20], (Math.floor(t / 6) + 3 - k) % 3 === 0 ? C.blanco : c); return true;
}

// ---------- semáforo de salida
export function semaforo(e, t) {
  const c = e.fase === 'cuenta' ? e.cuentaT : 0, ya = e.fase === 'carrera', q = e.carreraT; if (ya && q > 46) return; const s = ya ? suave((q - 26) / 20) : 0, y = 150 - s * 190 - (1 - entra(CUENTA_PASOS - c, 0, 20)) * 0, n = ya ? 0 : Math.ceil(c / 60);
  panel(74, y, 212, 66, { f: [C.panel, C.tinta], k: 31, b: C.sombra, g: 1.6, c: 9 }); R(96, y - 20, 4, 20, C.sombra); R(260, y - 20, 4, 20, C.sombra); for (let k = 0; k < 3; k += 1) { const x = 116 + k * 64, on = ya || 3 - n >= k, col = ya ? C.verde : C.rojo; O(x, y + 33, 23, C.tinta); if (on) brillo(x, y + 33, 40, col, 0.9); O(x, y + 33, 19, on ? col : mez32(C.tinta, C.rojo, 5)); if (on) { O(x - 5, y + 27, 6, mez32(col, C.blanco, 20)); } }
  if (ya) texto('¡YA!', 180, y + 84, { t: 46, g: 0.22, i: 0.18, al: 'c', c: HIELO, b: C.tinta, bg: 3, so: C.azul, sf: 3.4 }); else { const u = (60 - (c % 60 || 60)) / 60, k = 1 + (1 - Math.min(1, u * 5)) * 0.4; texto(String(n), 180, y + 80, { t: 46 * k, g: 0.2, al: 'c', c: CROMO, b: C.tinta, bg: 3, so: C.mag, sf: 3 }); if (e.ronda === 0) { panel(58, 288, 244, 20, { f: C.tinta, k: 22, b: C.sombra, g: 1, c: 4 }); texto('TOCA NITRO JUSTO EN EL ¡YA!: SALIDA PERFECTA', 180, 295, { t: 6.4, g: 0.17, al: 'c', c: C.oro }); } }
}

// Nombre del auto que llevas adelante, sobre su techo
function rivalCerca(e, vis) {
  let b = null, dz = 2600; for (const q of e.rivales) { const d = q.z - e.dist; if (d > 40 && d < dz) { dz = d; b = q; } } if (!b || e.pit) return; const z = b.z - V.cam, r = proyectar(b.x, z); if (!r || r.y > r.tapa + 2) return; const p = PILOTOS[b.k], S = M.S, x = limite(r.x / S, 60, 300), y = r.y / S - 330 * (r.p / S) - 15, tx = `${e.pos - 1}${sufijo} ${p.nombre}`, w = ancho(tx, { t: 7, g: 0.18 }) + 24; if (y < 100) return;
  panel(x - w / 2, y - 3, w, 13, { f: C.tinta, k: 20, c: 3 }); bandera(p.pais, x - w / 2 + 4, y - 0.2, 11, 7.4); texto(tx, x - w / 2 + 19, y, { t: 7, g: 0.18, c: C.blanco });
}

// Todo el tablero durante la carrera
export function tablero(e, t, vis, v) {
  const m = MAPAS[e.mapa], quiere = e.pit === 0 && (e.gas < GAS_PARA_PITS || e.vidas < 3) && e.vuelta < m.vueltas; if (e.fase === 'carrera') rivalCerca(e, vis);
  minimapa(m, e, t, quiere); posicion(e, m, vis); velocimetro(e, t, v); anilloNitro(e, t); if (e.fase === 'cuenta' || e.carreraT < 50) semaforo(e, t);
  let ocupado = false; if (e.fase === 'carrera' && quiere && !vis.enPits) ocupado = avisoPits(e, m, t);
  if (e.pit === 1 || e.pit === 2) { const k = e.pit === 2 ? 1 - e.pitT / Math.max(1, e.pitTotal) : 0; panel(80, 108, 200, 44, { f: C.tinta, k: 25, b: C.cian, g: 1.4, c: 6 }); texto(e.pit === 1 ? '¡ENTRASTE A PITS!' : 'LLENANDO EL TANQUE', 180, 117, { t: 10.5, g: 0.2, al: 'c', c: C.blanco }); if (e.pit === 2) barra(96, 135, 168, 8, k, C.verde, 16); else texto(e.repT > 0 ? 'AUTO REPARADO' : 'GASOLINA EN CAMINO', 180, 136, { t: 7, g: 0.17, al: 'c', c: C.cian }); ocupado = true; }
  if (e.rebufo > 15 && e.pit === 0) { const u = e.rebufo / REBUFO_LLENO; texto('REBUFO', 53, 480, { t: 10, g: 0.2, i: 0.18, al: 'c', c: HIELO, b: C.tinta, bg: 1.8 }); barra(18, 494, 70, 4, u, C.cian, 8); }
  if (e.racha > 1 && e.rachaT > 0) { const y = 118, k = e.rachaT / 150; if (!ocupado) { texto(`RACHA ×${e.racha}`, 352, 96, { t: 13, g: 0.21, i: 0.18, al: 'd', c: FLOR, b: C.tinta, bg: 2 }); R(292, 113, 60, 3, C.tinta); R(292 + 60 * (1 - k), 113, 60 * k, 3, C.mag); } }
  for (const p of vis.flotan) { const q = t - p.desde; if (q > 50) continue; const u = q / 50; texto(p.t, p.x, p.y - u * 34, { t: p.tam || 9, g: 0.2, i: 0.16, al: 'c', c: p.c, b: C.tinta, bg: 1.8 }); } vis.flotan = vis.flotan.filter((p) => t - p.desde <= 50);
  if (vis.golpe > 0) { const k = Math.min(9, Math.round(vis.golpe * 0.4)); for (let i = 0; i < 4; i += 1) { const a = i * 13; RA(0, a, 12, 640 - a * 2, C.rojo, k); RA(348, a, 12, 640 - a * 2, C.rojo, k); } RA(0, 0, 360, 640, C.rojo, k >> 1); } if (!ocupado && !(e.fase === 'carrera' && e.carreraT < 46)) avisos(vis, t);
}
export { avisos, ESPERA_TOQUE, RIVALES, TABLA, AUTOS, inicioCurva };
