// Buzón de cartas: la limpieza de imágenes, lo que ve el jugador y la bandeja del equipo.
// La base (supabase/cartas.sql) y el servidor se probaron aparte con Postgres. Uso: JSDOM_DIR=… node pruebas/buzon.test.js
const JPG = '/9j/4AAQSkZJRgABAQAAAQABAAD/4QAqRXhpZgAATU0AKgAAAAgAAQEPAAIAAAAIAAAAGgAAAABTRUNSRVRPAP/bAEMAGxIUFxQRGxcWFx4cGyAoQisoJSUoUTo9MEJgVWVkX1VdW2p4mYFqcZBzW12FtYaQnqOrratngLzJuqbHmairpP/bAEMBHB4eKCMoTisrTqRuXW6kpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpP/AABEIAAgACAMBIgACEQEDEQH/xAAfAAABBQEBAQEBAQAAAAAAAAAAAQIDBAUGBwgJCgv/xAC1EAACAQMDAgQDBQUEBAAAAX0BAgMABBEFEiExQQYTUWEHInEUMoGRoQgjQrHBFVLR8CQzYnKCCQoWFxgZGiUmJygpKjQ1Njc4OTpDREVGR0hJSlNUVVZXWFlaY2RlZmdoaWpzdHV2d3h5eoOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4eLj5OXm5+jp6vHy8/T19vf4+fr/xAAfAQADAQEBAQEBAQEBAAAAAAAAAQIDBAUGBwgJCgv/xAC1EQACAQIEBAMEBwUEBAABAncAAQIDEQQFITEGEkFRB2FxEyIygQgUQpGhscEJIzNS8BVictEKFiQ04SXxFxgZGiYnKCkqNTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqCg4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2dri4+Tl5ufo6ery8/T19vf4+fr/2gAMAwEAAhEDEQA/AGUUUVynoH//2Q==';
import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { crc32, deflateSync } from 'node:zlib';
import { limpiarImagen } from '../api/_lib/imagenes.js'; import { limpiarTexto, tipoDe, nombreSirve, LIMITES } from '../comun/buzon-reglas.js';
const { JSDOM } = await import(process.env.JSDOM_DIR ? `${process.env.JSDOM_DIR}/lib/api.js` : 'jsdom');

// ---------- Imágenes: solo PNG y JPG de verdad, y sin sus datos
const trozo = (t, d) => { const c = Buffer.concat([Buffer.from(t, 'latin1'), d]); const b = Buffer.alloc(c.length + 8); b.writeUInt32BE(d.length); c.copy(b, 4); b.writeUInt32BE(crc32(c), c.length + 4); return b; };
const png = (w, h, { datos = Buffer.alloc((w * 3 + 1) * h), extra = [] } = {}) => { const i = Buffer.alloc(13); i.writeUInt32BE(w); i.writeUInt32BE(h, 4); i[8] = 8; i[9] = 2; return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), trozo('IHDR', i), ...extra, trozo('IDAT', deflateSync(datos)), trozo('IEND', Buffer.alloc(0))]); };
const conDatos = png(4, 3, { extra: [trozo('tEXt', Buffer.from('Autor\0SECRETO')), trozo('eXIf', Buffer.from('SECRETO'))] }); const p = limpiarImagen(conDatos);
assert.deepEqual([p.tipo, p.w, p.h], ['png', 4, 3]); assert.ok(p.datos.equals(png(4, 3)), 'sin texto ni EXIF');
const j = Buffer.from(JPG, 'base64'); assert.ok(j.includes('SECRETO')); const k = limpiarImagen(Buffer.concat([j, Buffer.from('<script>')])); assert.deepEqual([k.tipo, k.w, k.h], ['jpg', 8, 8]); assert.ok(!k.datos.includes('SECRETO') && !k.datos.includes('<script>'));
for (const [que, b] of [['cortada', j.subarray(0, j.length - 30)], ['png cortado', conDatos.subarray(0, 60)], ['muy grande', png(7000, 1)], ['sin sus puntos', png(4, 3, { datos: Buffer.alloc(5) })], ['inflada', png(4, 3, { datos: Buffer.alloc(5e6) })], ['svg', Buffer.from('<svg onload="x"/>'.repeat(10))], ['gif', Buffer.from('GIF89a'.repeat(20))], ['nada', Buffer.alloc(0)]]) assert.equal(limpiarImagen(b), null, que);
assert.deepEqual(['a.png', 'a.JPG', 'a.jpeg', 'a.gif', 'a.png.html', 'a.heic', ''].map(nombreSirve), [true, true, true, false, false, false, false]); assert.deepEqual([tipoDe(j), tipoDe(conDatos), tipoDe(Buffer.from('RIFF'))], ['jpg', 'png', null]);
assert.equal(limpiarTexto(' Hola\u202E\u0000\r\n\r\n\r\n\r\nadiós\t. '), 'Hola\n\nadiós .');

// ---------- Pantalla
const w = new JSDOM(readFileSync(new URL('../index.html', import.meta.url), 'utf8'), { url: 'https://genesis.test/#buzon', pretendToBeVisual: true }).window; const d = w.document;
for (const x of ['document', 'localStorage', 'sessionStorage', 'location', 'history', 'HTMLElement', 'Event', 'CustomEvent', 'FormData', 'File', 'Blob', 'FileReader', 'Image']) globalThis[x] = w[x];
globalThis.window = w; globalThis.addEventListener = w.addEventListener.bind(w);
const espera = async () => { for (let i = 0; i < 6; i += 1) await new Promise((r) => setTimeout(r, 3)); };
const { pintarBuzon, panelBuzon, prepararImagen } = await import('../comun/buzon.js'); const caja = d.getElementById('buzon-cuerpo'); const boton = (n, t) => [...n.querySelectorAll('button')].find((b) => b.textContent === t);
assert.ok(d.querySelector('.portada-pie a[href="#buzon"]') && d.querySelector('#area-compartir a[href="#buzon"]'));
await pintarBuzon(caja, {}, null); assert.ok(!caja.querySelector('form')); assert.equal(caja.querySelector('a').getAttribute('href'), '/#perfil-cuenta');
const ana = { perfil: { id: 'ana' } }; await pintarBuzon(caja, { mias: async () => ({ pendiente: true }) }, ana); assert.match(caja.textContent, /todavía no abre/); assert.ok(!caja.querySelector('form'));

const mandadas = []; let responde = () => { throw new Error('Sin internet.'); }; const malo = '<img src=x onerror="alert(1)">\nsegundo renglón'; const guardadas = [];
const api = { mias: async () => ({ nino: false, cartas: guardadas }), enviar: async (x) => { mandadas.push(x); const r = responde(); guardadas.unshift({ id: '1', texto: x.texto, creado: new Date().toISOString(), imagenes: [] }); return r; } };
await pintarBuzon(caja, api, ana); const f = caja.querySelector('form'); const enviar = async (t) => { if (t !== undefined) f.elements.texto.value = t; f.dispatchEvent(new w.Event('submit', { cancelable: true })); await espera(); };
const entrada = caja.querySelector('input[type=file]'); assert.equal(entrada.accept, 'image/png,image/jpeg,.png,.jpg,.jpeg'); assert.match(caja.textContent, /Solo la leen el equipo de Génesis y tú/); assert.ok(caja.querySelector('a[href="/#reportar"]'));
await enviar('corto'); assert.equal(mandadas.length, 0);
await enviar(malo); assert.match(caja.textContent, /Sin internet/); assert.equal(f.elements.texto.value, malo, 'si falla no se pierde lo escrito');
await pintarBuzon(caja, api, ana); assert.equal(caja.querySelector('form'), f, 'salir y volver no borra la carta');
responde = () => ({ ok: true }); await enviar(); assert.equal(mandadas[0].clave, mandadas[1].clave, 'el reintento lleva la misma clave'); assert.equal(f.elements.texto.value, '');
assert.equal(caja.querySelector('.carta-texto').textContent, malo); assert.equal(caja.querySelectorAll('.carta-texto img').length, 0, 'el texto nunca se vuelve código');
await enviar('Otra carta distinta'); assert.notEqual(mandadas[2].clave, mandadas[1].clave);
for (const [n, c] of [['a.gif', 'GIF89a'], ['a.png', 'GIF89a'], ['a.pdf', '%PDF'], ['foto.html', '<b>']]) await assert.rejects(prepararImagen({ name: n, slice: () => ({ arrayBuffer: async () => Uint8Array.from(Buffer.from(c)).buffer }) }), /Solo imágenes PNG, JPG o JPEG/);
await pintarBuzon(caja, { mias: async () => ({ nino: true, cartas: [] }) }, { perfil: { id: 'peque' } }); assert.ok(caja.querySelector('form') && !caja.querySelector('input[type=file]'), 'las cuentas de niño no ven el botón de imágenes');

// ---------- Bandeja
const hechas = []; const deEquipo = (fundador) => ({ lista: async (e, antes) => { hechas.push(['lista', e, antes]); return { fundador, mas: !antes && e === 'nueva', cartas: e === 'nueva' ? [{ id: antes ? '2' : '1', texto: malo, creado: '2026-12-30T10:00:00Z', de: antes ? null : { id: 'x', nombre: '<b>Leo</b>' }, imagenes: [{ w: 1, h: 1 }] }] : [] }; }, leida: async (...x) => { hechas.push(['leida', ...x]); }, borrar: async (x) => { hechas.push(['borrar', x]); }, imagen: async (i, n) => { hechas.push(['imagen', i, n]); return 'blob:x'; } });
let t = panelBuzon(deEquipo(false)); await espera(); assert.equal(t.querySelectorAll('.carta').length, 1); assert.ok(!t.querySelector('b') && t.textContent.includes('<b>Leo</b>')); assert.ok(!boton(t, 'Borrar'), 'solo borran los fundadores'); assert.ok(!hechas.some(([x]) => x === 'imagen'), 'las imágenes se piden al tocar');
boton(t, 'Ver imagen').click(); await espera(); assert.equal(t.querySelectorAll('.carta-mini img').length, 1); boton(t, 'Ver más').click(); await espera(); assert.match(t.textContent, /Cuenta borrada/); assert.equal(hechas.at(-1)[2], '2026-12-30T10:00:00Z');
boton(t, 'Marcar como leída').click(); await espera(); assert.deepEqual(hechas.at(-1), ['leida', '1', true]); assert.equal(t.querySelectorAll('.carta').length, 1);
boton(t, 'Leídas').click(); await espera(); assert.match(t.textContent, /Aún no hay cartas leídas/);
t = panelBuzon(deEquipo(true)); await espera(); boton(t, 'Borrar').click(); assert.ok(!hechas.some(([x]) => x === 'borrar'), 'primero pregunta'); boton(t, 'Sí, borrar').click(); await espera(); assert.ok(hechas.some(([x, y]) => x === 'borrar' && y === '1'));
assert.equal(LIMITES.imagenes, 3); console.log('Buzón: imágenes limpias, carta, reintento, niño y bandeja, bien.'); process.exit(0);
