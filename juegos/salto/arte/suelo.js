// Salto · el camino: se forma por trozos de 64 px a partir de las alturas de la partida (rampas, escalones, huecos, islas y túneles).
import { Lamina, trama, luz, mezcla, tinte, azarEn, limite, ruido, halo } from './pincel.js';
import { ESCENARIOS, piezasDe } from './escenarios.js';
import { nivelEn } from '../sim.js';
export const ANCHO_T = 64; const HONDO = 320, N = tinte('#120a26');

// ---------- Láminas de cada mundo, listas una sola vez ----------
const LISTOS = {};
const deLamina = (w, h, px) => { const L = new Lamina(1, 1); L.w = w; L.h = h; L.px = px; return L.lienzo(); };
// Una pieza ya pintada (aquí o en el taller) se vuelve lienzo y queda guardada.
function guardar(id, { nombre, k, w, h, px }) {
  const E = ESCENARIOS[id], m = LISTOS[id] || (LISTOS[id] = { E, capas: [], adornos: [], lamparas: [], n: 0 });
  if (nombre === 'cielo') m.cielo = m.cielo || deLamina(w, h, px);
  else if (nombre === 'capa') { if (!m.capas[k]) { const c = px[(h - 1) * w + 8]; m.capas[k] = { ...E.capas[k], q: deLamina(w, h, px), fin: `rgb(${c & 255},${(c >> 8) & 255},${(c >> 16) & 255})` }; } }
  else if (nombre === 'abajo') { const c = px[(h - 1) * w + 8]; m.abajo = m.abajo || { ...E.abajo, q: deLamina(w, h, px), fin: `rgb(${c & 255},${(c >> 8) & 255},${(c >> 16) & 255})` }; }
  else m[nombre] = m[nombre] || px;
  if (m.cielo && m.abajo && m.roca && m.costra && m.muro && E.capas.every((_, q) => m.capas[q])) {
    if (!m.adornos.length) { const T = tinte(E.niebla); m.adornos = E.adornos.map(([f, a, b]) => { const L = new Lamina(a, b); f(L); for (let q = 0; q < L.px.length; q += 1) if (L.px[q]) L.px[q] = mezcla(L.px[q], T, 0.34); return L.lienzo(); }); } // apagados: se ven detrás de lo que sí importa
    if (!m.lamparas.length) for (let q = 0; q < (E.tunel.cuadros || 1); q += 1) { const L = new Lamina(32, 30); E.tunel.lampara(L, q); m.lamparas.push(L.lienzo()); }
    m.halo = m.halo || halo(70, E.tunel.luz, 6); m.completo = true;
  }
  return m;
}
export const listo = (id) => Boolean(LISTOS[id] && LISTOS[id].completo);
// El taller pinta los mundos en otro hilo: el juego nunca se detiene a dibujar un fondo. Si el teléfono no lo permite, se pinta aquí.
let obrero = null; const pedidos = new Set();
export function pedir(id) {
  if (listo(id) || pedidos.has(id) || obrero === false) return; pedidos.add(id);
  try {
    if (!obrero) { obrero = new Worker(new URL('./taller.js', import.meta.url), { type: 'module' }); obrero.onmessage = (ev) => guardar(ev.data.id, ev.data); obrero.onerror = () => { obrero = false; }; }
    obrero.postMessage(id);
  } catch (_) { obrero = false; }
}
export const sinTaller = () => obrero === false;
export function mundoListo(id) { if (!listo(id)) for (const x of piezasDe(id)) { guardar(id, x); if (listo(id)) break; } return LISTOS[id]; }

// ---------- Trozos ----------
// Para cada columna: H piso (o nada en un hueco), C techo del túnel, D hasta dónde sube la roca de encima.
function columnas(e, m, x0, n) {
  const H = new Float64Array(n), C = new Float64Array(n), D = new Float64Array(n), U = new Float64Array(n); let i = 0;
  for (let k = 0; k < n; k += 1) {
    const x = x0 + k; while (i < e.segs.length - 1 && x >= e.segs[i].x + e.segs[i].w) i += 1;
    const s = e.segs[i], z = s.a + ((s.b - s.a) * limite(x - s.x, 0, s.w)) / s.w; U[k] = z; H[k] = s.hueco ? -1e4 : z; C[k] = 0; D[k] = 0;
    if (s.techo) { const b = e.bocas.find((q) => x >= q[0] && x < q[1]) || [s.x, s.x + s.w]; C[k] = z + s.techo; D[k] = C[k] + m.E.tunel.perfil(x - b[0], b[1] - x); }
  }
  return { H, C, D, U };
}
// Se forja por partes (12 columnas por cuadro) para que correr nunca se trabe; si hace falta ya, se termina de un jalón.
function* forjar(e, m, idx) {
  const M = 5, n = ANCHO_T + M * 2, x0 = idx * ANCHO_T - M, { H, C, D, U } = columnas(e, m, x0, n);
  let lo = 1e9, hi = -1e9, tun = false; for (let k = 0; k < n; k += 1) { lo = Math.min(lo, U[k]); hi = Math.max(hi, U[k]); if (C[k]) tun = true; }
  const arriba = Math.ceil(tun ? hi + 640 : hi + 12), abajo = Math.floor(lo - HONDO), alto = arriba - abajo, L = new Lamina(ANCHO_T, alto), px = L.px, { roca, costra, muro } = m, T = m.E.tunel, filoL = luzDe(m, 1.35), raya = m.E.linea ? tinte(m.E.linea) : N;
  for (let c = 0; c < ANCHO_T; c += 1) {
    if (c && c % 12 === 0) yield null;
    const k = c + M, x = x0 + k, h = H[k], hr = Math.round(h), u = ((x % 256) + 256) % 256;
    // Piso
    if (h > -9000) {
      for (let z = hr + 9; z >= abajo; z -= 1) {
        const y = arriba - z; if (y < 0 || y >= alto) continue; const d = hr - z;
        let col = d + 10 < 32 ? costra[(d + 10) * 256 + u] : 0;
        if (!col && d >= 0) {
          col = roca[(((-z % 256) + 256) % 256) * 256 + u];
          let f = 1.02 - limite(d / 230) * 0.62; if (d < 22) f *= 0.72 + 0.28 * (d / 22); // sombra bajo la costra
          let izq = 0, der = 0; for (let q = 1; q <= 4; q += 1) { if (!izq && H[k - q] < z) izq = q; if (!der && H[k + q] < z) der = q; }
          if (izq) f *= izq === 1 ? 0.3 : 1.5 - izq * 0.1; else if (der) f *= der === 1 ? 0.3 : 0.62;
          const g = f * 7, w = Math.floor(g) + (g - Math.floor(g) > trama(x, y) ? 1 : 0); col = w >= 7 && w < 8 ? col : luz(col, w / 7);
        } else if (col && d >= 0) { if (H[k - 1] < z - 0.5 && d > 0 && H[k - 1] < h - 4) col = raya; else if (H[k + 1] < z - 0.5 && d > 0 && H[k + 1] < h - 4) col = raya; }
        if (col) px[y * ANCHO_T + c] = col;
      }
    }
    // Túnel: muro del fondo, techo y la roca de encima
    if (C[k]) {
      const cr = Math.round(C[k]), dr = Math.min(arriba - 1, Math.round(D[k])), piso = Math.max(h, U[k] - HONDO), sig = Math.round(x / T.cada) * T.cada, lx = x - sig, lz = nivelEn(e, sig) + 172 - 10 - (T.baja || 0), hueco = h < -9000;
      for (let z = cr; z > piso; z -= 1) {
        const y = arriba - z; if (y < 0 || y >= alto || px[y * ANCHO_T + c]) continue; const col = muro[(((-z % 256) + 256) % 256) * 256 + u];
        if (!col || (hueco && z < U[k] - 60)) continue;
        const dl = Math.hypot(lx, (z - lz) * 1.1), f = Math.max(0.56, 1.36 - dl / 96) * (cr - z < 14 ? 0.55 + (cr - z) / 30 : 1) * (hueco ? limite(1 - (U[k] - z) / 60) : 1), g = f * 6, w = Math.floor(g) + (g - Math.floor(g) > trama(x, y) ? 1 : 0);
        px[y * ANCHO_T + c] = w <= 0 ? N : luz(col, w / 6);
      }
      for (let z = cr; z <= dr + 9; z += 1) {
        const y = arriba - z; if (y < 0 || y >= alto) continue; const a = z - cr, b = dr - z; let col = 0;
        const tope = b + 10 < 32 && b + 10 >= 0 ? costra[(b + 10) * 256 + u] : 0;
        if (tope && dr < arriba - 2) col = tope;
        else if (b >= 0) { col = roca[(((-z % 256) + 256) % 256) * 256 + u]; const g = (a < 2 ? 0.25 : a < 9 ? 1.15 : 0.9 - limite(a / 240) * 0.5) * 7, w = Math.floor(g) + (g - Math.floor(g) > trama(x, y) ? 1 : 0); col = luz(col, w / 7); if (a >= 2 && a < 5) col = mezcla(col, filoL, 0.55); if (!C[k - 1] || !C[k + 1] || D[k - 1] < z - 6 || D[k + 1] < z - 6) col = N; }
        if (col) px[y * ANCHO_T + c] = col;
      }
      if (T.viga && Math.abs(((x % 128) + 128) % 128 - 64) > 52) for (let z = cr - 1; z > cr - 9; z -= 1) { const y = arriba - z; if (y >= 0 && y < alto) px[y * ANCHO_T + c] = tinte(cr - z < 3 ? '#c88a50' : cr - z < 7 ? '#8a5230' : '#3a1c18'); }
    }
  }
  return { q: L.lienzo(), arriba };
}
const luzDe = (m) => tinte(m.E.tunel.luz);
const CACHES = new WeakMap();
const cacheDe = (e) => { let c = CACHES.get(e); if (!c || c.mundo !== e.mundo) { c = { mundo: e.mundo, t: new Map(), islas: new WeakMap() }; CACHES.set(e, c); } return c; };
function labrar(e, m, c, i, ya) {
  if (!c.obra || c.obra.i !== i) c.obra = { i, g: forjar(e, m, i) };
  let p; do p = c.obra.g.next(); while (ya && !p.done); if (!p.done) return null;
  c.obra = null; c.t.set(i, p.value); return p.value;
}
// Dibuja el camino visible. X: posición del mundo en el borde izquierdo; Y(z): altura → pantalla.
export function camino(g, e, m, X, Y) {
  const c = cacheDe(e), a = Math.floor(X / ANCHO_T), b = Math.floor((X + 360) / ANCHO_T);
  for (let i = a; i <= b; i += 1) { let t = c.t.get(i); if (!t) t = labrar(e, m, c, i, true); g.drawImage(t.q, i * ANCHO_T - X, Y(t.arriba)); }
  for (let i = b + 1; i <= b + 2; i += 1) if (!c.t.has(i)) { if (e.hasta > (i + 1) * ANCHO_T + 8) labrar(e, m, c, i, false); break; } // los que siguen, por adelantado
  for (const i of c.t.keys()) if (i < a - 1 || i > b + 3) c.t.delete(i);
}
// Islas y plataformas: la misma costra y roca, con la base redondeada.
export function isla(e, m, p) {
  const c = cacheDe(e); let q = c.islas.get(p); if (q) return q;
  const w = Math.round(p.w), hondo = p.isla ? 70 : 17, L = new Lamina(w, hondo + 12), s = Math.round(p.x) & 255;
  for (let x = 0; x < w; x += 1) {
    const u = x / (w - 1), t = p.isla ? 12 + Math.sin(u * Math.PI) ** 0.6 * 34 + ruido((x + s) / 9, 1, 99, 9, 3) * 16 * Math.sin(u * Math.PI) : 14, X = (x + s) & 255;
    for (let d = -9; d < t; d += 1) {
      if (d >= 0 && Math.min(x, w - 1 - x) < Math.max(0, 2 - d)) continue;
      let col = d + 10 < 32 ? m.costra[(d + 10) * 256 + X] : 0; if (d > t - 4 && !p.isla) col = 0;
      if (!col && d >= 0) { const f = (1.05 - (d / t) * 0.5) * (x < 3 ? 1.25 : x > w - 4 ? 0.6 : 1) * (d < 16 ? 0.8 : 1), g = f * 7, k = Math.floor(g) + (g - Math.floor(g) > trama(x, d + 9) ? 1 : 0); col = luz(m.roca[((d + 40) & 255) * 256 + X], k / 7); }
      if (col) L.p(x, d + 10, col);
    }
  }
  L.contorno(m.E.linea ? tinte(m.E.linea) : N); q = L.lienzo(); c.islas.set(p, q); return q;
}
// Adornos sobre el piso: su lugar sale de la posición, así la repetición se ve igual.
export function adornos(e, m, X, dibuja) {
  if (!m.adornos.length) return;
  for (let i = Math.floor((X - 60) / 58); i <= (X + 400) / 58; i += 1) {
    const r = azarEn(i, e.mundo, 77); if (r > 0.62) continue; const q = m.adornos[Math.floor(azarEn(i, e.mundo, 13) * m.adornos.length)], x = Math.round(i * 58 + azarEn(i, 3, 5) * 26), a = q.width / 2;
    const s = e.segs.find((t) => x < t.x + t.w); if (!s || s.hueco || s.a !== s.b || x - a < s.x + 2 || x + a > s.x + s.w - 2) continue;
    dibuja(q, x - a, s.a, s.techo);
  }
}
