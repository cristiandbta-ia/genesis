// Imágenes que manda la gente: revisa que por dentro sean de verdad PNG o JPG (no basta el nombre) y las vuelve a armar
// solo con lo que hace falta para verlas. Lo demás se queda fuera: ubicación, cámara, fecha, comentarios y lo que venga pegado al final.
import { crc32, inflateSync } from 'node:zlib';

export const MAX_LADO = 6000; export const MAX_PUNTOS = 24e6;
const cabe = (w, h) => w > 0 && h > 0 && w <= MAX_LADO && h <= MAX_LADO && w * h <= MAX_PUNTOS;

const FIRMA = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const CANALES = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };
function png(b) {
  if (b.length < 57 || !b.subarray(0, 8).equals(FIRMA)) return null;
  const partes = [FIRMA]; const datos = []; let p = 8; let w = 0; let h = 0; let bits = 0; let color = -1; let paleta = false; let fin = false;
  while (!fin) {
    if (p + 12 > b.length) return null;
    const n = b.readUInt32BE(p); const tipo = b.toString('latin1', p + 4, p + 8); if (n > b.length - p - 12) return null;
    const cuerpo = b.subarray(p + 4, p + 8 + n); const dato = cuerpo.subarray(4);
    if ((p === 8) !== (tipo === 'IHDR') || crc32(cuerpo) !== b.readUInt32BE(p + 8 + n)) return null;
    if (tipo === 'IHDR') {
      if (n !== 13) return null; w = dato.readUInt32BE(0); h = dato.readUInt32BE(4); bits = dato[8]; color = dato[9];
      if (!cabe(w, h) || !CANALES[color] || ![1, 2, 4, 8, 16].includes(bits) || dato[10] || dato[11] || dato[12] > 1) return null;
    }
    if (tipo === 'IDAT') datos.push(dato); if (tipo === 'PLTE') paleta = true;
    if (['IHDR', 'PLTE', 'tRNS', 'gAMA', 'sRGB', 'IDAT', 'IEND'].includes(tipo)) partes.push(b.subarray(p, p + 12 + n));
    p += 12 + n; fin = tipo === 'IEND';
  }
  if (!datos.length || (color === 3 && !paleta)) return null;
  // Los puntos se abren de verdad: así se sabe que es una imagen completa y que no se infla a algo enorme.
  const renglon = Math.ceil((w * CANALES[color] * bits) / 8); const justo = renglon * h;
  try { if (inflateSync(Buffer.concat(datos), { maxOutputLength: justo + h * 16 + w * 16 + 1024 }).length < justo) return null; } catch { return null; }
  return { tipo: 'png', mime: 'image/png', w, h, datos: Buffer.concat(partes) };
}

function jpg(b) {
  if (b.length < 100 || b[0] !== 0xff || b[1] !== 0xd8) return null;
  const partes = [b.subarray(0, 2)]; let p = 2; let w = 0; let h = 0; let trazos = 0;
  while (p + 2 <= b.length) {
    if (b[p] !== 0xff) return null;
    const m = b[p + 1]; if (m === 0xff) { p += 1; continue; }
    if (m === 0xd9) return w && trazos ? { tipo: 'jpg', mime: 'image/jpeg', w, h, datos: Buffer.concat([...partes, Buffer.from([0xff, 0xd9])]) } : null; // lo que siga del final no se guarda
    if (m < 0xc0 || (m >= 0xd0 && m <= 0xd8) || p + 4 > b.length) return null;
    const n = b.readUInt16BE(p + 2); const sigue = p + 2 + n; if (n < 2 || sigue > b.length) return null;
    const marco = m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m);
    if (marco) { if (w || n < 8 || m > 0xc2) return null; h = b.readUInt16BE(p + 5); w = b.readUInt16BE(p + 7); if (!cabe(w, h)) return null; }
    // Fuera los datos de aplicación (EXIF, ubicación, miniaturas) y los comentarios. Solo se queda la nota de color de Adobe.
    const adobe = m === 0xee && n === 14 && b.toString('latin1', p + 4, p + 9) === 'Adobe';
    if (marco || adobe || m === 0xc4 || (m >= 0xda && m <= 0xdd)) partes.push(b.subarray(p, sigue));
    p = sigue;
    if (m !== 0xda) continue;
    if (!w) return null; const desde = p; trazos += 1;
    while (p + 1 < b.length && !(b[p] === 0xff && b[p + 1] !== 0 && !(b[p + 1] >= 0xd0 && b[p + 1] <= 0xd7))) p += 1;
    if (p + 1 >= b.length || p === desde) return null; // cortada
    partes.push(b.subarray(desde, p));
  }
  return null;
}
// → { tipo, mime, w, h, datos } ya limpia, o null si no es un PNG o JPG completo.
export const limpiarImagen = (b) => (Buffer.isBuffer(b) ? png(b) || jpg(b) : null);
