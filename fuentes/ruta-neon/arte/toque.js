// Persever Z · lo que tienen en común las pantallas del menú: zonas que se tocan, botones, encabezado, neones y paso de una pantalla a otra.
// Cada pantalla se dibuja completa en cada cuadro y va anotando dónde se puede tocar y qué pasa al tocar.
import { rgb, mez32, limite } from './marco.js';
import { C, CROMO, panel, boton, marco, icono, R, RA, texto, ancho, entra } from './ui.js';
import { neon } from './trofeos.js';

export const T = { t: 0, baja: null, foco: -1, sonidos: [], aviso: null, arrastra: null }; let Z = [], viejas = [];
export const sfx = (n) => { if (T.sonidos.length < 6) T.sonidos.push(n); };
export const avisa = (t, c = C.nar) => { T.aviso = { t, c, desde: T.t }; };
export function limpiar() { viejas = Z; Z = []; }
// Anota una zona. Devuelve si está apretada o tiene el foco del teclado.
export function zona(x, y, w, h, f, o = {}) { const i = Z.push({ x, y, w, h, f, ...o }) - 1; return { apretada: Boolean(T.baja && T.baja.i === i && !T.baja.fuera), foco: T.foco === i && !o.mudo }; }
const busca = (x, y) => { for (let i = Z.length - 1; i >= 0; i -= 1) { const z = Z[i]; if (x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h) return i; } return -1; };
export function puntero(tipo, x, y, dedo) {
  if (!Z.length) Z = viejas; if (tipo === 'baja') { if (T.baja) return; T.foco = -1; T.baja = { i: busca(x, y), x0: x, y0: y, x, dedo, fuera: false, corrio: 0 }; return; } const b = T.baja; if (!b || b.dedo !== dedo) return;
  if (tipo === 'mueve') { const dx = x - b.x; b.x = x; b.corrio += Math.abs(dx); if (T.arrastra && b.y0 < T.arrastra.hasta) T.arrastra.mueve(dx); b.fuera = Math.abs(x - b.x0) > 14 || Math.abs(y - b.y0) > 18 || busca(x, y) !== b.i; return; }
  const z = Z[b.i]; T.baja = null; if (tipo === 'sube' && z && !b.fuera && z.f) z.f(); else if (tipo === 'sube' && T.arrastra && T.arrastra.suelta && b.y0 < T.arrastra.hasta) T.arrastra.suelta(x - b.x0);
}
export function tecla(k) {
  if (!Z.length) Z = viejas; const l = Z.map((z, i) => i).filter((i) => Z[i].f && !Z[i].mudo); if (k === 'Escape') { const z = Z.find((q) => q.atras); if (z) z.f(); return Boolean(z); } if (!l.length) return false; if (k === 'Enter' || k === ' ') { const z = Z[T.foco] || Z.find((q) => q.primero) || Z[l[0]]; z.f(); return true; }
  const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; if (!dir) return false; const de = Z[T.foco]; sfx('cambio'); if (!de) { T.foco = Math.max(0, Z.findIndex((q) => q.primero)); if (!Z[T.foco].f) [T.foco] = l; return true; }
  let mejor = -1, d0 = 1e9; for (const i of l) { if (i === T.foco) continue; const z = Z[i], dx = z.x + z.w / 2 - de.x - de.w / 2, dy = z.y + z.h / 2 - de.y - de.h / 2, va = dx * dir[0] + dy * dir[1]; if (va < 4) continue; const d = va + 2.4 * Math.abs(dx * dir[1] + dy * dir[0]); if (d < d0) { d0 = d; mejor = i; } } if (mejor >= 0) T.foco = mejor; return true;
}

// ---------- piezas
export function bt(x, y, w, h, t, f, o = {}) { const z = zona(x, y, w, h, f && (() => { sfx(o.suena || 'elegir'); f(); }), o), a = z.apretada ? 2 : 0; boton(x, y + a, w, h - 4, t, { c: f ? o.c || C.mag : C.sombra, tam: o.tam || 13, icono: o.icono, sel: Boolean(o.sel) || z.foco, fase: T.t, claro: f ? C.blanco : C.gris }); return a; }
const anchoPildora = (n) => ancho(String(Math.round(n)), { t: 11, g: 0.21, tab: true }) + 32;
export function pildora(x, y, n, t = T.t) { const s = String(Math.round(n)), w = anchoPildora(n); panel(x - w, y, w, 24, { f: rgb(10, 40, 40), k: 28, b: rgb(90, 220, 100), g: 1.2, c: 6 }); neon(x - w + 13, y + 12, 7.4, t); texto(s, x - 9, y + 6.6, { t: 11, g: 0.21, al: 'd', c: rgb(190, 255, 170), tab: true }); return w; }
export function encabezado(tx, volver, { sub = null, neones = null, t = T.t } = {}) {
  RA(0, 0, 360, 54, C.tinta, 23); R(0, 54, 360, 1.4, C.mag); R(0, 56.4, 360, 0.8, C.cian); const cabe = neones === null ? 290 : 266 - anchoPildora(neones), w0 = ancho(tx, { t: 17, g: 0.21 }), tam = Math.min(17, (17 * cabe) / w0), w = (w0 * tam) / 17, cx = neones === null ? 196 : 66 + w / 2, u = entra(t, 0, 16); texto(tx, cx + (1 - u) * 200, (sub ? 12 : 18) + (17 - tam) / 2, { t: tam, g: 0.21, i: 0.16, al: 'c', c: CROMO, b: C.tinta, bg: 1.6 }); if (sub) texto(sub, cx - w / 2, 37, { t: 7, g: 0.17, c: C.gris });
  if (volver) { const z = zona(0, 0, 62, 56, () => { sfx('atras'); volver(); }, { atras: true }); boton(12, 11 + (z.apretada ? 2 : 0), 42, 30, '', { c: C.morado, sel: z.foco, fase: t }); icono('atras', 33, 26 + (z.apretada ? 2 : 0), 9, C.blanco); } if (neones !== null) pildora(352, 15, neones, t);
}
export const elegido = (x, y, w, h, c, corte = 5) => marco(x, y, w, h, c, T.t, corte);
export function plata(x, y, r) { const { oro, tinta, blanco } = C; for (const [q, c] of [[r, tinta], [r * 0.88, rgb(206, 214, 236)], [r * 0.62, rgb(150, 160, 200)]]) icono('disco', x, y, q, c); texto('1', x, y - r * 0.5, { t: r, g: 0.24, al: 'c', c: blanco }); return oro; }
// Aviso corto que cae de arriba (compra, sin señal…)
export function avisos(t) { const a = T.aviso; if (!a) return; const q = t - a.desde; if (q > 170 || q < 0) { T.aviso = null; return; } const k = Math.min(entra(q, 0, 14), limite((170 - q) / 12, 0, 1)), w = Math.min(340, ancho(a.t, { t: 8.6, g: 0.19 }) + 28), y = 62 - (1 - k) * 60; panel(180 - w / 2, y, w, 26, { f: mez32(a.c, C.tinta, 18), k: 31, b: a.c, g: 1.4, c: 6 }); texto(a.t, 180, y + 9, { t: 8.6, g: 0.19, al: 'c', c: C.blanco }); }
// Paso de una pantalla a otra: franjas que se recogen
export function telon(t) { if (t >= 13) return; const u = limite(t / 13, 0, 1); for (let k = 0; k < 10; k += 1) { const w = 360 * (1 - u) ** 1.5 * (1 - k * 0.04); if (w > 1) R(k % 2 ? 360 - w : 0, k * 64, w, 64.6, k % 2 ? rgb(26, 12, 56) : C.tinta); } }
