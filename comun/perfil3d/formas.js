// Constructor de formas del Perfil en 3D: piezas simples, superficies libres, mechones y mallas orgánicas.
// Cada vértice lleva color y material: 0 mate, 1 barniz, 2 metal, 3 luz propia, 4 follaje, 5 tela que ondea.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
export { THREE };

/* ---------- Azar con semilla ---------- */
let _s = 1234567;
export const semilla = n => { _s = (n >>> 0) || 1; };
export function az() { _s = (_s + 0x6D2B79F5) >>> 0; let t = _s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
export const rnd = (a = 1, b) => b === undefined ? az() * a : a + az() * (b - a);
export const elige = l => l[Math.floor(az() * l.length)];
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const suave = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const TAU = Math.PI * 2;

const _c = new THREE.Color(), _hsl = {};
const cacheColor = new Map();
export function rgb(hex) { // color sRGB a lineal, con memoria
  let v = cacheColor.get(hex); if (!v) { _c.set(hex); v = [_c.r, _c.g, _c.b]; cacheColor.set(hex, v); } return v;
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _k = new THREE.Vector3();
export function M(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  _e.set(rx, ry, rz); _q.setFromEuler(_e); return new THREE.Matrix4().compose(_p.set(x, y, z), _q, _k.set(sx, sy, sz));
}

/* ---------- Geometrías base (listas de posiciones, normales e índices) ---------- */
const memo = new Map();
const guarda = (k, f) => { let v = memo.get(k); if (!v) { v = f(); memo.set(k, v); } return v; };

// Caja con canto biselado: caras planas y cantos que atrapan la luz.
function cajaBisel(w, h, d, r) {
  r = Math.min(r, w * .49, h * .49, d * .49);
  const P = [], N = [], I = []; const X = w / 2, Y = h / 2, Z = d / 2, s = 1 / Math.sqrt(2), c = 1 / Math.sqrt(3);
  const quad = (a, b, cc, dd, na, nb, nc, nd) => { const o = P.length / 3; P.push(...a, ...b, ...cc, ...dd); N.push(...na, ...nb, ...nc, ...nd); I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  const x = X - r, y = Y - r, z = Z - r;
  // caras
  const cara = (n, a, b, cc, dd) => quad(a, b, cc, dd, n, n, n, n);
  cara([0, 0, 1], [-x, -y, Z], [x, -y, Z], [x, y, Z], [-x, y, Z]); cara([0, 0, -1], [x, -y, -Z], [-x, -y, -Z], [-x, y, -Z], [x, y, -Z]);
  cara([1, 0, 0], [X, -y, z], [X, -y, -z], [X, y, -z], [X, y, z]); cara([-1, 0, 0], [-X, -y, -z], [-X, -y, z], [-X, y, z], [-X, y, -z]);
  cara([0, 1, 0], [-x, Y, z], [x, Y, z], [x, Y, -z], [-x, Y, -z]); cara([0, -1, 0], [-x, -Y, -z], [x, -Y, -z], [x, -Y, z], [-x, -Y, z]);
  // cantos
  const nx = [1, 0, 0], ny = [0, 1, 0], nz = [0, 0, 1], neg = v => [-v[0], -v[1], -v[2]];
  const canto = (a, b, cc, dd, n1, n2) => quad(a, b, cc, dd, n1, n1, n2, n2);
  // verticales
  canto([x, y, Z], [x, -y, Z], [X, -y, z], [X, y, z], nz, nx); canto([X, y, -z], [X, -y, -z], [x, -y, -Z], [x, y, -Z], nx, neg(nz));
  canto([-x, y, -Z], [-x, -y, -Z], [-X, -y, -z], [-X, y, -z], neg(nz), neg(nx)); canto([-X, y, z], [-X, -y, z], [-x, -y, Z], [-x, y, Z], neg(nx), nz);
  // superiores
  canto([-x, y, Z], [x, y, Z], [x, Y, z], [-x, Y, z], nz, ny); canto([x, y, -Z], [-x, y, -Z], [-x, Y, -z], [x, Y, -z], neg(nz), ny);
  canto([X, y, z], [X, y, -z], [x, Y, -z], [x, Y, z], nx, ny); canto([-X, y, -z], [-X, y, z], [-x, Y, z], [-x, Y, -z], neg(nx), ny);
  // inferiores
  canto([x, -y, Z], [-x, -y, Z], [-x, -Y, z], [x, -Y, z], nz, neg(ny)); canto([-x, -y, -Z], [x, -y, -Z], [x, -Y, -z], [-x, -Y, -z], neg(nz), neg(ny));
  canto([X, -y, -z], [X, -y, z], [x, -Y, z], [x, -Y, -z], nx, neg(ny)); canto([-X, -y, z], [-X, -y, -z], [-x, -Y, -z], [-x, -Y, z], neg(nx), neg(ny));
  // esquinas
  const esq = (a, b, cc, n1, n2, n3) => { const o = P.length / 3; P.push(...a, ...b, ...cc); N.push(...n1, ...n2, ...n3); I.push(o, o + 1, o + 2); };
  for (const sx of [1, -1]) for (const sy of [1, -1]) for (const sz of [1, -1]) {
    const a = [sx * x, sy * y, sz * Z], b = [sx * X, sy * y, sz * z], cc = [sx * x, sy * Y, sz * z];
    const na = [0, 0, sz], nb = [sx, 0, 0], nc = [0, sy, 0];
    if (sx * sy * sz > 0) esq(a, b, cc, na, nb, nc); else esq(a, cc, b, na, nc, nb);
  }
  return { P, N, I };
}
const cajaSimple = guarda('caja', () => { const g = new THREE.BoxGeometry(1, 1, 1); return { P: [...g.attributes.position.array], N: [...g.attributes.normal.array], I: [...g.index.array] }; });
const deGeo = g => ({ P: [...g.attributes.position.array], N: [...g.attributes.normal.array], I: g.index ? [...g.index.array] : [...Array(g.attributes.position.count).keys()], g });
export const esfera = (s = 14, t = 10) => guarda(`esf${s}_${t}`, () => deGeo(new THREE.SphereGeometry(1, s, t)));
const media = (s = 14, t = 6) => guarda(`med${s}_${t}`, () => deGeo(new THREE.SphereGeometry(1, s, t, 0, TAU, 0, Math.PI / 2)));
const cilindro = (rt, rb, seg, abierto) => guarda(`cil${rt}_${rb}_${seg}_${abierto}`, () => deGeo(new THREE.CylinderGeometry(rt, rb, 1, seg, 1, !!abierto)));
const dona = (R, r, a = 8, b = 24, arco = TAU) => guarda(`dona${R}_${r}_${a}_${b}_${arco}`, () => deGeo(new THREE.TorusGeometry(R, r, a, b, arco)));

const cuadroF = { P: [-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], N: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], I: [0, 1, 2, 0, 2, 3] };

/* ---------- Constructor ---------- */
export class B {
  constructor({ ruina = false, jit = .02, ao = true } = {}) {
    this.P = []; this.N = []; this.C = []; this.I = []; this.luces = []; this.pila = []; this.T = null; this.ruina = ruina; this.jit = jit; this.ao = ao; this.hueso = null; this.H = []; this.W = [];
  }
  entra(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) { const m = M(x, y, z, rx, ry, rz, s, s, s); this.pila.push(this.T); this.T = this.T ? this.T.clone().multiply(m) : m; return this; }
  sale() { this.T = this.pila.pop(); return this; }
  /** A qué hueso obedece el vértice: número, o [hueso, peso, hueso, peso…] según su lugar */
  pesa(x, y, z) { const h = typeof this.hueso === 'function' ? this.hueso(x, y, z) : this.hueso; if (typeof h === 'number') { this.H.push(h, 0, 0, 0); this.W.push(255, 0, 0, 0); return; } let t = 0; for (let q = 1; q < 8; q += 2) t += h[q] || 0; for (let q = 0; q < 4; q++) { this.H.push(h[q * 2] || 0); this.W.push(Math.round((h[q * 2 + 1] || 0) / t * 255)); } }
  // agrega una forma; color puede ser texto o función(x,y,z locales) -> texto
  suma(f, m, color, mat = 0, jit = this.jit) {
    const o = this.P.length / 3, n = f.P.length / 3;
    if (this.ruina) { // piezas torcidas y hundidas
      const t = rnd(); if (t < .1 && n < 200) return this;
      m = m.clone(); const e = m.elements; if (t < .5) { _m.makeRotationFromEuler(_e.set(rnd(-.05, .05), rnd(-.06, .06), rnd(-.05, .05))); const px = e[12], py = e[13], pz = e[14]; m.setPosition(0, 0, 0); m.premultiply(_m); m.setPosition(px, py - rnd(.03), pz); }
    }
    if (this.T) m = _m.multiplyMatrices(this.T, m).clone();
    const e = m.elements, nm = new THREE.Matrix3().getNormalMatrix(m).elements, det = m.determinant() < 0;
    const fn = typeof color === 'function', j = jit ? 1 + rnd(-jit, jit) * 2 : 1, j2 = jit ? rnd(-jit, jit) * .6 : 0;
    let cr, cg, cb; if (!fn) { const c = rgb(color); cr = c[0] * j + j2 * .3; cg = c[1] * j; cb = c[2] * j - j2 * .3; }
    const fm = typeof mat === 'function';
    for (let k = 0; k < n; k++) {
      const x = f.P[k * 3], y = f.P[k * 3 + 1], z = f.P[k * 3 + 2], nx = f.N[k * 3], ny = f.N[k * 3 + 1], nz = f.N[k * 3 + 2];
      const Y = e[1] * x + e[5] * y + e[9] * z + e[13];
      this.P.push(e[0] * x + e[4] * y + e[8] * z + e[12], Y, e[2] * x + e[6] * y + e[10] * z + e[14]);
      let a = nm[0] * nx + nm[3] * ny + nm[6] * nz, b = nm[1] * nx + nm[4] * ny + nm[7] * nz, c = nm[2] * nx + nm[5] * ny + nm[8] * nz; const l = Math.hypot(a, b, c) || 1; a /= l; b /= l; c /= l;
      this.N.push(a, b, c);
      if (fn) { const q = rgb(color(x, y, z, k)); cr = q[0] * j; cg = q[1] * j; cb = q[2] * j; }
      // sombra de contacto: más oscuro junto al piso y por debajo de las piezas
      let s = 1; if (this.ao && !fm && mat !== 3) { s = lerp(.74, 1, suave(-.05, .55, Y)); if (b < -.2) s *= lerp(1, .72, -b); }
      this.C.push(clamp(cr * s, 0, 1), clamp(cg * s, 0, 1), clamp(cb * s, 0, 1), fm ? mat(x, y, z, k) : mat);
      if (this.hueso !== null) this.pesa(this.P[this.P.length - 3], Y, this.P[this.P.length - 1]);
    }
    for (let k = 0; k < f.I.length; k += 3) det ? this.I.push(o + f.I[k], o + f.I[k + 2], o + f.I[k + 1]) : this.I.push(o + f.I[k], o + f.I[k + 1], o + f.I[k + 2]);
    return this;
  }
  caja(w, h, d, x, y, z, color, { rx = 0, ry = 0, rz = 0, r = .035, m = 0, jit } = {}) {
    r = Math.min(r, Math.min(w, h, d) * .32);
    const f = r > .008 ? guarda(`cb${w.toFixed(3)}_${h.toFixed(3)}_${d.toFixed(3)}_${r.toFixed(3)}`, () => cajaBisel(w, h, d, r)) : cajaSimple;
    return this.suma(f, r > .008 ? M(x, y, z, rx, ry, rz) : M(x, y, z, rx, ry, rz, w, h, d), color, m, jit);
  }
  cil(rt, rb, h, x, y, z, color, { seg = 14, rx = 0, ry = 0, rz = 0, m = 0, abierto = false, jit } = {}) { return this.suma(cilindro(+rt.toFixed(3), +rb.toFixed(3), seg, abierto), M(x, y, z, rx, ry, rz, 1, h, 1), color, m, jit); }
  cono(r, h, x, y, z, color, o = {}) { return this.cil(0, r, h, x, y, z, color, o); }
  esf(rx, ry, rz, x, y, z, color, { seg = 14, tapa = 10, m = 0, gx = 0, gy = 0, gz = 0, jit } = {}) { return this.suma(esfera(seg, tapa), M(x, y, z, gx, gy, gz, rx, ry, rz), color, m, jit); }
  bola(r, x, y, z, color, o = {}) { return this.esf(r, r, r, x, y, z, color, o); }
  domo(r, h, x, y, z, color, { seg = 16, tapa = 6, m = 0, rx = 0, rz = 0 } = {}) { return this.suma(media(seg, tapa), M(x, y, z, rx, 0, rz, r, h, r), color, m); }
  dona(R, r, x, y, z, color, { rx = 0, ry = 0, rz = 0, a = 7, b = 26, arco = TAU, m = 0, jit } = {}) { return this.suma(dona(+R.toFixed(3), +r.toFixed(3), a, b, arco), M(x, y, z, rx, ry, rz), color, m, jit); }
  // Torno: perfil [[radio, alto], ...]; color texto o función(gajo, tramo, totalGajos)
  torno(perfil, x, y, z, color, { seg = 18, m = 0, liso = true, rx = 0, rz = 0, ry = 0, cerrar = false } = {}) {
    const f = { P: [], N: [], I: [] }, n = perfil.length, cols = [], fn = typeof color === 'function';
    const nor = []; for (let k = 0; k < n; k++) { const a = perfil[Math.max(0, k - 1)], b = perfil[Math.min(n - 1, k + 1)]; const dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1; nor.push([dy / l, -dr / l]); }
    for (let s = 0; s < seg; s++) for (let k = 0; k < n - 1; k++) {
      const o = f.P.length / 3, a0 = s / seg * TAU, a1 = (s + 1) / seg * TAU, A = perfil[k], C = perfil[k + 1];
      let nA = nor[k], nC = nor[k + 1]; if (!liso) { const dr = C[0] - A[0], dy = C[1] - A[1], l = Math.hypot(dr, dy) || 1; nA = nC = [dy / l, -dr / l]; }
      for (const [r, a, h, nn] of [[A[0], a0, A[1], nA], [A[0], a1, A[1], nA], [C[0], a1, C[1], nC], [C[0], a0, C[1], nC]]) { f.P.push(Math.sin(a) * r, h, Math.cos(a) * r); f.N.push(Math.sin(a) * nn[0], nn[1], Math.cos(a) * nn[0]); if (fn) cols.push(color(s, k, seg)); }
      f.I.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
    let q = 0; return this.suma(f, M(x, y, z, rx, ry, rz), fn ? (() => cols[q++]) : color, m, fn ? 0 : undefined);
  }
  // Tubo que sigue una lista de puntos
  tubo(pts, r, color, { seg = 6, m = 2, cerrado = false, jit } = {}) {
    const f = { P: [], N: [], I: [] }, n = pts.length, V = pts.map(p => p.isVector3 ? p : new THREE.Vector3(...p));
    const t = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), a = new THREE.Vector3(), b = new THREE.Vector3(); let prev = null;
    for (let k = 0; k < n; k++) {
      const p0 = V[cerrado ? (k - 1 + n) % n : Math.max(0, k - 1)], p1 = V[cerrado ? (k + 1) % n : Math.min(n - 1, k + 1)]; t.subVectors(p1, p0).normalize();
      if (!prev) { up.set(0, 1, 0); if (Math.abs(t.y) > .95) up.set(1, 0, 0); a.crossVectors(up, t).normalize(); } else { a.copy(prev).addScaledVector(t, -prev.dot(t)).normalize(); }
      prev = a.clone(); b.crossVectors(t, a);
      for (let s = 0; s < seg; s++) { const g = s / seg * TAU, c = Math.cos(g), d = Math.sin(g), nx = a.x * c + b.x * d, ny = a.y * c + b.y * d, nz = a.z * c + b.z * d; f.P.push(V[k].x + nx * r, V[k].y + ny * r, V[k].z + nz * r); f.N.push(nx, ny, nz); }
    }
    const K = cerrado ? n : n - 1; for (let k = 0; k < K; k++) for (let s = 0; s < seg; s++) { const A = k * seg + s, Bb = k * seg + (s + 1) % seg, C = ((k + 1) % n) * seg + (s + 1) % seg, D = ((k + 1) % n) * seg + s; f.I.push(A, Bb, C, A, C, D); }
    return this.suma(f, M(), color, m, jit);
  }
  barra(x0, y0, z0, x1, y1, z1, r, color, o = {}) { return this.tubo([[x0, y0, z0], [x1, y1, z1]], r, color, o); }
  // Polígono extruido con frente en +z
  placa(pts, prof, x, y, z, color, { rx = 0, ry = 0, rz = 0, m = 0, s = 1, jit } = {}) {
    const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0] * s, p[1] * s))); const g = new THREE.ExtrudeGeometry(sh, { depth: prof, bevelEnabled: false, curveSegments: 6 }); g.translate(0, 0, -prof / 2);
    return this.suma(deGeo(g), M(x, y, z, rx, ry, rz), color, m, jit);
  }
  /** Superficie libre: f(u, v) da [x, y, z]; color texto o función(u, v). grosor > 0 la vuelve una lámina con canto */
  superficie(nu, nv, f, color, { m = 0, cierra = false, inv = false, grosor = 0, dentro } = {}) {
    const g = { P: [], N: [], I: [] }, cols = [], fn = typeof color === 'function', e = .002, U = nu + 1, V = nv + 1, a = new THREE.Vector3(), b2 = new THREE.Vector3(), n = new THREE.Vector3(), W = [];
    const w = u => cierra ? ((u % 1) + 1) % 1 : u;
    for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) {
      const u = i / nu, v = j / nv, p = f(w(u), v), u0 = cierra ? u - e : Math.max(0, u - e), u1 = cierra ? u + e : Math.min(1, u + e), v0 = Math.max(0, v - e), v1 = Math.min(1, v + e);
      const A = f(w(u0), v), Bq = f(w(u1), v), C = f(w(u), v0), D = f(w(u), v1); a.set(Bq[0] - A[0], Bq[1] - A[1], Bq[2] - A[2]); b2.set(D[0] - C[0], D[1] - C[1], D[2] - C[2]); n.crossVectors(a, b2); if (n.lengthSq() < 1e-16) n.set(0, v > .5 ? 1 : -1, 0); n.normalize(); if (inv) n.negate();
      g.P.push(...p); g.N.push(n.x, n.y, n.z); W.push([p, [n.x, n.y, n.z]]); if (fn) cols.push(color(w(u), v));
    }
    const q = (A, Bq, C, D) => inv ? g.I.push(A, C, Bq, A, D, C) : g.I.push(A, Bq, C, A, C, D);
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) q(j * U + i, j * U + i + 1, (j + 1) * U + i + 1, (j + 1) * U + i);
    if (grosor) {
      const o = g.P.length / 3; for (let k = 0; k < W.length; k++) { const [p, q2] = W[k]; g.P.push(p[0] - q2[0] * grosor, p[1] - q2[1] * grosor, p[2] - q2[2] * grosor); g.N.push(-q2[0], -q2[1], -q2[2]); if (fn || dentro) cols.push(typeof dentro === 'function' ? dentro(w((k % U) / nu), Math.floor(k / U) / nv) : dentro || color(w((k % U) / nu), Math.floor(k / U) / nv)); }
      if (dentro && !fn) for (let k = 0; k < W.length; k++) cols.splice(k, 0, color);
      const r = (A, Bq, C, D) => inv ? g.I.push(A, Bq, C, A, C, D) : g.I.push(A, C, Bq, A, D, C); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) r(o + j * U + i, o + j * U + i + 1, o + (j + 1) * U + i + 1, o + (j + 1) * U + i);
      const borde = (A, Bq) => { const h = g.P.length / 3, pa = W[A][0], pb = W[Bq][0], na = W[A][1], nb = W[Bq][1], ia = [pa[0] - na[0] * grosor, pa[1] - na[1] * grosor, pa[2] - na[2] * grosor], ib = [pb[0] - nb[0] * grosor, pb[1] - nb[1] * grosor, pb[2] - nb[2] * grosor]; a.set(pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]); b2.set(ia[0] - pa[0], ia[1] - pa[1], ia[2] - pa[2]); n.crossVectors(a, b2).normalize(); g.P.push(...pa, ...pb, ...ib, ...ia); for (let k = 0; k < 4; k++) { g.N.push(n.x, n.y, n.z); if (cols.length) cols.push(cols[A]); } g.I.push(h, h + 1, h + 2, h, h + 2, h + 3); };
      const S = inv ? (x, y) => borde(y, x) : borde; for (let i = 0; i < nu; i++) { S(i + 1, i); S(nv * U + i, nv * U + i + 1); } if (!cierra) for (let j = 0; j < nv; j++) { S(j * U, (j + 1) * U); S((j + 1) * U + nu, j * U + nu); }
    }
    return this.suma(g, M(), cols.length ? (x, y, z, k) => cols[k] : color, m, fn ? 0 : undefined);
  }
  /** Mechón o cuerno: tubo que se afina sobre una curva. r(t) o número */
  mechon(pts, r, color, { seg = 9, n = 12, m = 0, plano = 1 } = {}) {
    const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'centripetal'), L = c.getSpacedPoints(n), R = typeof r === 'function' ? r : t => r * Math.pow(Math.max(0, 1 - Math.pow(t, 1.7)), .75), g = { P: [], N: [], I: [] }, t = new THREE.Vector3(), a = new THREE.Vector3(), b2 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), cols = []; let prev = null; const fn = typeof color === 'function';
    for (let k = 0; k <= n; k++) { t.subVectors(L[Math.min(n, k + 1)], L[Math.max(0, k - 1)]).normalize(); if (!prev) { up.set(0, 1, 0); if (Math.abs(t.y) > .9) up.set(0, 0, 1); a.crossVectors(up, t).normalize(); } else a.copy(prev).addScaledVector(t, -prev.dot(t)).normalize(); prev = a.clone(); b2.crossVectors(t, a); const q = Math.max(.0008, R(k / n)); for (let s = 0; s < seg; s++) { const w = s / seg * TAU; v.copy(a).multiplyScalar(Math.cos(w)).addScaledVector(b2, Math.sin(w) * plano); g.P.push(L[k].x + v.x * q, L[k].y + v.y * q, L[k].z + v.z * q); v.normalize(); g.N.push(v.x, v.y, v.z); if (fn) cols.push(color(k / n, s / seg)); } }
    for (let k = 0; k < n; k++) for (let s = 0; s < seg; s++) { const A = k * seg + s, Bb = k * seg + (s + 1) % seg; g.I.push(A, Bb, Bb + seg, A, Bb + seg, A + seg); }
    for (const [k, d] of [[0, -1], [n, 1]]) { const o = g.P.length / 3; t.subVectors(L[Math.min(n, k + 1)], L[Math.max(0, k - 1)]).normalize().multiplyScalar(d); g.P.push(L[k].x, L[k].y, L[k].z); g.N.push(t.x, t.y, t.z); if (fn) cols.push(color(k / n, 0)); for (let s = 0; s < seg; s++) d < 0 ? g.I.push(o, k * seg + (s + 1) % seg, k * seg + s) : g.I.push(o, k * seg + s, k * seg + (s + 1) % seg); }
    return this.suma(g, M(), fn ? (x, y, z, k) => cols[k] : color, m, fn ? 0 : undefined);
  }
  /** Escala sin girar: para aplanar lo que siga */
  estira(sx = 1, sy = 1, sz = 1, x = 0, y = 0, z = 0) { const q = M(x, y, z, 0, 0, 0, sx, sy, sz); this.pila.push(this.T); this.T = this.T ? this.T.clone().multiply(q) : q; return this; }
  get vacio() { return !this.P.length; }
  /** Une todo en una malla. aSua: normal suavizada por posición, para que la línea gruesa no se abra en los cantos */
  geo() {
    const g = new THREE.BufferGeometry(), n = this.P.length / 3, lin = c => c <= .0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - .055;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.P), 3));
    const N = new Int8Array(n * 4), C = new Uint8Array(n * 4);
    for (let k = 0; k < n; k++) { for (let q = 0; q < 3; q++) { N[k * 4 + q] = Math.round(this.N[k * 3 + q] * 127); C[k * 4 + q] = Math.round(lin(clamp(this.C[k * 4 + q], 0, 1)) * 255); } C[k * 4 + 3] = this.C[k * 4 + 3] * 25; }
    g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('aCol', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('aSua', new THREE.BufferAttribute(suaviza(this.P, this.N), 4, true));
    if (this.H.length) { g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(this.H), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(this.W), 4, true)); }
    g.setIndex(n > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.I), 1) : new THREE.BufferAttribute(new Uint16Array(this.I), 1));
    g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}
export function suaviza(P, N) { const n = P.length / 3, m = new Map(), K = new Array(n); for (let k = 0; k < n; k++) { const c = `${Math.round(P[k * 3] * 700)},${Math.round(P[k * 3 + 1] * 700)},${Math.round(P[k * 3 + 2] * 700)}`; K[k] = c; let v = m.get(c); if (!v) m.set(c, v = [0, 0, 0]); v[0] += N[k * 3]; v[1] += N[k * 3 + 1]; v[2] += N[k * 3 + 2]; } const S = new Int8Array(n * 4); for (let k = 0; k < n; k++) { const v = m.get(K[k]), l = Math.hypot(...v); for (let q = 0; q < 3; q++) S[k * 4 + q] = Math.round((l > .05 ? v[q] / l : N[k * 3 + q]) * 127); } return S; }

/* ---------- Malla orgánica: distancias unidas con suavidad y convertidas en malla (Surface Nets) ---------- */
export const sEl = (p, c, r) => { const x = (p[0] - c[0]) / r[0], y = (p[1] - c[1]) / r[1], z = (p[2] - c[2]) / r[2], k0 = Math.hypot(x, y, z), k1 = Math.hypot(x / r[0], y / r[1], z / r[2]); return k1 < 1e-9 ? -Math.min(...r) : k0 * (k0 - 1) / k1; };
export const sCa = (p, a, b, ra, rb) => { const ba = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], pa = [p[0] - a[0], p[1] - a[1], p[2] - a[2]], h = clamp((pa[0] * ba[0] + pa[1] * ba[1] + pa[2] * ba[2]) / (ba[0] ** 2 + ba[1] ** 2 + ba[2] ** 2), 0, 1); return Math.hypot(pa[0] - ba[0] * h, pa[1] - ba[1] * h, pa[2] - ba[2] * h) - (ra + (rb - ra) * h); };
export const une = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
/** f(p) < 0 es dentro. color(p, n) da [texto, material] */
export function organico(f, min, max, N, color) {
  const paso = Math.max(max[0] - min[0], max[1] - min[1], max[2] - min[2]) / N, nx = Math.ceil((max[0] - min[0]) / paso) + 1, ny = Math.ceil((max[1] - min[1]) / paso) + 1, nz = Math.ceil((max[2] - min[2]) / paso) + 1, F = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k), P = [], I = [], vi = new Int32Array(nx * ny * nz).fill(-1);
  // por bloques: donde la superficie está lejos basta con saber si es adentro o afuera
  const S = 5; for (let k = 0; k < nz; k += S) for (let j = 0; j < ny; j += S) for (let i = 0; i < nx; i += S) {
    const c = f([min[0] + (i + S / 2) * paso, min[1] + (j + S / 2) * paso, min[2] + (k + S / 2) * paso]), lejos = Math.abs(c) > S * paso * 1.75;
    for (let c2 = k; c2 < Math.min(nz, k + S); c2++) for (let b = j; b < Math.min(ny, j + S); b++) for (let a = i; a < Math.min(nx, i + S); a++) F[id(a, b, c2)] = lejos ? c : f([min[0] + a * paso, min[1] + b * paso, min[2] + c2 * paso]);
  }
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const v = []; let m = 0; for (let c = 0; c < 8; c++) { v[c] = F[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; if (v[c] < 0) m |= 1 << c; } if (!m || m === 255) continue; let x = 0, y = 0, z = 0, n = 0; for (const [a, b] of E) { if ((v[a] < 0) === (v[b] < 0)) continue; const t = v[a] / (v[a] - v[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; } vi[id(i, j, k)] = P.length / 3; P.push(min[0] + (i + x / n) * paso, min[1] + (j + y / n) * paso, min[2] + (k + z / n) * paso); }
  const cara = (a, b, q) => { if ((a < 0) === (b < 0) || q.some(c => c < 0)) return; I.push(q[0], q[1], q[2], q[0], q[2], q[3]); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = F[id(i, j, k)]; cara(a, F[id(i + 1, j, k)], [vi[id(i, j - 1, k - 1)], vi[id(i, j, k - 1)], vi[id(i, j, k)], vi[id(i, j - 1, k)]]); cara(a, F[id(i, j + 1, k)], [vi[id(i - 1, j, k - 1)], vi[id(i - 1, j, k)], vi[id(i, j, k)], vi[id(i, j, k - 1)]]); cara(a, F[id(i, j, k + 1)], [vi[id(i - 1, j - 1, k)], vi[id(i, j - 1, k)], vi[id(i, j, k)], vi[id(i - 1, j, k)]]); }
  const n = P.length / 3, NN = [], C = [], e = paso * .4; for (let v = 0; v < n; v++) { const p = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]], g = [0, 1, 2].map(q => { const a = [...p], b = [...p]; a[q] += e; b[q] -= e; return f(a) - f(b); }), l = Math.hypot(...g) || 1; NN.push(g[0] / l, g[1] / l, g[2] / l); C.push(color(p, [g[0] / l, g[1] / l, g[2] / l])); }
  for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [I[t], I[t + 1], I[t + 2]], u = [0, 1, 2].map(q => P[b * 3 + q] - P[a * 3 + q]), w = [0, 1, 2].map(q => P[c * 3 + q] - P[a * 3 + q]), x = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; let d = 0; for (const v of [a, b, c]) d += x[0] * NN[v * 3] + x[1] * NN[v * 3 + 1] + x[2] * NN[v * 3 + 2]; if (d < 0) { I[t + 1] = c; I[t + 2] = b; } }
  return { P, N: NN, I, C };
}
/** Suma una malla orgánica a un constructor, con su color por vértice */
export const mete = (b, o, T = M(), m = 0) => b.suma({ P: o.P, N: o.N, I: o.I }, T, (x, y, z, k) => o.C[k], m, 0);
const _z = new THREE.Color();
export const mz = (a, b, t) => { const n = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), x = n(a), y = n(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };

/* ---------- Curvas ---------- */
export function curvaCerrada(pts, n, tension = .5) { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), true, 'catmullrom', tension); return { c, pts: c.getSpacedPoints(n).slice(0, n) }; }
export const arco = (R, a0, a1, n, f) => Array.from({ length: n + 1 }, (_, k) => { const a = lerp(a0, a1, k / n); return f(Math.cos(a) * R, Math.sin(a) * R); });
export const estrella = (n, R, r) => Array.from({ length: n * 2 }, (_, k) => { const a = k / (n * 2) * TAU + Math.PI / 2, q = k % 2 ? r : R; return [Math.cos(a) * q, Math.sin(a) * q]; });
export const corazon = s => Array.from({ length: 24 }, (_, k) => { const t = k / 24 * TAU; return [s * .062 * 16 * Math.sin(t) ** 3, s * .062 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]; }).reverse();
