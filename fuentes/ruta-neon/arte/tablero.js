// Persever Z · tablero de la carrera: mapa, vueltas, posición y puntos, velocidad, gasolina, daño, rebufo, nitro, pits, avisos, semáforo y arranque. Medidas en 360×640.
// Deja libres la palanca (180, 591, radio 43) y los botones FRENO (50, 594) y NITRO (310, 594), de radio 36. En la cuenta, el de la derecha es ARRANCA.
import * as M from './marco.js';
import { rgb, mez32, mod, limite, suave } from './marco.js';
import { C, CROMO, FUEGO, HIELO, FLOR, panel, R, RA, P, O, A, L, texto, ancho, icono, bandera, brillo, barra, entra, aparece } from './ui.js';
import { MAPAS, autosDe, pilotosDe, largoMapa, curvaEn, inicioCurva } from '../datos.js';
import { puntosDe, JUGADOR, CUENTA_PASOS, VERDE, AHORRO, AVISO_PITS, PIT_BOCA, PARADA_MIN, CUADROS, RESERVA, NITRO_PASOS, RACHA_PASOS, RESORTE_PASOS, NIVELES, alFrente, autosEnPista, bocaPits, cuadros, vueltasQueFaltan, alcanza, pidePits } from '../sim.js';
import { proyectar, V, PJ } from './pista.js';
import { PUNTO_C } from './estilo.js';

// ---------- trazado de la pista visto desde arriba (se calcula una vez): 0 a 1 en los dos ejes
const TRAZO = {};
export function trazo(m) {
  if (TRAZO[m.id]) return TRAZO[m.id]; const n = 240, L0 = largoMapa(m), rum = [0]; let tot = 0; for (let i = 0; i < n; i += 1) { tot += curvaEn(m, ((i + 0.5) * L0) / n); rum.push(tot); }
  const k = ({ costa: 0.5, montana: 0.5, noche: 0.42, salar: 0.52, volcan: 0.46, feria: 0.5 }[m.id] || 0.45) / n, p = [[0, 0]]; let x = 0, y = 0; for (let i = 0; i < n; i += 1) { const a = (Math.PI * 2 * i) / n + (rum[i] - (tot * i) / n) * k; x += Math.cos(a); y += Math.sin(a); p.push([x, y]); }
  const q = p.slice(0, n).map(([a, b], i) => [a - (x * i) / n, b - (y * i) / n]); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [a, b] of q) { x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); } const e = Math.max(x1 - x0, y1 - y0);
  TRAZO[m.id] = q.map(([a, b]) => [(a - (x0 + x1) / 2) / e + 0.5, (b - (y0 + y1) / 2) / e + 0.5]); return TRAZO[m.id];
}
const enTrazo = (m, d) => { const t = trazo(m), n = t.length, f = (mod(d, largoMapa(m)) / largoMapa(m)) * n, i = Math.floor(f) % n, u = f - Math.floor(f), a = t[i], b = t[(i + 1) % n]; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; };
export function dibujaTrazo(m, x, y, w, { g = 3, c = C.blanco, borde = C.tinta, hasta = 1, pits = true, cp = C.nar } = {}) {
  const t = trazo(m), n = t.length, S = M.S, pt = (i) => [(x + t[i % n][0] * w) * S + M.OX, (y + t[i % n][1] * w) * S + M.OY], fin = Math.round(n * hasta); if (borde !== null) for (let i = 0; i < fin; i += 1) { const [a, b] = pt(i), [q, r] = pt(i + 1); M.linea(a, b, q, r, borde, Math.round((g + 2.2) * S)); }
  for (let i = 0; i < fin; i += 1) { const [a, b] = pt(i), [q, r] = pt(i + 1); M.linea(a, b, q, r, c, Math.max(1, Math.round(g * S))); }
  if (pits) for (const [ent, , sal] of m.pits) { const L0 = largoMapa(m), a0 = Math.round((ent / L0) * n), a1 = Math.round((sal / L0) * n); for (let i = a0; i < Math.min(a1, fin); i += 1) { const [a, b] = pt(i), [q, r] = pt(i + 1); M.linea(a, b, q, r, cp, Math.max(1, Math.round(g * S))); } }
  if (hasta >= 1) { const a = enTrazo(m, 0), b = enTrazo(m, 120), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, u = (g + 2.4) * 0.9; L(x + a[0] * w - (dy / l) * u, y + a[1] * w + (dx / l) * u, x + a[0] * w + (dy / l) * u, y + a[1] * w - (dx / l) * u, C.tinta, 3.4); L(x + a[0] * w - (dy / l) * u, y + a[1] * w + (dx / l) * u, x + a[0] * w + (dy / l) * u, y + a[1] * w - (dx / l) * u, C.blanco, 1.6); }
}
export const puntoTrazo = enTrazo;

export const esAs = (e, k) => e.v !== 1 && k !== JUGADOR && Boolean(pilotosDe(e)[k].sale); // los tres favoritos (la versión 1 no los tenía)

// El mapa quieto se guarda ya pintado para no trazarlo en cada cuadro
let MAPA = null; M.alCambiar(() => { MAPA = null; });
const MX = 8, MY = 8, MW = 86;
function minimapa(m, e, t, quiere) {
  panel(MX, MY, MW, MW, { f: C.noche, k: 21, b: mez32(C.cian, C.tinta, 10), g: 1, c: 6 }); const S = M.S, w = Math.round(MW * S), x0 = Math.round(MX * S) + M.OX, y0 = Math.round(MY * S) + M.OY, i0 = MX + 12, w0 = MW - 24;
  if (!MAPA || MAPA.id !== m.id) { const CLAVE = 0xff010203, guarda = new Uint32Array(w * w); for (let y = 0; y < w; y += 1) { guarda.set(M.px.subarray((y0 + y) * M.W + x0, (y0 + y) * M.W + x0 + w), y * w); M.px.fill(CLAVE, (y0 + y) * M.W + x0, (y0 + y) * M.W + x0 + w); } dibujaTrazo(m, i0, MY + 12, w0, { g: 2.6, c: C.gris }); const d = new Uint32Array(w * w); for (let y = 0; y < w; y += 1) { d.set(M.px.subarray((y0 + y) * M.W + x0, (y0 + y) * M.W + x0 + w), y * w); M.px.set(guarda.subarray(y * w, (y + 1) * w), (y0 + y) * M.W + x0); } MAPA = { id: m.id, d, CLAVE }; }
  for (let y = 0; y < w; y += 1) { const f = (y0 + y) * M.W + x0; for (let x = 0; x < w; x += 1) { const c = MAPA.d[y * w + x]; if (c !== MAPA.CLAVE) M.px[f + x] = c; } }
  const pt = (d) => { const [a, b] = enTrazo(m, d); return [i0 + a * w0, MY + 12 + b * w0]; };
  for (const q of e.rivales) { const [x, y] = pt(q.z), as = esAs(e, q.k); R(x - 1, y - 1, as ? 2.8 : 2, as ? 2.8 : 2, as ? C.cian : C.sombra); } if (e.rivales.length) { let l = e.rivales[0]; for (const q of e.rivales) if (q.z > l.z) l = q; const [x, y] = pt(l.z); R(x - 1.6, y - 1.6, 3.2, 3.2, C.oro); }
  for (const p of m.pits) { const [x, y] = pt((p[0] + p[2]) / 2), on = quiere && Math.floor(t / 14) % 2 === 0, cx = MX + MW / 2, cy = MY + MW / 2, l = Math.hypot(x - cx, y - cy) || 1, qx = x + ((x - cx) / l) * 7.5, qy = y + ((y - cy) / l) * 7.5; if (quiere) brillo(qx, qy, 13, C.nar, on ? 0.9 : 0.4); O(qx, qy, 5.4, C.tinta); O(qx, qy, 4.6, on ? C.oro : C.nar); texto('P', qx + 0.2, qy - 2.7, { t: 5.6, g: 0.24, al: 'c', c: C.tinta }); }
  const [x, y] = pt(e.dist), u = 0.5 + 0.5 * Math.sin(t * 0.2); brillo(x, y, 9, C.mag, 0.5 + 0.5 * u); O(x, y, 3.9, C.tinta); O(x, y, 3, C.mag); O(x, y, 1.5, C.blanco);
}

// ---------- botón de pausa, bajo el mapa
export const PAUSA_B = { x: 6, y: 96, w: 40, h: 32 };
function botonPausa() { panel(8, 99, 30, 22, { f: C.noche, k: 20, b: mez32(C.sombra, C.tinta, 8), g: 1, c: 4 }); R(17.6, 104.4, 3.6, 11, C.blanco); R(24.8, 104.4, 3.6, 11, C.blanco); }

// ---------- vueltas: arriba al centro, en grande. La raya de abajo dice hasta qué vuelta llega la gasolina: cada cuadro del tanque cubre un cuadro de vuelta.
function vueltas(e, m, t, vis) {
  const n = m.vueltas, f = limite(e.dist / largoMapa(m), 0, n), ult = e.vuelta === n, seg = Math.floor(e.carreraT / 60), late = vis.vueltaT > 0 ? Math.sin((vis.vueltaT / 40) * Math.PI) : 0, c = ult ? C.mag : C.cian, x = 172; if (late > 0) brillo(x, 30, 74, c, 0.5 * late);
  panel(101, 8, 142, 52, { f: C.noche, k: 23, b: mez32(c, C.tinta, ult ? 0 : 10), g: ult ? 1.6 : 1, c: 7 }); texto(ult ? '¡ÚLTIMA!' : 'VUELTA', 109, 16, { t: ult ? 11.5 : 12, g: 0.2, c: ult ? C.oro : C.blanco }); texto(`${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}`, 109, 33, { t: 8.4, g: 0.18, c: C.gris, tab: true });
  texto(String(e.vuelta), 198, 14 - late * 3, { t: 26 + late * 6, g: 0.21, al: 'c', c: ult ? FUEGO : CROMO, b: C.tinta, bg: 1.8 }); texto(`/${n}`, 210, 22, { t: 17, g: 0.19, c: C.gris, b: C.tinta, bg: 1.4 });
  for (let k = 0; k < n; k += 1) { const a = 109 + k * 25.4, u = limite(f - k, 0, 1); R(a, 47, 23.4, 7, C.tinta); R(a + 0.7, 47.7, 22, 5.6, C.morado); if (u > 0) { R(a + 0.7, 47.7, 22 * u, 5.6, k === n - 1 ? C.mag : C.cian); R(a + 0.7, 47.7, 22 * u, 1.6, mez32(k === n - 1 ? C.mag : C.cian, C.blanco, 18)); } }
  if (e.pit === 2 || e.fase === 'llegada') return; const xv = (v) => { const k = Math.min(n - 1, Math.floor(v)); return 109.7 + k * 25.4 + (v - k) * 22; }, a = xv(f), b = xv(Math.min(n, f + cuadros(e))); if (b > a + 1) { R(a, 55.4, b - a, 2, colorGas(e)); R(b - 1.6, 54.4, 1.6, 4, colorGas(e)); }
}
// ---------- tu lugar, arriba a la derecha. En el campeonato avisa si con ese lugar quedarías eliminado.
let CORTE = { e: null, q: -1, en: false };
export function enCorte(e) { // ¿si la carrera acabara ahora, quedas entre los que salen?
  if (e.modo !== 0 || e.ronda > 1) return false; const q = Math.floor(e.paso / 20); if (CORTE.e === e && CORTE.q === q) return CORTE.en;
  const l = e.rivales.map((r) => [r.z, r.k]).sort((a, b) => b[0] - a[0]).map((r) => r[1]); l.splice(e.pos - 1, 0, JUGADOR); const mia = e.gral[JUGADOR] + puntosDe(e, e.pos); let antes = 0; l.forEach((k, i) => { const s = e.gral[k] + puntosDe(e, i + 1); if (k !== JUGADOR && (s > mia || (s === mia && i < e.pos - 1))) antes += 1; }); CORTE = { e, q, en: antes >= l.length - 5 }; return CORTE.en;
}
function posicion(e, t, vis) {
  const x = 352, n = autosEnPista(e), salto = vis.posT > 0 ? Math.sin((vis.posT / 14) * Math.PI) * 5 : 0, c = e.pos === 1 ? FUEGO : e.pos <= 3 ? FLOR : CROMO, w = ancho(`/${n}`, { t: 13, g: 0.19 }); texto(`/${n}`, x, 27, { t: 13, g: 0.19, al: 'd', i: 0.16, c: C.gris, b: C.tinta, bg: 1.6 }); texto(String(e.pos), x - w - 4, 7 - salto / 2, { t: 38 + salto, g: 0.2, al: 'd', i: 0.16, c, b: C.tinta, bg: 2.4, so: C.morado, sf: 2.4 });
  if (e.modo === 0) { texto(`+${puntosDe(e, e.pos)} ${e.pos === n && n === 30 ? 'PUNTO' : 'PUNTOS'}`, x, 53, { t: 8.6 + salto * 0.3, g: 0.19, al: 'd', c: C.oro, b: C.tinta, bg: 1.4 }); texto(`CARRERA ${e.ronda + 1} DE 3`, x, 66, { t: 6.2, g: 0.17, al: 'd', c: C.gris, b: C.tinta, bg: 1.2 }); }
  if (e.fase === 'carrera' && e.vuelta > 1 && enCorte(e)) { const on = Math.floor(t / 16) % 2; panel(262, 76, 90, 15, { f: on ? C.rojo : mez32(C.rojo, C.tinta, 14), k: 30, c: 3 }); texto('TE ELIMINAN', 307, 80, { t: 7, g: 0.19, al: 'c', c: C.blanco }); }
}

// ---------- daño, gasolina y velocidad: columna izquierda, arriba del freno
// El tanque: cuadros iguales y separados. Un cuadro es una vuelta con un nitro.
export function tanque(x, y, w, h, hay, c, total = CUADROS) {
  const p = w / total, aire = h > 12 ? 4 : 2; for (let k = 0; k < total; k += 1) { const a = x + k * p, an = Math.min(p, w - k * p) - aire, u = limite(hay - k, 0, 1); if (an <= 0) break; R(a - 0.7, y - 0.7, an + 1.4, h + 1.4, C.tinta); R(a, y, an, h, mez32(C.morado, C.sombra, 6)); if (u > 0) { R(a, y, an * u, h, c); R(a, y, an * u, Math.max(0.8, h * 0.3), mez32(c, C.blanco, 14)); } }
}
// Verde: llega a la meta o hay de sobra (en los pits: ya cargaste lo que falta) · amarillo: piensa en los pits · rojo: último cuadro y no alcanza
export const colorGas = (e) => { const n = cuadros(e), bien = e.pit === 2 ? n >= Math.min(CUADROS, vueltasQueFaltan(e)) : n > 2 || (n > 0 && alcanza(e)); return bien ? C.verde : n > 1 ? C.oro : C.rojo; };
function instrumentos(e, t, vis, ay = 0) { // ay: cuánto baja el letrero AHORRAS
  vis.ahorro = limite((vis.ahorro || 0) + (e.ahorra ? 0.14 : -0.05), 0, 1); if (vis.ahorro > 0.3 && !e.pit) { const u = 0.5 + 0.5 * Math.sin(t * 0.16); panel(8, 411 + ay, 95, 16, { f: mez32(C.tinta, C.verde, 7), k: 28, b: mez32(C.verde, C.blanco, Math.round(u * 10)), g: 1.2, c: 4 }); icono('gas', 17, 419 + ay, 5, C.verde); texto(`AHORRAS ${Math.round(AHORRO * 100)} %`, 26, 415.6 + ay, { t: 7.2, g: 0.19, c: C.blanco }); }
  panel(8, 430, 66, 16, { f: C.tinta, k: 20, c: 3 }); icono('llave', 17, 438, 5.4, e.vidas === 3 ? C.cian : e.vidas === 2 ? C.oro : C.rojo); for (let i = 0; i < 3; i += 1) { const vivo = i < e.vidas, x = 27 + i * 15; R(x, 434.4, 12, 7.4, vivo ? (e.vidas === 1 && Math.floor(t / 10) % 2 ? C.rojo : C.cian) : mez32(C.tinta, C.morado, 12)); if (vivo) R(x, 434.4, 12, 2, mez32(C.cian, C.blanco, 18)); }
  const tono = colorGas(e), baja = tono === C.rojo && !e.pit, on = !baja || Math.floor(t / 12) % 2 === 0, c = on ? tono : mez32(C.rojo, C.tinta, 14); if (baja && on) brillo(52, 458, 50, C.rojo, 0.5); panel(8, 449, 92, 19, { f: C.tinta, k: 22, b: baja ? c : null, g: 1, c: 3 }); icono('gas', 17, 458.5, 5.6, c); tanque(28, 454, 72, 9, cuadros(e), c, e.v === 1 ? 4.2 : CUADROS);
}
function velocimetro(e, v) {
  const cx = 52, cy = 508, r = 37, a0 = -2.1, a1 = 2.1, k = limite((v * 9) / 440, 0, 1), n = 24; O(cx, cy, r + 2.5, C.tinta, 17); for (let i = 0; i < n; i += 1) { const u = i / (n - 1), a = a0 + (a1 - a0) * u, q = u < 0.5 ? mez32(C.cian, C.azul, Math.round(u * 46)) : u < 0.74 ? mez32(C.azul, C.mag, Math.round((u - 0.5) * 130)) : mez32(C.mag, C.rojo, Math.round((u - 0.74) * 120)), s = Math.sin(a), o = -Math.cos(a); L(cx + s * (r - 7), cy + o * (r - 7), cx + s * r, cy + o * r, u <= k + 0.001 ? q : mez32(C.morado, C.tinta, 12), 2.2); }
  texto(String(Math.round(v * 9)), cx, cy - 10, { t: 17, g: 0.18, al: 'c', c: e.turboT > 0 ? FUEGO : e.resT > 0 ? FLOR : C.blanco, tab: true }); texto('KM/H', cx, cy + 12, { t: 5.6, g: 0.16, al: 'c', c: C.gris });
}

// Anillo del nitro alrededor del botón: 30 segmentos. Qué pixel toca a cada segmento se calcula una sola vez.
let ANILLO = null; M.alCambiar(() => { ANILLO = null; });
function segmentos(cx, cy) { const S = M.S, l = [], r0 = 36.6 * S, r1 = 42 * S, X = cx * S + M.OX, Y = cy * S + M.OY; for (let y = Math.floor(Y - r1); y <= Y + r1; y += 1) for (let x = Math.floor(X - r1); x <= X + r1; x += 1) { const dx = x + 0.5 - X, dy = y + 0.5 - Y, d = dx * dx + dy * dy; if (d < r0 * r0 || d > r1 * r1 || y < 0 || y >= M.H || x < 0 || x >= M.W) continue; const a = (mod(Math.atan2(dx, -dy), Math.PI * 2) / (Math.PI * 2)) * 30, k = Math.floor(a); if (a - k > 0.18 && a - k < 0.92) l.push(y * M.W + x, k); } return Int32Array.from(l); }
const TINTE = new Uint32Array(30);
function anilloNitro(e, t, vis) {
  vis.recta = limite((vis.recta || 0) + (e.recta ? 0.08 : -0.08), 0, 1); const cx = 310, cy = 594, f = e.turboT > 0 ? e.turboT / NITRO_PASOS : e.turbo / 100, lleno = e.turbo >= 100 && e.turboT === 0 && e.pit === 0 && e.gas > 0, u = 0.5 + 0.5 * Math.sin(t * 0.22); if (lleno) brillo(cx, cy, 56, C.nar, 0.45 + 0.35 * u); O(cx, cy, 42, C.tinta, 15);
  for (let i = 0; i < 30; i += 1) { const on = f > i / 30 + 0.01; TINTE[i] = !on ? mez32(C.morado, C.tinta, 14) : e.turboT > 0 ? mez32(C.cian, C.blanco, (i * 3 + t) % 20 < 6 ? 20 : 0) : lleno ? mez32(C.nar, C.oro, Math.round(u * 32)) : mez32(C.nar, C.mag, Math.round((1 - i / 30) * 22)); }
  if (vis.recta > 0.5 && !lleno) { const k = Math.min(29, Math.floor(f * 30)); TINTE[k] = Math.floor(t / 8) % 2 ? C.cian : mez32(C.cian, C.tinta, 16); texto('RECTA +', cx, 542, { t: 7, g: 0.19, al: 'c', c: C.cian, b: C.tinta, bg: 1.4 }); }
  if (!ANILLO) ANILLO = segmentos(cx, cy); for (let k = 0; k < ANILLO.length; k += 2) M.px[ANILLO[k]] = TINTE[ANILLO[k + 1]];
  if (lleno) texto('¡LISTO!', cx, 539 - u * 1.5, { t: 10, g: 0.2, al: 'c', c: FUEGO, b: C.tinta, bg: 1.6 });
}
// ---------- arranque: en la cuenta no hay nitro. Una aguja recorre la barra (y el anillo del botón ARRANCA) y hay que tocar cuando pasa por el verde.
const LARGO = CUENTA_PASOS + VERDE[1] + 14, V0 = (CUENTA_PASOS - VERDE[0]) / LARGO, V1 = (CUENTA_PASOS + VERDE[1]) / LARGO;
export const arrancando = (e) => e.fase === 'cuenta' || (e.fase === 'carrera' && e.carreraT < (e.v === 1 ? 0 : VERDE[1]));
const aguja = (e, resto = 0) => limite((e.fase === 'cuenta' ? CUENTA_PASOS - e.cuentaT + resto : CUENTA_PASOS + e.carreraT + resto) / LARGO, 0, 1), enVerde = (f) => f >= V0 && f < V1;
export const rotuloNitro = (e) => (e.fase === 'carrera' && e.pit === 2 && e.pitT >= PARADA_MIN ? 'SALIR' : e.v !== 1 && arrancando(e) ? 'ARRANCA' : 'NITRO');
function anilloArranque(e, t, vis) {
  if (e.v === 1) { anilloNitro(e, t, vis); return; } const cx = 310, cy = 594, f = aguja(e), ya = e.largada === 1 || e.largada === 3, va = enVerde(f) && !e.largada, on = Math.floor(t / 4) % 2; if (va || ya) brillo(cx, cy, 60, C.verde, 0.9); O(cx, cy, 42, C.tinta, 15);
  for (let i = 0; i < 30; i += 1) { const u = (i + 0.5) / 30, v = enVerde(u), lleno = f > i / 30; TINTE[i] = ya || (va && on) ? C.verde : v ? (lleno ? C.verde : mez32(C.verde, C.tinta, 15)) : lleno ? (u > V1 ? C.rojo : mez32(C.cian, C.blanco, Math.round(u * 20))) : mez32(C.morado, C.tinta, 14); }
  if (!ANILLO) ANILLO = segmentos(cx, cy); for (let k = 0; k < ANILLO.length; k += 2) M.px[ANILLO[k]] = TINTE[ANILLO[k + 1]]; if (va) texto('¡AHORA!', cx, 537 - on * 2, { t: 11, g: 0.21, al: 'c', c: [C.blanco, C.verde], b: C.tinta, bg: 1.8 });
}
function arranque(e, resto, t) { // la barra, bajo el semáforo
  const f = aguja(e, resto), ya = e.largada === 1 || e.largada === 3, va = enVerde(f) && !e.largada, tarde = f >= V1 && !e.largada, s = e.fase === 'carrera' ? suave((e.carreraT + resto - 44) / 18) : 0, y = 292 + s * 26, on = Math.floor(t / 4) % 2; if (s > 0.8) return; const c = ya || va ? C.verde : e.largada === 2 ? C.rojo : C.sombra, x0 = 62, w = 236;
  panel(48, y, 264, 50, { f: C.tinta, k: 27, b: c, g: ya || va ? 2.2 : 1.4, c: 7 }); if (va || ya) brillo(180, y + 25, 120, C.verde, 0.3);
  const [tx, tc, tam] = ya ? ['¡ARRANQUE PERFECTO!', C.verde, 12.5] : e.largada === 2 ? ['ANTES DE TIEMPO: SALES NORMAL', rgb(255, 150, 150), 8.6] : va ? ['¡AHORA!', on ? C.blanco : C.verde, 14] : tarde ? ['SE FUE EL VERDE: SALES NORMAL', C.gris, 8.6] : ['TOCA ARRANCA EN EL VERDE', C.blanco, 9.6]; texto(tx, 180, y + 16 - tam / 2, { t: tam, g: 0.21, al: 'c', c: tc });
  R(x0 - 1.4, y + 28.6, w + 2.8, 12.8, C.sombra); R(x0, y + 30, w, 10, C.noche); for (let k = 0; k < 32; k += 1) { const a = k / 32, z = enVerde(a + 0.5 / 32); if (!z) R(x0 + a * w + 0.5, y + 30, w / 32 - 1, 10, a > V0 ? mez32(C.rojo, C.tinta, f > a ? 2 : 17) : mez32(mez32(C.cian, C.nar, Math.round(a * 40)), C.tinta, f > a ? 2 : 20)); }
  R(x0 + V0 * w, y + 27.6, (V1 - V0) * w, 14.8, C.tinta); R(x0 + V0 * w + 1.2, y + 28.8, (V1 - V0) * w - 2.4, 12.4, va || ya ? (on ? C.blanco : C.verde) : mez32(C.verde, C.tinta, 5)); const x = x0 + f * w; if (!e.largada || e.fase === 'cuenta') { R(x - 2.4, y + 25.6, 4.8, 18.8, C.tinta); R(x - 1.2, y + 26.8, 2.4, 16.4, C.blanco); P([x - 5, y + 23, x + 5, y + 23, x, y + 29], C.blanco); }
}
function anilloFreno(e, t) { const u = 0.5 + 0.5 * Math.sin(t * 0.3); if (e.freno && e.sigue) brillo(50, 594, 52, C.cian, 0.4 + 0.3 * u); if (e.freno) O(50, 594, 41, e.sigue ? C.cian : C.rojo, 5 + Math.round(u * 3)); if (e.freno) for (let k = 0; k < 2; k += 1) A(50, 594, 38 + k * 3, 39.4 + k * 3, 0, 6.3, e.sigue ? C.cian : C.rojo, 24); }

// En la repetición y en los videos no están los botones de verdad: se dibujan aquí, moviéndose como los movió el jugador.
function mandos(e, vis) {
  if (e.fase !== 'carrera' && e.fase !== 'cuenta') return; perilla(e, vis); rotuloFreno(e); rotuloDerecha(e);
}
function perilla(e, vis) {
  const obj = e.pit ? 0 : e.vol / NIVELES; vis.perilla = (vis.perilla || 0) + (obj - (vis.perilla || 0)) * 0.35; A(180, 591, 41.6, 43, 0, 6.3, C.blanco, 9); O(180, 591, 41, C.blanco, 2); const x = 180 + vis.perilla * 30; O(x, 591, 17, C.cian, 11); O(x - 4, 586, 7, C.blanco, 12);
}
function rotuloFreno(e) { if (!e.freno) A(50, 594, 34.6, 36, 0, 6.3, C.blanco, 9); texto('FRENO', 50, 590, { t: 9, g: 0.19, al: 'c', c: C.blanco }); }
function rotuloDerecha(e) { const r = rotuloNitro(e); texto(r, 310, 590, { t: r.length > 5 ? 7.6 : 9, g: 0.19, al: 'c', c: C.blanco });
}

// ---------- rebufo: flechas sobre tu auto. Se llenan mientras vas pegado atrás de alguien; las llenas empujan al rebasarlo.
const flecha = (x, y, w, c, k = 32) => P([x - w, y + w * 0.62, x, y - w * 0.3, x + w, y + w * 0.62, x + w, y + w * 1.2, x, y + w * 0.28, x - w, y + w * 1.2], c, k);
function rebufo(e, A, t, vis) {
  const cap = A.rebufo, va = e.pts > 0 || e.carga > 0.02 || e.rebufo > 12; vis.rebK = limite((vis.rebK || 0) + (va || e.resT > 0 ? 0.12 : -0.08), 0, 1); if (vis.rebK < 0.15 || e.pit) return; const r = proyectar(e.x, PJ + vis.atras); if (!r) return;
  const S = M.S, x = limite(r.x / S, 56, M.AN - 56), y = r.y / S - (vis.altoMio || 104) - 18, c = PUNTO_C[Math.min(3, Math.max(1, e.pts))], g = 11, alto = 11.5;
  if (e.resT > 0) { const n = e.resN, k = e.resT / RESORTE_PASOS[n], q = PUNTO_C[n]; for (let i = 0; i < 3; i += 1) flecha(x, y - 4 - i * 13 - mod(t * 1.6, 13), g + 3 - i * 2, mez32(q, C.blanco, i * 6), Math.round(30 * k * (1 - i * 0.22))); return; }
  panel(x - 17, y - cap * alto - 1, 34, cap * alto + 9, { f: C.tinta, k: 17, b: e.pts >= cap ? c : null, g: 1.2, c: 5 });
  for (let i = 0; i < cap; i += 1) { const yy = y - i * alto - 6, llena = i < e.pts, u = 0.5 + 0.5 * Math.sin(t * 0.24 - i); flecha(x, yy, g, mez32(C.morado, C.tinta, 6)); if (llena) { brillo(x, yy + 4, 16, c, 0.3 + 0.2 * u); flecha(x, yy, g, mez32(c, C.blanco, Math.round(u * 12))); } else if (i === e.pts && e.carga > 0) { const w = g * Math.min(1, 0.2 + e.carga * 0.8); flecha(x, yy, w, mez32(PUNTO_C[Math.min(3, i + 1)], C.tinta, 6)); } }
  if (e.pts >= cap && Math.floor(t / 10) % 3) texto('¡REBÁSALO!', x, y - cap * alto - 12, { t: 8, g: 0.2, al: 'c', c: HIELO, b: C.tinta, bg: 1.6 });
}
// Freno: esquinas alrededor del auto al que le igualaste la velocidad
function mira(e, t) {
  if (!e.freno || !e.sigue || e.pit) return; const q = alFrente(e); if (!q) return; const z = q.z - V.cam, r = proyectar(q.x, z); if (!r || r.y > r.tapa + 2) return; const S = M.S, w = (300 * r.p) / S, x = r.x / S, y1 = r.y / S + 3, y0 = y1 - (330 * r.p) / S, l = Math.max(4, w * 0.3), g = 1.8, c = mez32(C.cian, C.blanco, Math.round((0.5 + 0.5 * Math.sin(t * 0.3)) * 16));
  for (const s of [-1, 1]) for (const [y, d] of [[y0, 1], [y1, -1]]) { R(s < 0 ? x - w : x + w - l, d > 0 ? y : y - g, l, g, c); R(s < 0 ? x - w : x + w - g, d > 0 ? y : y - l, g, l, c); }
}

// ---------- pits: aviso, entrada y tanque llenándose
function avisoPits(e, m, t) {
  const L0 = largoMapa(m), f = mod(e.dist, L0), p = m.pits[0], falta = p[0] + PIT_BOCA[0] - f, boca = bocaPits(p, f); if (!boca && (falta < 0 || falta > AVISO_PITS)) return false; const on = Math.floor(t / 9) % 2 === 0, y = 88, c = boca ? (on ? C.oro : C.nar) : C.nar;
  panel(56, y, 248, 44, { f: C.tinta, k: 26, b: c, g: 1.6, c: 6 }); icono(alcanza(e) ? 'llave' : 'gas', 77, y + 22, 12, c); texto(boca ? '¡CRUZA YA!' : `PITS A ${Math.max(0, Math.round(falta / 100) * 10)} M`, 98, y + 8, { t: 14, g: 0.2, c: boca ? C.blanco : c }); texto('CRUZA EL BORDILLO NARANJA', 98, y + 28, { t: 7.2, g: 0.18, c: C.blanco }); const d = mod(t * 0.6, 10); for (let k = 0; k < 3; k += 1) P([270 + k * 9 + d * 0.3, y + 12, 274 + k * 9 + d * 0.3, y + 12, 282 + k * 9 + d * 0.3, y + 22, 274 + k * 9 + d * 0.3, y + 32, 270 + k * 9 + d * 0.3, y + 32, 278 + k * 9 + d * 0.3, y + 22], (Math.floor(t / 6) + 3 - k) % 3 === 0 ? C.blanco : c);
  if (e.pitCruce > 0) { R(56, y + 44, 248 * Math.min(1, e.pitCruce / 9), 3, C.verde); } return true;
}
const unDecimal = (n, techo = false) => { const v = Math.max(0, techo ? Math.ceil(n * 10 - 1e-6) : Math.floor(n * 10 + 1e-6)); return `${Math.floor(v / 10)}.${v % 10}`; }; // lo que hay se redondea hacia abajo y lo que falta hacia arriba: si dicen lo mismo, alcanza
function enPits(e, m, t) { // el tanque en grande y una bandera en lo que te falta: tú decides cuándo salir
  const faltan = Math.max(0, vueltasQueFaltan(e)), hay = cuadros(e), y = 88, listo = e.pit === 2 && e.pitT >= PARADA_MIN, basta = hay >= Math.min(CUADROS, faltan), c = colorGas(e); panel(40, y, 280, e.pit === 2 ? 96 : 46, { f: C.tinta, k: 27, b: basta ? C.verde : C.cian, g: 1.6, c: 7 });
  if (e.pit !== 2) { texto(e.pit === 1 ? '¡A PITS!' : '¡A LA PISTA!', 180, y + 9, { t: 14, g: 0.21, al: 'c', c: HIELO }); texto(e.pit === 1 ? (e.repT > 0 ? 'AUTO REPARADO: 3 VIDAS' : 'PREPÁRATE PARA CARGAR') : `SALES CON GASOLINA PARA ${unDecimal(hay)} VUELTAS`, 180, y + 30, { t: 7.2, g: 0.18, al: 'c', c: e.repT > 0 ? C.verde : C.blanco }); return; }
  texto(`HAY ${unDecimal(hay)} VUELTAS`, 52, y + 10, { t: 9.4, g: 0.2, c: C.blanco }); texto(`TE FALTAN ${unDecimal(faltan, true)}`, 304, y + 10, { t: 9.4, g: 0.2, al: 'd', c: basta ? C.verde : C.oro }); tanque(52, y + 28, 256, 18, hay, c);
  if (faltan < CUADROS) { const k = Math.floor(faltan), x = 52 + k * 64 + (faltan - k) * 60; R(x - 1.6, y + 23, 3.2, 26, C.tinta); R(x - 0.8, y + 23.8, 1.6, 24.4, C.blanco); P([x - 2, y + 18.6, x + 11, y + 23.2, x - 2, y + 27.8], C.tinta); P([x - 0.8, y + 20, x + 8.6, y + 23.2, x - 0.8, y + 26.4], basta ? C.verde : C.blanco); }
  texto('CADA CUADRO ES UNA VUELTA CON UN NITRO', 180, y + 54, { t: 6.8, g: 0.18, al: 'c', c: C.gris });
  const on = Math.floor(t / 9) % 2; if (listo) { texto(basta ? 'YA ALCANZA: TOCA SALIR' : 'TOCA SALIR CUANDO QUIERAS', 164, y + 72, { t: 10, g: 0.2, al: 'c', c: on ? C.blanco : basta ? C.verde : C.cian }); for (let k = 0; k < 2; k += 1) icono('baja', 288 + k * 13, y + 77 + on * 2, 5, basta ? C.verde : C.cian); } else texto('CAMBIO DE LLANTAS', 180, y + 72, { t: 10, g: 0.2, al: 'c', c: C.oro });
}
// Seco: el auto avanza despacio un 10 % de vuelta. Dice cuánto queda y si llega a unos pits o a la meta.
function sinGas(e, m, t) {
  const L0 = largoMapa(m), max = RESERVA * L0, queda = Math.max(0, max - e.seco), y = 88, on = Math.floor(t / 9) % 2 === 0, p = m.pits[0], f = mod(e.dist, L0), aPits = p[0] + PIT_BOCA[0] - f, aMeta = m.vueltas * L0 - e.dist, metros = (d) => Math.max(10, Math.round(d / 100) * 10);
  const tx = bocaPits(p, f) ? '¡CRUZA A LOS PITS YA!' : aPits > 0 && aPits < queda ? `PITS A ${metros(aPits)} M: ¡SÍ LLEGAS!` : aMeta < queda ? `META A ${metros(aMeta)} M: ¡SÍ LLEGAS!` : queda > 0 ? 'EL AUTO SE VA DETENIENDO' : 'HASTA AQUÍ LLEGASTE';
  panel(56, y, 248, 46, { f: C.tinta, k: 27, b: on ? C.rojo : mez32(C.rojo, C.tinta, 12), g: 1.6, c: 6 }); icono('gas', 77, y + 21, 12, C.rojo); texto('¡SIN GASOLINA!', 98, y + 7, { t: 14, g: 0.2, c: on ? C.blanco : C.rojo }); texto(tx, 98, y + 26, { t: 7.2, g: 0.18, c: C.blanco }); R(98, y + 37, 194, 3.4, C.morado); R(98, y + 37, (194 * queda) / max, 3.4, C.rojo); return true;
}

// ---------- avisos grandes al centro. vis.avisos: [{ t1, t2, c, desde, dura }]
function avisos(vis, t) {
  const a = vis.aviso; if (!a) return; const q = t - a.desde; if (q > a.dura) { vis.aviso = null; return; } const e = entra(q, 0, 16), s = q > a.dura - 14 ? aparece(q, a.dura - 14, 14) : 0, y = 146 - s * 26, al = a.tam || 24; if (s > 0.9) return;
  const w = ancho(a.t1, { t: al, g: 0.21 }), x = 180 + (1 - e) * 240; const tam = w > 330 ? (al * 330) / w : al; texto(a.t1, x, y, { t: tam, g: 0.21, i: 0.18, al: 'c', c: a.c, b: C.tinta, bg: 2.6, so: C.morado, sf: 2.4 }); if (a.t2) texto(a.t2, 180 - (1 - e) * 240, y + tam + 9, { t: 10, g: 0.19, al: 'c', c: C.blanco, b: C.tinta, bg: 1.8 });
}
// ---------- semáforo de salida
export function semaforo(e, t) {
  const c = e.fase === 'cuenta' ? e.cuentaT : 0, ya = e.fase === 'carrera', q = e.carreraT; if (ya && q > 46) return; const s = ya ? suave((q - 26) / 20) : 0, y = 150 - s * 190 - (1 - entra(CUENTA_PASOS - c, 0, 20)) * 0, n = ya ? 0 : Math.ceil(c / 60);
  panel(74, y, 212, 66, { f: [C.panel, C.tinta], k: 31, b: C.sombra, g: 1.6, c: 9 }); R(96, y - 20, 4, 20, C.sombra); R(260, y - 20, 4, 20, C.sombra); for (let k = 0; k < 3; k += 1) { const x = 116 + k * 64, on = ya || 3 - n >= k, col = ya ? C.verde : C.rojo; O(x, y + 33, 23, C.tinta); if (on) brillo(x, y + 33, 40, col, 0.9); O(x, y + 33, 19, on ? col : mez32(C.tinta, C.rojo, 5)); if (on) { O(x - 5, y + 27, 6, mez32(col, C.blanco, 20)); } }
  if (ya) texto('¡YA!', 180, y + 84, { t: 46, g: 0.22, i: 0.18, al: 'c', c: HIELO, b: C.tinta, bg: 3, so: C.azul, sf: 3.4 }); else { const u = (60 - (c % 60 || 60)) / 60, k = 1 + (1 - Math.min(1, u * 5)) * 0.4; texto(String(n), 180, y + 78 - (k - 1) * 30, { t: 46 * k, g: 0.2, al: 'c', c: CROMO, b: C.tinta, bg: 3, so: C.mag, sf: 3 }); if (e.ronda === 0 && e.v === 1) { panel(50, 288, 260, 22, { f: C.tinta, k: 22, b: C.sombra, g: 1, c: 4 }); texto('TOCA NITRO JUSTO EN EL ¡YA!: SALIDA PERFECTA', 180, 296, { t: 7, g: 0.17, al: 'c', c: C.oro }); } }
}

// Nombre del auto que llevas adelante, sobre su techo
function rivalCerca(e, vis) {
  let b = null, dz = 2600; for (const q of e.rivales) { const d = q.z - e.dist; if (d > 40 && d < dz) { dz = d; b = q; } } if (!b || e.pit) return; const z = b.z - V.cam, r = proyectar(b.x, z); if (!r || r.y > r.tapa + 2) return; const p = pilotosDe(e)[b.k], S = M.S, x = limite(r.x / S, 60, M.AN - 60), y = r.y / S - 330 * (r.p / S) - 15, tx = `${e.pos - 1}º ${p.nombre}`, as = esAs(e, b.k), w = ancho(tx, { t: 7, g: 0.18 }) + (as ? 35 : 24); if (y < (M.ACOSTADO ? 64 : 128) || (e.freno && e.sigue)) return;
  panel(x - w / 2, y - 3, w, 13, { f: C.tinta, k: as ? 26 : 20, b: as ? C.oro : null, g: 1, c: 3 }); if (as) icono('estrella', x + w / 2 - 8, y + 3.6, 4.6, C.oro); bandera(p.pais, x - w / 2 + 4, y - 0.2, 11, 7.4); texto(tx, x - w / 2 + 19, y, { t: 7, g: 0.18, c: C.blanco });
}

// Consejos de la primera vez: una franja arriba de tu auto, corta y sin parar la carrera
function consejo(vis, t) { const a = vis.consejo; if (!a) return; const q = t - a.desde; if (q > a.dura) { vis.consejo = null; return; } const k = Math.min(aparece(q, 0, 12), 1 - aparece(q, a.dura - 12, 12)), w = ancho(a.t, { t: 8.6, g: 0.19 }) + 46, y = 332 + (1 - k) * 12; if (k < 0.3) return; panel(180 - w / 2, y, w, 26, { f: rgb(20, 60, 96), k: 29, b: C.cian, g: 1.4, c: 6 }); icono(a.ic || 'pregunta', 180 - w / 2 + 17, y + 13, 7.4, C.oro, rgb(20, 60, 96)); texto(a.t, 180 - w / 2 + 32, y + 9, { t: 8.6, g: 0.19, c: C.blanco }); }

function racha(e) {
  if (e.racha > 1 && e.rachaT > 0) { const k = e.rachaT / RACHA_PASOS; texto('RACHA', 352, 470, { t: 8, g: 0.2, al: 'd', c: C.gris, b: C.tinta, bg: 1.4 }); texto(`×${e.racha}`, 352, 481, { t: 24, g: 0.21, i: 0.18, al: 'd', c: FLOR, b: C.tinta, bg: 2 }); R(300, 509, 52, 3.4, C.tinta); R(300 + 52 * (1 - k), 509, 52 * k, 3.4, C.mag); }
}
function flotantes(vis, t) {
  for (const p of vis.flotan) { const q = t - p.desde; if (q > 50) continue; const u = q / 50, tam = p.tam || 9; texto(p.t, Math.min(p.x, 349 - ancho(p.t, { t: tam, g: 0.2 }) / 2), p.y - u * 34, { t: tam, g: 0.2, i: 0.16, al: 'c', c: p.c, b: C.tinta, bg: 1.8 }); } vis.flotan = vis.flotan.filter((p) => t - p.desde <= 50);
}
function golpe(vis) {
  if (vis.golpe > 0) { const k = Math.min(9, Math.round(vis.golpe * 0.4)); for (let i = 0; i < 4; i += 1) { const a = i * 13; RA(0, a, 12, M.AL - a * 2, C.rojo, k); RA(M.AN - 12, a, 12, M.AL - a * 2, C.rojo, k); } RA(0, 0, M.AN, M.AL, C.rojo, k >> 1); }
}

// Todo el tablero durante la carrera
export function tablero(e, t, vis, v) {
  const m = MAPAS[e.mapa], A = autosDe(e)[e.auto], corre = e.fase === 'carrera', quiere = pidePits(e); if (corre) { mira(e, t); rivalCerca(e, vis); rebufo(e, A, t, vis); }
  minimapa(m, e, t, quiere); vueltas(e, m, t, vis); posicion(e, t, vis); instrumentos(e, t, vis); velocimetro(e, v); if (arrancando(e)) anilloArranque(e, t, vis); else anilloNitro(e, t, vis); anilloFreno(e, t); if (vis.repite) mandos(e, vis); else botonPausa(); if (e.fase === 'cuenta' || e.carreraT < 50) semaforo(e, t); if (e.v !== 1 && (e.fase === 'cuenta' || e.carreraT < 64)) arranque(e, t - vis.t, t);
  let ocupado = false; if (corre && e.gas <= 0 && !e.pit && e.v !== 1) ocupado = sinGas(e, m, t); else if (corre && quiere) ocupado = avisoPits(e, m, t); if (corre && e.pit) { enPits(e, m, t); ocupado = true; }
  racha(e); flotantes(vis, t); golpe(vis); if (!ocupado && !(corre && e.carreraT < 46)) avisos(vis, t); if (corre && !e.pit) consejo(vis, t);
}
// Con el teléfono acostado son las mismas piezas en otro lugar: mapa y tanque a la izquierda, vueltas al centro, lugar y velocidad a la derecha.
// La palanca queda bajo el pulgar izquierdo; FRENO y NITRO, bajo el derecho. MANDOS dice a la página dónde poner los botones de verdad.
export const MANDOS = () => { const d = M.AN - M.DE; return { palanca: [M.IZ + 88, 268, 52], freno: [d - 158, 306, 37], nitro: [d - 62, 284, 37], pausa: [M.IZ + 98, 6, 38] }; };
export function tableroAcostado(e, t, vis, v) {
  const m = MAPAS[e.mapa], A = autosDe(e)[e.auto], corre = e.fase === 'carrera', quiere = pidePits(e), c = M.AN / 2 - 180, K = MANDOS(), en = (x, y, f) => { M.origen(x, y); f(); }, i = M.IZ, d = M.AN - M.DE - 360;
  if (corre) { mira(e, t); rivalCerca(e, vis); rebufo(e, A, t, vis); } golpe(vis);
  en(i, 0, () => minimapa(m, e, t, quiere)); en(c + 8, -2, () => vueltas(e, m, t, vis)); en(d, 0, () => posicion(e, t, vis)); en(i, -330, () => instrumentos(e, t, vis, 60)); en(d + 246, -350, () => velocimetro(e, v));
  en(K.nitro[0] - 310, K.nitro[1] - 594, () => { if (arrancando(e)) anilloArranque(e, t, vis); else anilloNitro(e, t, vis); rotuloDerecha(e); }); en(K.freno[0] - 50, K.freno[1] - 594, () => { O(50, 594, 36, C.tinta, 15); anilloFreno(e, t); rotuloFreno(e); }); en(K.palanca[0] - 180, K.palanca[1] - 591, () => { O(180, 591, 41, C.tinta, 8); perilla(e, vis); }); if (!vis.repite) en(i + 92, -91, botonPausa);
  en(d - 96, -262, () => racha(e)); en(d - 172, -222, () => flotantes(vis, t));
  en(c, -86, () => { if (e.fase === 'cuenta' || e.carreraT < 50) semaforo(e, t); }); en(c, -98, () => { if (e.v !== 1 && (e.fase === 'cuenta' || e.carreraT < 64)) arranque(e, t - vis.t, t); });
  let ocupado = false; en(c, -20, () => { if (corre && e.gas <= 0 && !e.pit && e.v !== 1) ocupado = sinGas(e, m, t); else if (corre && quiere) ocupado = avisoPits(e, m, t); if (corre && e.pit) { enPits(e, m, t); ocupado = true; } });
  en(c, -66, () => { if (!ocupado && !(corre && e.carreraT < 46)) avisos(vis, t); }); en(c, -142, () => { if (corre && !e.pit) consejo(vis, t); }); M.origen();
}
export { inicioCurva };
