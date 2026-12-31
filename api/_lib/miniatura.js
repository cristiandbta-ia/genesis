// Miniatura cuadrada de una obra JPG: es lo único de la imagen que ven los demás en una repisa. El archivo original no sale del almacén.
// Lee JPG normales y progresivos sin instalar nada, recorta al centro y responde un PNG chico.
import { crc32, deflateSync } from 'node:zlib';
import { limpiarImagen } from './imagenes.js';

export const LADO = 128;
const ZZ = [0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5, 12, 19, 26, 33, 40, 48, 41, 34, 27, 20, 13, 6, 7, 14, 21, 28, 35, 42, 49, 56, 57, 50, 43, 36, 29, 22, 15, 23, 30, 37, 44, 51, 58, 59, 52, 45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63];
const COS = Array.from({ length: 64 }, (_, i) => { const x = i >> 3; const u = i & 7; return (u ? 0.5 : Math.SQRT1_2 / 2) * Math.cos(((2 * x + 1) * u * Math.PI) / 16); });

// Tabla de Huffman como lista directa: 16 bits → largo y símbolo.
function tabla(b, p) {
  const largo = new Uint8Array(65536); const simbolo = new Uint8Array(65536); let codigo = 0; let s = p + 16;
  for (let n = 1; n <= 16; n += 1) {
    for (let k = 0; k < b[p + n - 1]; k += 1, codigo += 1, s += 1) { const d = codigo << (16 - n); largo.fill(n, d, d + (1 << (16 - n))); simbolo.fill(b[s], d, d + (1 << (16 - n))); }
    codigo <<= 1;
  }
  return { largo, simbolo, fin: s };
}

// Orientación que guardó la cámara (1 a 8), para que la miniatura no salga acostada.
function giro(b) {
  let p = 2;
  while (p + 10 < b.length && b[p] === 0xff && b[p + 1] !== 0xda) {
    const n = b.readUInt16BE(p + 2);
    if (b[p + 1] === 0xe1 && b.toString('latin1', p + 4, p + 8) === 'Exif') {
      const t = b.subarray(p + 10, p + 2 + n); if (t.length < 14) return 1;
      const chico = t[0] === 0x49; const u16 = (i) => (i + 2 > t.length ? 0 : chico ? t.readUInt16LE(i) : t.readUInt16BE(i)); const u32 = (i) => u16(i + (chico ? 2 : 0)) * 65536 + u16(i + (chico ? 0 : 2));
      const d = u32(4); for (let k = 0; k < Math.min(u16(d), 64); k += 1) if (u16(d + 2 + k * 12) === 0x112) { const o = u16(d + 10 + k * 12); return o >= 1 && o <= 8 ? o : 1; }
      return 1;
    }
    p += 2 + n;
  }
  return 1;
}

function abrir(b) {
  const q = []; const dcT = []; const acT = []; let marco = null; let reinicio = 0; let p = 2; let adobe = -1;
  while (p < b.length) {
    const m = b[p + 1]; if (m === 0xd9) break;
    const n = b.readUInt16BE(p + 2); let i = p + 4; const sigue = p + 2 + n;
    if (m === 0xdb) while (i < sigue) { const c = b[i]; i += 1; const t = new Int32Array(64); for (let k = 0; k < 64; k += 1) { t[ZZ[k]] = c >> 4 ? b.readUInt16BE(i) : b[i]; i += c >> 4 ? 2 : 1; } q[c & 15] = t; }
    else if (m === 0xc4) while (i < sigue) { const c = b[i]; const t = tabla(b, i + 1); (c >> 4 ? acT : dcT)[c & 15] = t; i = t.fin; }
    else if (m === 0xdd) reinicio = b.readUInt16BE(i);
    else if (m === 0xee) adobe = b[p + 15];
    else if (m >= 0xc0 && m <= 0xc2) {
      if (b[i] !== 8) throw new Error('bits');
      marco = { prog: m === 0xc2, h: b.readUInt16BE(i + 1), w: b.readUInt16BE(i + 3), partes: [] };
      for (let k = 0; k < b[i + 5]; k += 1) marco.partes.push({ id: b[i + 6 + k * 3], h: b[i + 7 + k * 3] >> 4, v: b[i + 7 + k * 3] & 15, q: b[i + 8 + k * 3], dc: 0 });
      const H = Math.max(...marco.partes.map((c) => c.h)); const V = Math.max(...marco.partes.map((c) => c.v));
      marco.mx = Math.ceil(marco.w / (8 * H)); marco.my = Math.ceil(marco.h / (8 * V)); marco.H = H; marco.V = V;
      for (const c of marco.partes) {
        if (!(c.h >= 1 && c.h <= 4 && c.v >= 1 && c.v <= 4)) throw new Error('muestreo');
        c.ancho = marco.mx * c.h; c.alto = marco.my * c.v; c.bw = Math.ceil((Math.ceil(marco.w * c.h / H)) / 8); c.bh = Math.ceil((Math.ceil(marco.h * c.v / V)) / 8); c.coef = new Int16Array(c.ancho * c.alto * 64);
      }
    } else if (m === 0xda) {
      const cs = []; for (let k = 0; k < b[i]; k += 1) { const c = marco.partes.find((x) => x.id === b[i + 1 + k * 2]); if (!c) throw new Error('parte'); c.td = dcT[b[i + 2 + k * 2] >> 4]; c.ta = acT[b[i + 2 + k * 2] & 15]; cs.push(c); }
      const z = i + 1 + b[i] * 2; p = trazo(b, sigue, marco, cs, b[z], marco.prog ? b[z + 1] : 63, b[z + 2] >> 4, b[z + 2] & 15, reinicio); continue;
    }
    p = sigue;
  }
  return { ...marco, q, adobe };
}

function trazo(b, desde, marco, cs, ini, fin, alto, bajo, reinicio) {
  let p = desde; let junto = 0; let hay = 0; let racha = 0;
  const llena = () => { while (hay <= 16) { let x = 0; if (p < b.length && !(b[p] === 0xff && b[p + 1] !== 0)) { x = b[p]; p += x === 0xff ? 2 : 1; } junto = ((junto << 8) | x) & 0xffffff; hay += 8; } };
  const bits = (n) => { if (!n) return 0; if (hay < n) llena(); hay -= n; return (junto >> hay) & ((1 << n) - 1); };
  const signo = (n) => { const x = bits(n); return n && x < 1 << (n - 1) ? x - (1 << n) + 1 : x; };
  const lee = (t) => { if (hay < 16) llena(); const k = (junto >> (hay - 16)) & 0xffff; const n = t.largo[k]; if (!n) throw new Error('codigo'); hay -= n; return t.simbolo[k]; };
  const bloque = (c, o) => {
    const d = c.coef;
    if (!marco.prog) {
      c.dc += signo(lee(c.td)); d[o] = c.dc;
      for (let k = 1; k < 64; k += 1) { const rs = lee(c.ta); const s = rs & 15; const r = rs >> 4; if (!s) { if (r < 15) break; k += 15; continue; } k += r; const v = signo(s); if (k < 64) d[o + ZZ[k]] = v; }
    } else if (!ini) { if (!alto) { c.dc += signo(lee(c.td)); d[o] = c.dc * (1 << bajo); } else if (bits(1)) d[o] |= 1 << bajo; }
    else if (!alto) {
      if (racha) { racha -= 1; return; }
      for (let k = ini; k <= fin; k += 1) { const rs = lee(c.ta); const s = rs & 15; const r = rs >> 4; if (!s) { if (r < 15) { racha = (1 << r) - 1 + bits(r); break; } k += 15; continue; } k += r; const v = signo(s) * (1 << bajo); if (k < 64) d[o + ZZ[k]] = v; }
    } else {
      const uno = 1 << bajo; let k = ini; const afina = (x) => { if (bits(1) && !(d[x] & uno)) d[x] += d[x] > 0 ? uno : -uno; };
      if (!racha) for (; k <= fin; k += 1) {
        const rs = lee(c.ta); let r = rs >> 4; let v = 0;
        if (rs & 15) v = bits(1) ? uno : -uno; else if (r < 15) { racha = (1 << r) + bits(r); break; }
        for (; k <= fin; k += 1) { const x = o + ZZ[k]; if (d[x]) afina(x); else { if (!r) { if (v) d[x] = v; break; } r -= 1; } }
      }
      if (racha) { for (; k <= fin; k += 1) { const x = o + ZZ[k]; if (d[x]) afina(x); } racha -= 1; }
    }
  };
  const solo = cs.length === 1 ? cs[0] : null; const total = solo ? solo.bw * solo.bh : marco.mx * marco.my;
  for (const c of cs) c.dc = 0;
  for (let n = 0; n < total; n += 1) {
    if (reinicio && n && n % reinicio === 0) { hay = 0; junto = 0; racha = 0; for (const c of cs) c.dc = 0; while (p < b.length - 1 && !(b[p] === 0xff && b[p + 1] >= 0xd0 && b[p + 1] <= 0xd7)) { if (b[p] === 0xff && b[p + 1] >= 0xc0) return p; p += 1; } p += 2; }
    if (solo) bloque(solo, (Math.floor(n / solo.bw) * solo.ancho + (n % solo.bw)) * 64);
    else { const x = n % marco.mx; const y = Math.floor(n / marco.mx); for (const c of cs) for (let v = 0; v < c.v; v += 1) for (let h = 0; h < c.h; h += 1) bloque(c, ((y * c.v + v) * c.ancho + x * c.h + h) * 64); }
  }
  while (p < b.length - 1 && !(b[p] === 0xff && b[p + 1] >= 0xc0 && !(b[p + 1] >= 0xd0 && b[p + 1] <= 0xd7))) p += 1;
  return p;
}

// Los puntos de una parte. Si la imagen es grande basta el promedio de cada bloque de 8×8; si es chica se abre completa.
function puntos(c, q, porBloque) {
  const l = porBloque ? 1 : 8; const w = c.ancho * l; const s = new Float32Array(w * c.alto * l); const t = new Float32Array(64); const n = c.ancho * c.alto;
  for (let k = 0; k < n; k += 1) {
    const o = k * 64; const base = Math.floor(k / c.ancho) * l * w + (k % c.ancho) * l;
    if (porBloque) { s[base] = (c.coef[o] * q[0]) / 8 + 128; continue; }
    for (let v = 0; v < 8; v += 1) for (let x = 0; x < 8; x += 1) { let a = 0; for (let u = 0; u < 8; u += 1) { const z = c.coef[o + v * 8 + u]; if (z) a += z * q[v * 8 + u] * COS[x * 8 + u]; } t[v * 8 + x] = a; }
    for (let y = 0; y < 8; y += 1) for (let x = 0; x < 8; x += 1) { let a = 0; for (let v = 0; v < 8; v += 1) a += t[v * 8 + x] * COS[y * 8 + v]; s[base + y * w + x] = a + 128; }
  }
  return { s, w };
}

export function miniatura(b, lado = LADO) {
  const limpia = limpiarImagen(b); if (!limpia || limpia.tipo !== 'jpg') return null;
  try {
    const j = abrir(limpia.datos); const porBloque = Math.min(j.w, j.h) >= lado * 8; const esc = porBloque ? 8 : 1; const o = giro(b);
    const P = j.partes.map((c) => ({ ...puntos(c, j.q[c.q], porBloque), ex: c.h / j.H / esc, ey: c.v / j.V / esc }));
    const corte = Math.min(j.w, j.h); const x0 = (j.w - corte) / 2; const y0 = (j.h - corte) / 2; const paso = corte / lado; const veces = Math.max(1, Math.min(8, Math.ceil(paso / esc)));
    const filas = Buffer.alloc(lado * (lado * 3 + 1)); const v = new Float32Array(4); const tope = (x) => (x < 0 ? 0 : x > 255 ? 255 : x);
    for (let y = 0; y < lado; y += 1) for (let x = 0; x < lado; x += 1) {
      let fx = o >= 5 ? y : x; let fy = o >= 5 ? x : y; // giros y espejos de la cámara
      if ([2, 3, 7, 8].includes(o)) fx = lado - 1 - fx; if ([3, 4, 6, 7].includes(o)) fy = lado - 1 - fy;
      v.fill(0);
      for (let a = 0; a < veces; a += 1) for (let c = 0; c < veces; c += 1) {
        const px = Math.min(j.w - 1, x0 + (fx + (c + 0.5) / veces) * paso); const py = Math.min(j.h - 1, y0 + (fy + (a + 0.5) / veces) * paso);
        for (let k = 0; k < P.length; k += 1) v[k] += P[k].s[Math.floor(py * P[k].ey) * P[k].w + Math.floor(px * P[k].ex)];
      }
      for (let k = 0; k < P.length; k += 1) v[k] /= veces * veces;
      let [r, g, z] = v; const n = v[3];
      if (P.length === 1) { g = r; z = r; } else if (j.adobe !== 0 && !(j.adobe < 0 && P.length === 4)) { const cb = g - 128; const cr = z - 128; const l = r; r = l + 1.402 * cr; g = l - 0.344136 * cb - 0.714136 * cr; z = l + 1.772 * cb; }
      if (P.length === 4) { const f = tope(n) / 255; r = tope(r) * f; g = tope(g) * f; z = tope(z) * f; } // CMYK de Adobe, guardado al revés
      const d = y * (lado * 3 + 1) + 1 + x * 3; filas[d] = Math.round(tope(r)); filas[d + 1] = Math.round(tope(g)); filas[d + 2] = Math.round(tope(z));
    }
    const parte = (tipo, datos) => { const c = Buffer.concat([Buffer.from(tipo, 'latin1'), datos]); const n = Buffer.alloc(4); n.writeUInt32BE(datos.length); const f = Buffer.alloc(4); f.writeUInt32BE(crc32(c)); return Buffer.concat([n, c, f]); };
    const cab = Buffer.alloc(13); cab.writeUInt32BE(lado, 0); cab.writeUInt32BE(lado, 4); cab[8] = 8; cab[9] = 2;
    return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), parte('IHDR', cab), parte('IDAT', deflateSync(filas, { level: 9 })), parte('IEND', Buffer.alloc(0))]);
  } catch (_) { return null; }
}
