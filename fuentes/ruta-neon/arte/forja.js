// Persever Z · forja: convierte modelos 3D hechos por código en sprites de pixel art, en cualquier ángulo y tamaño.
// Cada pixel se decide votando 3×3 muestras (material y luz), se reduce a una rampa de pocos tonos con tramado y lleva contorno oscuro.
// Así un auto se ve de lado cuando lo rebasas, gira de verdad en un trompo y mantiene los faros nítidos aunque esté lejos.
import { sprite, TRAMA } from './marco.js';

// Curva suave que pasa por los puntos [[t, valor], …] (t creciente)
export function curva(p) {
  return (t) => {
    if (t <= p[0][0]) return p[0][1]; const n = p.length - 1; if (t >= p[n][0]) return p[n][1];
    let i = 0; while (t > p[i + 1][0]) i += 1;
    const [t0, a] = p[i], [t1, b] = p[i + 1], h = t1 - t0, u = (t - t0) / h;
    const ma = i > 0 ? ((b - p[i - 1][1]) / (t1 - p[i - 1][0])) * h : b - a, mb = i < n - 1 ? ((p[i + 2][1] - a) / (p[i + 2][0] - t0)) * h : b - a, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * ma + (-2 * u3 + 3 * u2) * b + (u3 - u2) * mb;
  };
}

export function malla() {
  const v = [], n = [], uv = [], m = [], fns = [];
  const M = { v, n, uv, m, fns };
  const mat = (x) => (typeof x === 'function' ? -(fns.indexOf(x) >= 0 ? fns.indexOf(x) + 1 : fns.push(x)) : x);
  M.tri = (a, b, c, mt, na, nb, nc, ua = [0, 0], ub = [0, 0], uc = [0, 0]) => { v.push(...a, ...b, ...c); n.push(...na, ...nb, ...nc); uv.push(...ua, ...ub, ...uc); m.push(mat(mt)); };
  // Superficie: f(u, w) → [x, y, z]; material: número o función (u, w) → número. dom = [u0, u1, w0, w1]. aUV cambia lo que recibe el material.
  M.superficie = (f, nu, nw, mt, dom = [0, 1, 0, 1], voltea = false, aUV = null) => {
    const [u0, u1, w0, w1] = dom, P = [], N = [], du = (u1 - u0) / nu, dw = (w1 - w0) / nw, e = 1e-3;
    const nor = (a, b, c) => { let x = b[1] * c[2] - b[2] * c[1], y = b[2] * c[0] - b[0] * c[2], z = b[0] * c[1] - b[1] * c[0]; const l = Math.hypot(x, y, z) || 1, s = voltea ? -1 : 1; x *= s / l; y *= s / l; z *= s / l; return [x, y, z]; };
    for (let i = 0; i <= nu; i += 1) for (let j = 0; j <= nw; j += 1) {
      const u = u0 + du * i, w = w0 + dw * j, p = f(u, w), pu = f(Math.min(u1, u + e * Math.abs(u1 - u0)), w), pu0 = f(Math.max(u0, u - e * Math.abs(u1 - u0)), w), pw = f(u, Math.min(w1, w + e * Math.abs(w1 - w0))), pw0 = f(u, Math.max(w0, w - e * Math.abs(w1 - w0)));
      P.push(p); N.push(nor(p, [pu[0] - pu0[0], pu[1] - pu0[1], pu[2] - pu0[2]], [pw[0] - pw0[0], pw[1] - pw0[1], pw[2] - pw0[2]]));
    }
    const id = (i, j) => i * (nw + 1) + j;
    for (let i = 0; i < nu; i += 1) for (let j = 0; j < nw; j += 1) {
      const a = id(i, j), b = id(i + 1, j), c = id(i + 1, j + 1), d = id(i, j + 1), U = (q, r) => (aUV ? aUV(u0 + du * q, w0 + dw * r) : [u0 + du * q, w0 + dw * r]);
      M.tri(P[a], P[b], P[c], mt, N[a], N[b], N[c], U(i, j), U(i + 1, j), U(i + 1, j + 1)); M.tri(P[a], P[c], P[d], mt, N[a], N[c], N[d], U(i, j), U(i + 1, j + 1), U(i, j + 1));
    }
    return M;
  };
  M.cuad = (a, b, c, d, mt, nn) => { // plano: a, b, c, d en orden; uv de 0 a 1
    const p = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], q = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; let x = p[1] * q[2] - p[2] * q[1], y = p[2] * q[0] - p[0] * q[2], z = p[0] * q[1] - p[1] * q[0]; const l = Math.hypot(x, y, z) || 1; const N = nn || [x / l, y / l, z / l];
    M.tri(a, b, c, mt, N, N, N, [0, 0], [1, 0], [1, 1]); M.tri(a, c, d, mt, N, N, N, [0, 0], [1, 1], [0, 1]); return M;
  };
  M.caja = (x0, x1, y0, y1, z0, z1, mt, caras = {}) => {
    const c = (k) => caras[k] || mt;
    M.cuad([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], c('atras'), [0, 0, -1]); M.cuad([x1, y0, z1], [x0, y0, z1], [x0, y1, z1], [x1, y1, z1], c('frente'), [0, 0, 1]);
    M.cuad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], c('arriba'), [0, 1, 0]); M.cuad([x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0], c('abajo'), [0, -1, 0]);
    M.cuad([x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1], c('izq'), [-1, 0, 0]); M.cuad([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], c('der'), [1, 0, 0]); return M;
  };
  // Cilindro acostado a lo ancho (rueda) o de pie; tapa: material de la cara de afuera (función polar (r, ángulo))
  M.rueda = (x0, x1, y, z, r, banda, tapa, lado, nseg = 20) => {
    M.superficie((a, t) => [x0 + (x1 - x0) * t, y + Math.cos(a) * r, z + Math.sin(a) * r], nseg, 1, banda, [0, Math.PI * 2, 0, 1], true);
    const x = lado > 0 ? Math.max(x0, x1) : Math.min(x0, x1); M.superficie((k, a) => [x, y + Math.cos(a) * r * k, z + Math.sin(a) * r * k], 2, nseg, tapa, [0, 1, 0, Math.PI * 2], lado < 0); return M;
  };
  M.torno = (perfil, nseg, mt, cx = 0, cz = 0) => { // superficie de revolución: perfil(t) → [radio, y]
    M.superficie((a, t) => { const [r, y] = perfil(t); return [cx + Math.sin(a) * r, y, cz - Math.cos(a) * r]; }, nseg, perfil.n || 24, mt, [0, Math.PI * 2, 0, 1], true); return M;
  };
  return M;
}

// Materiales: cada uno dice su primer número de color, cuántos tonos tiene y cómo recibe la luz.
// tipo: 'pintura' (brilla y refleja el cielo), 'vidrio', 'mate', 'metal', 'luz' (número fijo: no recibe sombra)
const LUZ = [-0.42, 0.74, -0.53];
const TIPOS = { pintura: 0, vidrio: 1, mate: 2, metal: 3, luz: 4 };
// Luz de un punto para los cuatro tipos de material, en q[0..3]: difusa + reflejo del cielo (con línea oscura de horizonte) + destello
function brillo(nx, ny, nz, y, q, i) {
  const l = nx * LUZ[0] + ny * LUZ[1] + nz * LUZ[2], d = l > 0 ? l : 0, ry = -2 * nz * ny, rx = -2 * nz * nx, sube = ny > 0 ? ny : 0;
  const cielo = ry > 0.55 ? 0.6 : ry > 0.06 ? 1 - (ry - 0.06) * 0.8 : ry > -0.06 ? 0.12 : 0.24 - ry * 0.12;
  const rl = rx * LUZ[0] + ry * LUZ[1] + (1 - 2 * nz * nz) * LUZ[2], esp = rl > 0.86 ? (rl - 0.86) * 5 : 0;
  q[i] = (0.1 + 0.4 * d + 0.25 * cielo + 0.03 * sube + esp * 0.9) * (y < 0.75 ? 0.5 + y * 0.67 : 1);
  q[i + 1] = 0.08 + 0.62 * cielo * (0.55 + 0.45 * sube) + esp; q[i + 2] = 0.16 + 0.62 * d + 0.12 * ny; q[i + 3] = 0.12 + 0.35 * d + 0.55 * cielo + esp;
}

// Dónde pisa: cinco cuadriláteros [x, y] × 4 en pixeles del sprite. El primero es la sombra de todo el auto; los otros, el apoyo de cada rueda (se alarga hacia atrás para que asome bajo el hule).
function pisada(P, ve) {
  const q = (x0, x1, z0, z1) => [...ve(x0, z0), ...ve(x1, z0), ...ve(x1, z1), ...ve(x0, z1)], l = Math.min(...P.map((p) => p[0] - p[2])), r = Math.max(...P.map((p) => p[0] + p[2])), a = Math.min(...P.map((p) => p[1])), b = Math.max(...P.map((p) => p[1]));
  return [q(l + 0.06, r - 0.06, a - 0.1, b + 0.2), ...P.map((p) => q(p[0] - p[2] - 0.03, p[0] + p[2] + 0.03, p[1] - p[3] * 0.46, p[1] + p[3] * 0.5))];
}

let zb = new Float32Array(1), bb = new Float32Array(1), bc = new Float32Array(1), tb = new Int32Array(1), QL = new Float32Array(1), mb = new Uint8Array(1), sb = new Float32Array(1), PX = new Float32Array(1), PY = new Float32Array(1), PZ = new Float32Array(1);
const votos = new Float32Array(96), luzV = new Float32Array(96);
// Forja un sprite. o: { giro (rad, + = trompa a la derecha), cabeceo (rad, cámara desde arriba), alabeo, ancho (px que mide «ref» metros), ref, dist, yc, materiales, contorno, tinta, zApoyo }
export function forjar(M, o) {
  if (!M.V) { M.V = new Float32Array(M.v); M.N = new Float32Array(M.n); M.U = new Float32Array(M.uv); M.T = new Int16Array(M.m); }
  const F = o.ancho > 84 ? 2 : 3, k = (o.ancho * F) / o.ref, cg = Math.cos(o.giro || 0), sg = Math.sin(o.giro || 0), cc = Math.cos(o.cabeceo), sc = Math.sin(o.cabeceo), ca = Math.cos(o.alabeo || 0), sa = Math.sin(o.alabeo || 0), D = o.dist, yc = o.yc || 0.5, { V, N, U, T } = M, nt = T.length, mats = o.materiales;
  if (QL.length < nt * 12) QL = new Float32Array(nt * 12);
  if (!mats.tp) { mats.tp = mats.map((m) => (m ? TIPOS[m.tipo] : 4)); mats.pe = mats.map((m) => (m && m.peso) || 1); }
  const { tp, pe } = mats;
  if (PX.length < nt * 3) { PX = new Float32Array(nt * 3); PY = new Float32Array(nt * 3); PZ = new Float32Array(nt * 3); }
  // 1. vértices a la vista. firme: los que no se ladean con la carrocería (las ruedas)
  const [f0, f1] = M.firme || [0, 0];
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (let i = 0, j = 0; i < nt * 3; i += 1, j += 3) {
    let x = V[j], y = V[j + 1]; const z = V[j + 2];
    if (sa && (i < f0 || i >= f1)) { const xx = x * ca - (y - 0.3) * sa; y = 0.3 + (y - 0.3) * ca + x * sa; x = xx; }
    const a = x * cg + z * sg, b = -x * sg + z * cg, yy = y * cc + b * sc, zz = b * cc - y * sc, e = D / (D + zz) * k, px = a * e, py = -(yy - yc) * e;
    PX[i] = px; PY[i] = py; PZ[i] = zz; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py;
  }
  const borde = o.contorno === undefined ? 1 : o.contorno, ox = (Math.floor(x0 / F) - borde) * F, oy = (Math.floor(y0 / F) - borde) * F, w = Math.ceil((x1 - ox) / F) + borde, h = Math.ceil((y1 - oy) / F) + borde, W = w * F, H = h * F, tot = W * H;
  if (zb.length < tot) { zb = new Float32Array(tot); bb = new Float32Array(tot); bc = new Float32Array(tot); tb = new Int32Array(tot); mb = new Uint8Array(tot); sb = new Float32Array(tot); }
  zb.fill(1e9, 0, tot); tb.fill(-1, 0, tot); mb.fill(0, 0, tot);
  // 2. qué triángulo se ve en cada muestra (sin luz todavía)
  for (let t = 0; t < nt; t += 1) {
    const i = t * 3, q = t * 9;
    // de espaldas a la cámara: no se ve
    if ((-N[q] * sg + N[q + 2] * cg) * cc - N[q + 1] * sc > 0.35 && (-N[q + 3] * sg + N[q + 5] * cg) * cc - N[q + 4] * sc > 0.35 && (-N[q + 6] * sg + N[q + 8] * cg) * cc - N[q + 7] * sc > 0.35) continue;
    const ax = PX[i] - ox, ay = PY[i] - oy, bx = PX[i + 1] - ox, by = PY[i + 1] - oy, cx = PX[i + 2] - ox, cy = PY[i + 2] - oy, area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (area < 1e-6 && area > -1e-6) continue;
    const mx0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)), mx1 = Math.min(W - 1, Math.floor(Math.max(ax, bx, cx) - 0.5)), my0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), my1 = Math.min(H - 1, Math.floor(Math.max(ay, by, cy) - 0.5)); if (mx1 < mx0 || my1 < my0) continue;
    for (let c = 0; c < 3; c += 1) { // luz en las tres esquinas
      let nx = N[q + c * 3], ny = N[q + c * 3 + 1]; const nz = N[q + c * 3 + 2]; if (sa && (i < f0 || i >= f1)) { const g = nx * ca - ny * sa; ny = ny * ca + nx * sa; nx = g; }
      const b = -nx * sg + nz * cg; let vx = nx * cg + nz * sg, vy = ny * cc + b * sc, vz = b * cc - ny * sc; if (vz > 0.02) { vx = -vx; vy = -vy; vz = -vz; }
      brillo(vx, vy, vz, V[q + c * 3 + 1], QL, (i + c) * 4);
    }
    const ia = 1 / area, bX = (cy - ay) * ia, bY = -(cx - ax) * ia, cX = -(by - ay) * ia, cY = (bx - ax) * ia, za = PZ[i], zbA = PZ[i + 1] - za, zcA = PZ[i + 2] - za;
    for (let y = my0; y <= my1; y += 1) {
      const dy = y + 0.5 - ay; let wb = (mx0 + 0.5 - ax) * bX + dy * bY, wc = (mx0 + 0.5 - ax) * cX + dy * cY;
      for (let p = y * W + mx0, f = y * W + mx1; p <= f; p += 1, wb += bX, wc += cX) { if (wb < 0 || wc < 0 || wb + wc > 1) continue; const z = za + wb * zbA + wc * zcA; if (z < zb[p]) { zb[p] = z; tb[p] = t; bb[p] = wb; bc[p] = wc; } }
    }
  }
  // 3. material y luz de lo que se ve
  for (let p = 0; p < tot; p += 1) {
    const t = tb[p]; if (t < 0) continue;
    const wb = bb[p], wc = bc[p], wa = 1 - wb - wc; let mm = T[t];
    if (mm < 0) { const r = t * 6; mm = M.fns[-mm - 1](wa * U[r] + wb * U[r + 2] + wc * U[r + 4], wa * U[r + 1] + wb * U[r + 3] + wc * U[r + 5]); }
    mb[p] = mm; const k2 = tp[mm]; if (k2 === 4) { sb[p] = 0; continue; }
    const i = t * 12 + k2; sb[p] = wa * QL[i] + wb * QL[i + 4] + wc * QL[i + 8];
  }
  // 4. votación de las muestras → pixel
  const S = sprite(w, h), d = S.d, vis = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    let llenos = 0, nv = 0;
    for (let j = 0; j < F; j += 1) for (let i = 0, p = (y * F + j) * W + x * F; i < F; i += 1, p += 1) { const m = mb[p]; if (!m) continue; llenos += 1; const pm = pe[m]; if (!votos[m]) { vis[nv] = m; nv += 1; luzV[m] = 0; } votos[m] += pm; luzV[m] += sb[p] * pm; }
    if (!nv) continue; let mj = 0, vm = 0; for (let i = 0; i < nv; i += 1) if (votos[vis[i]] > vm) { vm = votos[vis[i]]; mj = vis[i]; }
    if (llenos * 2 >= F * F) { const k2 = mats[mj]; let t = 0; if (k2.tipo !== 'luz') { t = (luzV[mj] / vm) * k2.n + ((TRAMA[((y & 3) << 2) | (x & 3)] - 7.5) / 16) * (k2.trama === undefined ? 0.7 : k2.trama); t = Math.max(0, Math.min(k2.n - 1, Math.floor(t))); } d[y * w + x] = k2.i + t; }
    for (let i = 0; i < nv; i += 1) votos[vis[i]] = 0;
  }
  // 5. contorno
  if (borde && o.ancho > 16) { const c = o.tinta, viejo = d.slice(); for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { const p = y * w + x; if (viejo[p]) continue; if ((x > 0 && viejo[p - 1]) || (x < w - 1 && viejo[p + 1]) || (y > 0 && viejo[p - w]) || (y < h - 1 && viejo[p + w])) d[p] = c; } }
  // apoyo: el punto (0, 0, z de apoyo) del modelo
  const e0 = D / (D + (o.zApoyo || 0) * cc) * k; S.ax = -ox / F; S.ay = (-(((o.zApoyo || 0) * sc) - yc) * e0 - oy) / F;
  if (M.pisa) S.huella = pisada(M.pisa, (x, z) => { const a = x * cg + z * sg, b = -x * sg + z * cg, e = (D / (D + b * cc)) * k; return [(a * e - ox) / F, (-(b * sc - yc) * e - oy) / F]; }); return S;
}
