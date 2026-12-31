// Persever Z · lienzo por software. Todo el juego se pinta en una sola lista de pixeles (como en una consola de 16 bits) y al final
// se pasa de un golpe a la pantalla: rápido, parejo y sin depender de la tarjeta gráfica del teléfono.
// S = finura: 1.5 (540×960) en teléfonos normales y rápidos, 1 (360×640) en los lentos. Las medidas de la interfaz van en 360×640 y se multiplican por S.
// Los sprites guardan números de color (0 = transparente) y el color sale de una paleta: así la misma imagen sirve de día, de noche, con niebla o de otro color.
export let S = 1.5, W = 540, H = 960, px = new Uint32Array(W * H);
// Formato: AN × AL son las medidas de la interfaz (360×640 parado, 360 de alto acostado). IZ y DE: lo que tapa el teléfono a cada lado. Con ACOSTADO la cámara y el tablero se acomodan distinto.
export let AN = 360, AL = 640, IZ = 0, DE = 0, ACOSTADO = false;
export function formato(an = 360, al = 640, iz = 0, de = 0) { if (an === AN && al === AL && iz === IZ && de === DE) return; AN = an; AL = al; IZ = iz; DE = de; ACOSTADO = an > al; rehacer(); }
// Origen: corre todo lo que pinta la interfaz (ui.js, letras.js). Así una pieza del tablero se muda entera sin tocar sus medidas.
export let OX = 0, OY = 0; export const origen = (x = 0, y = 0) => { OX = Math.round(x * S); OY = Math.round(y * S); };
const avisar = [];
export const alCambiar = (f) => { avisar.push(f); };
function rehacer() { W = Math.round(AN * S); H = Math.round(AL * S); px = new Uint32Array(W * H); for (const f of avisar) f(); }
export function configurar(s) { if (s === S) return; S = s; rehacer(); }

// Pinta solo hasta la fila y (para las postales de las pistas): menos trabajo. Sin argumento, vuelve a la pantalla completa.
export const recortar = (y = Math.round(AL * S)) => { H = y; };

// ---------- color (0xAABBGGRR, el orden de la memoria del lienzo)
export const rgb = (r, g, b) => (0xff000000 | (Math.max(0, Math.min(255, b)) << 16) | (Math.max(0, Math.min(255, g)) << 8) | Math.max(0, Math.min(255, r))) >>> 0;
export const hex = (s) => rgb(parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16));
export const comp = (c) => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
// Mezcla con k de 0 a 32 (enteros: sirve en los bucles de pixeles)
export function mez32(a, b, k) {
  const q = 32 - k;
  return (0xff000000 | ((((a & 0xff00ff) * q + (b & 0xff00ff) * k) >>> 5) & 0xff00ff) | ((((a & 0xff00) * q + (b & 0xff00) * k) >>> 5) & 0xff00)) >>> 0;
}
export const mezcla = (a, b, t) => mez32(a, b, Math.max(0, Math.min(32, Math.round(t * 32))));
// Suma de luz sin pasarse de blanco
export function suma32(a, b) {
  let rb = (a & 0xff00ff) + (b & 0xff00ff), g = (a & 0xff00) + (b & 0xff00), m = rb & 0x1000100;
  rb = (rb | (m - (m >>> 8))) & 0xff00ff; m = g & 0x10000; g = (g | (m - (m >>> 8))) & 0xff00;
  return 0xff000000 | rb | g;
}
export const escala = (c, k) => rgb((c & 255) * k, ((c >>> 8) & 255) * k, ((c >>> 16) & 255) * k);
export const TRAMA = new Uint8Array([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]); // matriz de tramado 4×4 (0 a 15)
export function azarFijo(s) { let x = (s >>> 0) || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
export const mod = (a, n) => ((a % n) + n) % n;
export const suave = (x) => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); };
export const limite = (x, a, b) => (x < a ? a : x > b ? b : x);

// ---------- rectángulos y formas (en pixeles)
export function rect(x, y, w, h, c) {
  x = Math.round(x); y = Math.round(y); let x1 = Math.min(W, x + Math.round(w)), y1 = Math.min(H, y + Math.round(h)); if (x < 0) x = 0; if (y < 0) y = 0;
  if (x1 <= x) return; for (let j = y; j < y1; j += 1) px.fill(c, j * W + x, j * W + x1);
}
// Rectángulo translúcido: k de 0 (nada) a 32 (sólido)
export function rectA(x, y, w, h, c, k) {
  x = Math.round(x); y = Math.round(y); const x1 = Math.min(W, x + Math.round(w)), y1 = Math.min(H, y + Math.round(h)); if (x < 0) x = 0; if (y < 0) y = 0;
  const q = 32 - k, rb = (c & 0xff00ff) * k, g = (c & 0xff00) * k, B = px, an = W;
  for (let j = y; j < y1; j += 1) for (let i = j * an + x, f = j * an + x1; i < f; i += 1) { const a = B[i]; B[i] = 0xff000000 | ((((a & 0xff00ff) * q + rb) >>> 5) & 0xff00ff) | ((((a & 0xff00) * q + g) >>> 5) & 0xff00); }
}
// Rectángulo tramado: n de 0 a 16 pixeles pintados de cada 16
export function rectT(x, y, w, h, c, n) {
  x = Math.round(x); y = Math.round(y); const x1 = Math.min(W, x + Math.round(w)), y1 = Math.min(H, y + Math.round(h)); if (x < 0) x = 0; if (y < 0) y = 0;
  for (let j = y; j < y1; j += 1) for (let i = x; i < x1; i += 1) if (TRAMA[((j & 3) << 2) | (i & 3)] < n) px[j * W + i] = c;
}
export function sumaRect(x, y, w, h, c) {
  x = Math.round(x); y = Math.round(y); const x1 = Math.min(W, x + Math.round(w)), y1 = Math.min(H, y + Math.round(h)); if (x < 0) x = 0; if (y < 0) y = 0;
  for (let j = y; j < y1; j += 1) for (let i = j * W + x, f = j * W + x1; i < f; i += 1) px[i] = suma32(px[i], c);
}
export const punto = (x, y, c) => { x |= 0; y |= 0; if (x >= 0 && x < W && y >= 0 && y < H) px[y * W + x] = c; };
export function linea(x0, y0, x1, y1, c, g = 1) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))), m = g >> 1;
  for (let k = 0; k <= n; k += 1) { const x = Math.round(x0 + ((x1 - x0) * k) / n), y = Math.round(y0 + ((y1 - y0) * k) / n); if (g <= 1) punto(x, y, c); else rect(x - m, y - m, g, g, c); }
}
// Polígono lleno (convexo o no) por filas. lista: [x0, y0, x1, y1, …]
export function poligono(l, c, k = 32) {
  let y0 = 1e9, y1 = -1e9; const n = l.length / 2; for (let i = 0; i < n; i += 1) { y0 = Math.min(y0, l[i * 2 + 1]); y1 = Math.max(y1, l[i * 2 + 1]); }
  y0 = Math.max(0, Math.ceil(y0 - 0.5)); y1 = Math.min(H - 1, Math.floor(y1 - 0.5)); const cruces = [];
  for (let y = y0; y <= y1; y += 1) {
    const yc = y + 0.5; cruces.length = 0;
    for (let i = 0, j = n - 1; i < n; j = i, i += 1) { const ya = l[i * 2 + 1], yb = l[j * 2 + 1]; if ((ya <= yc) !== (yb <= yc)) cruces.push(l[i * 2] + ((yc - ya) / (yb - ya)) * (l[j * 2] - l[i * 2])); }
    cruces.sort((a, b) => a - b);
    for (let i = 0; i + 1 < cruces.length; i += 2) {
      const a = Math.max(0, Math.round(cruces[i])), b = Math.min(W, Math.round(cruces[i + 1])); if (b <= a) continue;
      if (k >= 32) px.fill(c, y * W + a, y * W + b); else for (let q = y * W + a; q < y * W + b; q += 1) px[q] = mez32(px[q], c, k);
    }
  }
}
export function circulo(cx, cy, r, c, k = 32) {
  for (let y = Math.max(0, Math.ceil(cy - r)); y <= Math.min(H - 1, cy + r); y += 1) {
    const d = Math.sqrt(Math.max(0, r * r - (y - cy) * (y - cy))), a = Math.max(0, Math.round(cx - d)), b = Math.min(W, Math.round(cx + d)); if (b <= a) continue;
    if (k >= 32) px.fill(c, y * W + a, y * W + b); else for (let q = y * W + a; q < y * W + b; q += 1) px[q] = mez32(px[q], c, k);
  }
}
// Arco de anillo entre los ángulos a0 y a1 (radianes, 0 = arriba, sentido del reloj)
export function anillo(cx, cy, r0, r1, a0, a1, c, k = 32) {
  const vuelta = Math.PI * 2;
  for (let y = Math.max(0, Math.floor(cy - r1)); y <= Math.min(H - 1, cy + r1); y += 1) for (let x = Math.max(0, Math.floor(cx - r1)); x <= Math.min(W - 1, cx + r1); x += 1) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, d2 = dx * dx + dy * dy; if (d2 < r0 * r0 || d2 > r1 * r1) continue;
    let a = Math.atan2(dx, -dy); while (a < a0) a += vuelta; if (a > a1) continue;
    const i = y * W + x; px[i] = k >= 32 ? c : mez32(px[i], c, k);
  }
}

// ---------- sprites: { w, h, d: Uint8Array con números de color, ax, ay: punto de apoyo }
export const sprite = (w, h) => ({ w, h, d: new Uint8Array(w * h), ax: w / 2, ay: h });
// Pinta un sprite escalado a dw×dh con la esquina en (x, y). yMax: no pinta debajo de esa fila (lo tapa una loma). viento: corrimiento de la punta.
export function pinta(s, x, y, dw, dh, pal, yMax = H, espejo = false, viento = 0) {
  x = Math.round(x); y = Math.round(y); dw = Math.max(1, Math.round(dw)); dh = Math.max(1, Math.round(dh));
  const fx = ((s.w << 16) / dw) | 0, fy = ((s.h << 16) / dh) | 0, y0 = Math.max(0, y), y1 = Math.min(yMax | 0, H, y + dh), d = s.d, B = px, sw = s.w, ancho = W;
  for (let j = y0; j < y1; j += 1) {
    const fila = Math.min(s.h - 1, ((j - y) * fy + (fy >> 1)) >> 16) * sw, corre = viento ? Math.round(viento * (1 - (j - y) / dh) * (1 - (j - y) / dh)) : 0, xx = x + corre;
    const x0 = xx < 0 ? 0 : xx, x1 = xx + dw > ancho ? ancho : xx + dw;
    let u = (x0 - xx) * fx + (fx >> 1), i = j * ancho + x0; const fin = j * ancho + x1;
    if (espejo) { const ult = fila + sw - 1; for (; i < fin; i += 1, u += fx) { const c = d[ult - (u >> 16)]; if (c) B[i] = pal[c]; } }
    else for (; i < fin; i += 1, u += fx) { const c = d[fila + (u >> 16)]; if (c) B[i] = pal[c]; }
  }
}
// Suma luz: cada número del sprite es una intensidad (0 a 255) y tabla[n] es el color que se suma.
export function brilla(s, x, y, dw, dh, tabla, yMax = H) {
  x = Math.round(x); y = Math.round(y); dw = Math.max(1, Math.round(dw)); dh = Math.max(1, Math.round(dh));
  const fx = ((s.w << 16) / dw) | 0, fy = ((s.h << 16) / dh) | 0, y0 = Math.max(0, y), y1 = Math.min(yMax | 0, H, y + dh), x0 = Math.max(0, x), x1 = Math.min(W, x + dw), d = s.d, B = px;
  for (let j = y0; j < y1; j += 1) {
    const fila = Math.min(s.h - 1, ((j - y) * fy + (fy >> 1)) >> 16) * s.w; let u = (x0 - x) * fx + (fx >> 1), i = j * W + x0; const fin = j * W + x1;
    for (; i < fin; i += 1, u += fx) {
      const c = tabla[d[fila + (u >> 16)]]; if (!c) continue;
      const a = B[i]; let rb = (a & 0xff00ff) + (c & 0xff00ff), g = (a & 0xff00) + (c & 0xff00), m = rb & 0x1000100;
      rb = (rb | (m - (m >>> 8))) & 0xff00ff; m = g & 0x10000; g = (g | (m - (m >>> 8))) & 0xff00; B[i] = 0xff000000 | rb | g;
    }
  }
}
// Tabla de luz para brilla(): color × intensidad, en escalones (se ve tramado, no lavado)
const TABLAS = new Map();
export function tablaLuz(c, fuerza = 1, pasos = 10) {
  const f = Math.round(fuerza * 16), k = c * 64 + f * 2 + (pasos === 10 ? 0 : 1); let t = TABLAS.get(k); if (t) return t;
  t = new Uint32Array(256); for (let i = 1; i < 256; i += 1) { const v = (Math.ceil((i / 255) * pasos) / pasos) * (f / 16); t[i] = v <= 0.02 ? 0 : escala(c, v) & 0xffffff; }
  if (TABLAS.size > 400) TABLAS.clear(); TABLAS.set(k, t); return t;
}
// Mancha redonda de luz (para halos): se crea una vez por tamaño
const HALOS = new Map();
export function halo(r) {
  r = Math.max(2, Math.round(r)); let s = HALOS.get(r); if (s) return s; s = sprite(r * 2, r * 2);
  for (let y = 0; y < r * 2; y += 1) for (let x = 0; x < r * 2; x += 1) { const d = Math.hypot(x + 0.5 - r, y + 0.5 - r) / r; if (d < 1) { const v = (1 - d) * (1 - d) * 255; s.d[y * r * 2 + x] = Math.max(0, Math.min(255, v + (TRAMA[((y & 3) << 2) | (x & 3)] - 7.5) * 1.6)); } }
  HALOS.set(r, s); return s;
}
// Brillo redondo tramado, calculado en el momento (nítido a cualquier tamaño)
const UMBRAL = Float64Array.from(TRAMA, (v) => (v + 0.5) / 16);
export function luz(cx, cy, r, c, fuerza = 1, yMax = H) {
  if (r < 1 || cx + r < 0 || cx - r > W) return; const N = 9, T = tablaPasos(c, fuerza, N), i2 = 1 / (r * r), B = px, an = W, y1 = Math.min(yMax, H) - 1;
  for (let y = Math.max(0, Math.ceil(cy - r)); y <= y1 && y <= cy + r; y += 1) { // solo la cuerda de cada fila, con la suma de luz aquí mismo: es el bucle que más se repite
    const dy = (y - cy) * (y - cy), m = Math.sqrt(Math.max(0, r * r - dy)), f = y * an, t = (y & 3) << 2, x1 = Math.min(an - 1, Math.floor(cx + m));
    for (let x = Math.max(0, Math.ceil(cx - m)); x <= x1; x += 1) {
      const d = x - cx, v = 1 - (d * d + dy) * i2, k = (v * v * N + UMBRAL[t | (x & 3)]) | 0; if (!k) continue; const a = B[f + x], q = T[k > N ? N : k];
      let rb = (a & 0xff00ff) + (q & 0xff00ff), g = (a & 0xff00) + (q & 0xff00), w = rb & 0x1000100; rb = (rb | (w - (w >>> 8))) & 0xff00ff; w = g & 0x10000; g = (g | (w - (w >>> 8))) & 0xff00; B[f + x] = 0xff000000 | rb | g;
    }
  }
}
// Cono de luz de un farol: de (cx, y0) hasta la fila y1, con radio r abajo
export function cono(cx, y0, y1, r, c, fuerza, yMax = H) {
  const N = 9, T = tablaPasos(c, fuerza, N), al = y1 - y0; if (al < 2) return; const fin = Math.min(yMax, H, y1);
  for (let y = Math.max(0, Math.ceil(y0)); y < fin; y += 1) { const v = (y - y0) / al, an = r * (0.12 + 0.88 * v), k = (1 - v * 0.8) * N, f = y * W, t = (y & 3) << 2, a2 = 1 / (an * an); for (let x = Math.max(0, Math.ceil(cx - an)), x1 = Math.min(W - 1, Math.floor(cx + an)); x <= x1; x += 1) { const q = (k * (1 - (x - cx) * (x - cx) * a2) + (TRAMA[t | (x & 3)] + 0.5) / 16) | 0; if (q > 0) px[f + x] = suma32(px[f + x], T[q > N ? N : q]); } }
}
const PASOS = new Map();
function tablaPasos(c, fuerza, n) { const f = Math.round(fuerza * 24), k = c * 64 + f; let t = PASOS.get(k); if (t) return t; t = new Uint32Array(n + 1); for (let i = 1; i <= n; i += 1) t[i] = escala(c, (i / n) * (f / 24)) & 0xffffff; if (PASOS.size > 600) PASOS.clear(); PASOS.set(k, t); return t; }

// Reduce un sprite a otro tamaño votando el color de cada cuadrito (conserva líneas finas y luces). peso: importancia de cada número de color.
export function reducir(s, w, h, minimo = 0.4, peso = null) {
  w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h)); const r = sprite(w, h); r.ax = (s.ax * w) / s.w; r.ay = (s.ay * h) / s.h;
  const votos = new Float32Array(256), vistos = [];
  for (let y = 0; y < h; y += 1) {
    const y0 = Math.floor((y * s.h) / h), y1 = Math.max(y0 + 1, Math.floor(((y + 1) * s.h) / h));
    for (let x = 0; x < w; x += 1) {
      const x0 = Math.floor((x * s.w) / w), x1 = Math.max(x0 + 1, Math.floor(((x + 1) * s.w) / w)); let n = 0, llenos = 0; vistos.length = 0;
      for (let j = y0; j < y1; j += 1) for (let i = x0; i < x1; i += 1) { const c = s.d[j * s.w + i]; n += 1; if (c) { llenos += 1; if (!votos[c]) vistos.push(c); votos[c] += peso ? peso[c] || 1 : 1; } }
      let mejor = 0, v = 0; for (const c of vistos) { if (votos[c] > v) { v = votos[c]; mejor = c; } votos[c] = 0; }
      if (llenos >= n * minimo) r.d[y * w + x] = mejor;
    }
  }
  return r;
}
