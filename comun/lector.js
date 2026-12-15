// Lector de la Biblioteca, pensado para sentirse como Kindle:
//   - Abre el mismo EPUB de diseño fijo que se hace para Kindle (una página ilustrada a la vez) o un PDF.
//   - Pantalla completa con fondo oscuro; tocar los lados o deslizar para pasar página, con una vuelta suave.
//   - Tocar el centro abre el menú: página, avance y salir. Recuerda la página en tu cuenta.
//   - En tableta horizontal muestra dos páginas como un libro abierto. Zoom con dos dedos o doble toque.
// Las páginas del EPUB se muestran en marcos aislados (sin scripts), con sus imágenes y letras incrustadas.
import { unzipSync, strFromU8 } from './vendor/fflate.js';

// ---------- Leer el EPUB ----------
const TIPOS = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', ttf: 'font/ttf', otf: 'font/otf', woff: 'font/woff', woff2: 'font/woff2', css: 'text/css' };
const unir = (base, rel) => {
  if (/^(data:|https?:|#)/i.test(rel)) return rel;
  const partes = base.split('/').slice(0, -1);
  for (const p of rel.split('?')[0].split('#')[0].split('/')) { if (p === '..') partes.pop(); else if (p && p !== '.') partes.push(decodeURIComponent(p)); }
  return partes.join('/');
};
function base64(bytes) {
  let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
export async function cargarEpub(datos) {
  const zip = unzipSync(new Uint8Array(datos));
  const texto = (ruta) => (zip[ruta] ? strFromU8(zip[ruta]) : null);
  const xml = (t, tipo = 'application/xml') => new DOMParser().parseFromString(t, tipo);
  const contenedor = xml(texto('META-INF/container.xml') || '');
  const rutaOpf = contenedor.querySelector('rootfile')?.getAttribute('full-path');
  if (!rutaOpf || !zip[rutaOpf]) throw new Error('Este archivo no es un EPUB válido.');
  const opf = xml(texto(rutaOpf));
  const manifiesto = {}; for (const it of opf.querySelectorAll('manifest > item')) manifiesto[it.getAttribute('id')] = { ruta: unir(rutaOpf, it.getAttribute('href')), tipo: it.getAttribute('media-type') };
  const titulo = opf.getElementsByTagNameNS('*', 'title')[0]?.textContent || 'Libro';
  const cache = {};
  const dataUrl = (ruta) => {
    if (cache[ruta]) return cache[ruta];
    const b = zip[ruta]; if (!b) return '';
    const ext = ruta.split('.').pop().toLowerCase();
    return (cache[ruta] = `data:${TIPOS[ext] || 'application/octet-stream'};base64,${base64(b)}`);
  };
  const css = (t, desde) => t.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (_, q, u) => `url("${dataUrl(unir(desde, u)) || u}")`);
  const paginas = [];
  for (const ref of opf.querySelectorAll('spine > itemref')) {
    const it = manifiesto[ref.getAttribute('idref')]; if (!it) continue;
    const doc = xml(texto(it.ruta) || '', 'application/xhtml+xml');
    if (doc.querySelector('parsererror')) continue;
    for (const s of doc.querySelectorAll('script')) s.remove();
    for (const l of doc.querySelectorAll('link[rel~="stylesheet"]')) {
      const r = unir(it.ruta, l.getAttribute('href')); const estilo = doc.createElementNS('http://www.w3.org/1999/xhtml', 'style');
      estilo.textContent = css(texto(r) || '', r); l.replaceWith(estilo);
    }
    for (const s of doc.querySelectorAll('style')) s.textContent = css(s.textContent, it.ruta);
    for (const el of doc.querySelectorAll('[src]')) el.setAttribute('src', dataUrl(unir(it.ruta, el.getAttribute('src'))) || el.getAttribute('src'));
    for (const el of doc.querySelectorAll('[style]')) el.setAttribute('style', css(el.getAttribute('style'), it.ruta));
    for (const el of doc.getElementsByTagNameNS('http://www.w3.org/2000/svg', 'image')) {
      const h = el.getAttribute('href') || el.getAttributeNS('http://www.w3.org/1999/xlink', 'href');
      if (h) { const d = dataUrl(unir(it.ruta, h)); el.setAttribute('href', d); el.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', d); }
    }
    const vp = (doc.querySelector('meta[name="viewport"]')?.getAttribute('content') || '').match(/width\s*=\s*(\d+).*height\s*=\s*(\d+)/);
    const ancho = vp ? Number(vp[1]) : 1200; const alto = vp ? Number(vp[2]) : 1600;
    const html = `<!doctype html>${new XMLSerializer().serializeToString(doc.documentElement)}`;
    paginas.push({ html: html.replace('<head>', `<head><style>html,body{margin:0;overflow:hidden;width:${ancho}px;height:${alto}px}</style>`), ancho, alto });
  }
  if (!paginas.length) throw new Error('El EPUB no tiene páginas.');
  return { titulo, paginas };
}

// ---------- Pantalla del lector ----------
const $ = (id) => document.getElementById(id);
let estado = null; // { libro, paginas, vista, zoom, x, y, pdf, alGuardar, alTerminar }

const enTableta = () => innerWidth > innerHeight && innerWidth >= 900;
// Vistas: en teléfono una página; en tableta horizontal la portada sola y luego de dos en dos.
function vistas() {
  const n = estado.paginas.length;
  if (!enTableta()) return Array.from({ length: n }, (_, i) => [i]);
  const v = [[0]]; for (let i = 1; i < n; i += 2) v.push(i + 1 < n ? [i, i + 1] : [i]);
  return v;
}
const vistaDePagina = (p) => Math.max(0, vistas().findIndex((v) => v.includes(p)));

function pintar(direccion = 0) {
  const escena = $('lector-hojas'); const v = vistas()[estado.vista] || [0];
  const nuevas = document.createElement('div'); nuevas.className = 'lector-par';
  const disponible = { w: innerWidth - 16, h: innerHeight - 16 };
  const anchoTotal = v.reduce((t, i) => t + estado.paginas[i].ancho, 0); const altoMax = Math.max(...v.map((i) => estado.paginas[i].alto));
  const escala = Math.min(disponible.w / anchoTotal, disponible.h / altoMax);
  for (const i of v) {
    const p = estado.paginas[i];
    const caja = document.createElement('div'); caja.className = 'lector-hoja';
    caja.style.width = `${p.ancho * escala}px`; caja.style.height = `${p.alto * escala}px`;
    const marco = document.createElement('iframe');
    marco.setAttribute('sandbox', ''); marco.setAttribute('title', `Página ${i + 1}`); marco.setAttribute('tabindex', '-1');
    marco.style.width = `${p.ancho}px`; marco.style.height = `${p.alto}px`; marco.style.transform = `scale(${escala})`;
    marco.srcdoc = p.html; caja.append(marco); nuevas.append(caja);
  }
  const viejas = escena.firstElementChild;
  if (viejas && direccion) {
    viejas.classList.add(direccion > 0 ? 'sale-izq' : 'sale-der');
    nuevas.classList.add(direccion > 0 ? 'entra-der' : 'entra-izq');
    escena.append(nuevas);
    requestAnimationFrame(() => requestAnimationFrame(() => nuevas.classList.remove('entra-der', 'entra-izq')));
    setTimeout(() => viejas.remove(), 380);
  } else { escena.textContent = ''; escena.append(nuevas); }
  aplicarZoom(1, 0, 0);
  const ultima = v[v.length - 1]; const total = estado.paginas.length;
  $('lector-pagina').textContent = v.length > 1 ? `Páginas ${v[0] + 1} y ${v[1] + 1} de ${total}` : `Página ${v[0] + 1} de ${total}`;
  $('lector-avance').max = String(vistas().length - 1); $('lector-avance').value = String(estado.vista);
  $('lector-porcentaje').textContent = `${Math.round((100 * (ultima + 1)) / total)} %`;
  estado.alGuardar(v[0]);
  if (ultima === total - 1) estado.alTerminar();
}
function ir(delta) {
  if (!estado || estado.pdf) return;
  const n = vistas().length; const v = Math.max(0, Math.min(n - 1, estado.vista + delta));
  if (v === estado.vista) return;
  estado.vista = v; pintar(delta);
}
function aplicarZoom(z, x, y) {
  if (!estado) return;
  estado.zoom = Math.max(1, Math.min(4, z)); if (estado.zoom === 1) { x = 0; y = 0; }
  estado.x = x; estado.y = y;
  const par = $('lector-hojas').lastElementChild; if (par) par.style.transform = `translate(${x}px, ${y}px) scale(${estado.zoom})`;
}
const menu = (mostrar) => $('lector-menu').classList.toggle('oculto', mostrar === undefined ? !$('lector-menu').classList.contains('oculto') : !mostrar);

// Toques: lados para pasar, centro para el menú, deslizar, dos dedos para zoom, doble toque para acercar.
function prepararToques() {
  const capa = $('lector-tactil'); const puntos = new Map(); let inicio = null; let pinza = null; let ultimoToque = 0;
  capa.addEventListener('pointerdown', (ev) => {
    capa.setPointerCapture(ev.pointerId); puntos.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (puntos.size === 1) inicio = { x: ev.clientX, y: ev.clientY, t: Date.now(), zx: estado.x, zy: estado.y };
    if (puntos.size === 2) { const [a, b] = [...puntos.values()]; pinza = { d: Math.hypot(a.x - b.x, a.y - b.y), z: estado.zoom }; inicio = null; }
  });
  capa.addEventListener('pointermove', (ev) => {
    if (!puntos.has(ev.pointerId)) return; puntos.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (pinza && puntos.size === 2) { const [a, b] = [...puntos.values()]; aplicarZoom(pinza.z * (Math.hypot(a.x - b.x, a.y - b.y) / pinza.d), estado.x, estado.y); }
    else if (inicio && estado.zoom > 1) aplicarZoom(estado.zoom, inicio.zx + ev.clientX - inicio.x, inicio.zy + ev.clientY - inicio.y);
  });
  const soltar = (ev) => {
    puntos.delete(ev.pointerId);
    if (pinza) { if (!puntos.size) pinza = null; return; }
    if (!inicio) return;
    const dx = ev.clientX - inicio.x; const dy = ev.clientY - inicio.y; const dt = Date.now() - inicio.t; inicio = null;
    if (estado.zoom > 1) { if (Math.abs(dx) < 8 && Math.abs(dy) < 8 && Date.now() - ultimoToque < 300) aplicarZoom(1, 0, 0); ultimoToque = Date.now(); return; }
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) && dt < 800) { ir(dx < 0 ? 1 : -1); return; }
    if (Math.abs(dx) > 10 || Math.abs(dy) > 10) return;
    if (Date.now() - ultimoToque < 300) { aplicarZoom(2, 0, 0); ultimoToque = 0; return; }
    ultimoToque = Date.now();
    const x = ev.clientX / innerWidth;
    setTimeout(() => { if (ultimoToque === 0 || estado.zoom > 1) return; if (x < 0.3) ir(-1); else if (x > 0.7) ir(1); else menu(); }, 260);
  };
  capa.addEventListener('pointerup', soltar); capa.addEventListener('pointercancel', (ev) => { puntos.delete(ev.pointerId); inicio = null; pinza = null; });
  capa.addEventListener('wheel', (ev) => { if (ev.ctrlKey) { ev.preventDefault(); aplicarZoom(estado.zoom * (ev.deltaY < 0 ? 1.1 : 0.9), estado.x, estado.y); } }, { passive: false });
}

let listo = false;
export function prepararPantalla(alCerrar) {
  if (listo) return; listo = true;
  prepararToques();
  $('lector-salir').addEventListener('click', () => cerrar(alCerrar));
  $('lector-terminar').addEventListener('click', () => { if (estado) { estado.alTerminar(); $('lector-terminar').classList.add('oculto'); } });
  $('lector-avance').addEventListener('input', (ev) => { const v = Number(ev.target.value); if (estado && v !== estado.vista) { const d = v > estado.vista ? 1 : -1; estado.vista = v; pintar(d); } });
  document.addEventListener('keydown', (ev) => {
    if (!estado) return;
    if (ev.key === 'ArrowRight' || ev.key === ' ') { ev.preventDefault(); ir(1); }
    if (ev.key === 'ArrowLeft') { ev.preventDefault(); ir(-1); }
    if (ev.key === 'Escape') cerrar(alCerrar);
  });
  window.addEventListener('resize', () => { if (estado && !estado.pdf) { const p = vistas()[estado.vista]?.[0] ?? 0; estado.vista = vistaDePagina(p); pintar(0); } });
}

// Abre un libro. formato: 'epub' o 'pdf'. pagina: dónde ibas. alGuardar(pagina), alTerminar().
export async function abrir({ titulo, url, formato, pagina = 0, alGuardar = () => {}, alTerminar = () => {} }) {
  $('lector').classList.remove('oculto'); document.body.classList.add('leyendo');
  $('lector-titulo').textContent = titulo; $('lector-hojas').textContent = ''; $('lector-cargando').classList.remove('oculto');
  menu(false);
  let terminado = false; let temporizador = null;
  const guardar = (p) => { clearTimeout(temporizador); temporizador = setTimeout(() => alGuardar(p), 1200); };
  const terminar = () => { if (!terminado) { terminado = true; alTerminar(); } };
  try {
    if (formato === 'pdf') {
      estado = { pdf: true, zoom: 1, x: 0, y: 0, alGuardar: guardar, alTerminar: terminar };
      const marco = document.createElement('iframe'); marco.className = 'lector-pdf'; marco.src = url; marco.title = titulo;
      $('lector-hojas').append(marco); $('lector-tactil').classList.add('oculto');
      $('lector-pagina').textContent = 'PDF'; $('lector-porcentaje').textContent = ''; $('lector-avance').classList.add('oculto'); $('lector-terminar').classList.remove('oculto');
      menu(true);
    } else {
      const r = await fetch(url); if (!r.ok) throw new Error('No se pudo descargar el libro.');
      const libro = await cargarEpub(await r.arrayBuffer());
      estado = { pdf: false, paginas: libro.paginas, vista: 0, zoom: 1, x: 0, y: 0, alGuardar: guardar, alTerminar: terminar };
      estado.vista = vistaDePagina(Math.min(pagina, libro.paginas.length - 1));
      $('lector-tactil').classList.remove('oculto'); $('lector-avance').classList.remove('oculto'); $('lector-terminar').classList.add('oculto');
      pintar(0);
    }
  } catch (err) { $('lector-titulo').textContent = err.message || 'No se pudo abrir el libro.'; menu(true); }
  $('lector-cargando').classList.add('oculto');
}
export function cerrar(alCerrar = () => {}) {
  $('lector').classList.add('oculto'); document.body.classList.remove('leyendo');
  $('lector-hojas').textContent = ''; estado = null; alCerrar();
}
export const leyendo = () => Boolean(estado);
