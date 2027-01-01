// Lector de la Biblioteca, pensado para sentirse como Kindle:
//   - Abre el mismo EPUB de diseño fijo que se hace para Kindle (una página ilustrada a la vez) o un PDF.
//   - Pantalla completa con fondo oscuro; tocar los lados o deslizar para pasar página, con una vuelta suave.
//   - Tocar el centro abre el menú: página, avance y salir. Recuerda la página en tu cuenta.
//   - En tableta horizontal muestra dos páginas como un libro abierto. Zoom con dos dedos o doble toque.
// Las páginas del EPUB se muestran en marcos aislados (sin scripts), con sus imágenes y letras incrustadas.
import { unzipSync, strFromU8 } from './vendor/fflate.js';
import { claveDe } from './genesis.js';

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
  // Diseño fijo (libros ilustrados, una página armada a la vez) o texto que se acomoda a la pantalla.
  const fijo = [...opf.getElementsByTagNameNS('*', 'meta')].some((m) => m.getAttribute('property') === 'rendition:layout' && /pre-paginated/.test(m.textContent))
    || /rendition:layout-pre-paginated/.test(opf.querySelector('spine')?.innerHTML || '');
  const paginas = []; const capitulos = [];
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
    if (!fijo) {
      const html = `<!doctype html>${new XMLSerializer().serializeToString(doc.documentElement)}`;
      capitulos.push({ html, peso: Math.max(1, (doc.body?.textContent || '').length + 400 * doc.querySelectorAll('img, svg').length) });
      continue;
    }
    const vp = (doc.querySelector('meta[name="viewport"]')?.getAttribute('content') || '').match(/width\s*=\s*(\d+).*height\s*=\s*(\d+)/);
    const ancho = vp ? Number(vp[1]) : 1200; const alto = vp ? Number(vp[2]) : 1600;
    const html = `<!doctype html>${new XMLSerializer().serializeToString(doc.documentElement)}`;
    paginas.push({ html: html.replace('<head>', `<head><style>html,body{margin:0;overflow:hidden;width:${ancho}px;height:${alto}px}</style>`), ancho, alto });
  }
  if (!paginas.length && !capitulos.length) throw new Error('El EPUB no tiene páginas.');
  return fijo ? { titulo, fijo: true, paginas } : { titulo, fijo: false, capitulos };
}

// ---------- Pantalla del lector ----------
// Tres modos: 'fijo' (EPUB ilustrado, páginas armadas), 'flujo' (EPUB de texto que se acomoda) y 'pdf' (archivos viejos).
// Libros interactivos (más adelante): irán como EPUB con piezas de Génesis que este lector dibuja por su cuenta;
// las páginas nunca ejecutan scripts del archivo.
const $ = (id) => document.getElementById(id);
let estado = null;
const AJUSTES = 'genesis.lectura';
const TEMAS = { claro: ['#ffffff', '#1b1b1f'], sepia: ['#f4ecd8', '#4a3b2a'], oscuro: ['#141418', '#dcdce2'] };
const ajustes = () => { try { return { tamano: 100, tema: 'claro', ...JSON.parse(localStorage.getItem(claveDe(AJUSTES)) || '{}') }; } catch (_) { return { tamano: 100, tema: 'claro' }; } };
const guardarAjustes = (a) => { try { localStorage.setItem(claveDe(AJUSTES), JSON.stringify(a)); } catch (_) { /* sin guardar */ } };

const enTableta = () => innerWidth > innerHeight && innerWidth >= 900;
const menu = (mostrar) => { const abierto = !$('lector-menu').classList.toggle('oculto', mostrar === undefined ? !$('lector-menu').classList.contains('oculto') : !mostrar); $('lector').classList.toggle('menu-abierto', abierto); return abierto; };

// Vuelta de página: la hoja actual sale hacia un lado y la nueva entra del otro.
function animar(contenedor, direccion, cambiar) {
  if (!direccion || matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) { cambiar(); return; }
  contenedor.classList.add(direccion > 0 ? 'sale-izq' : 'sale-der');
  setTimeout(() => {
    if (!estado) return;
    cambiar();
    contenedor.classList.remove('sale-izq', 'sale-der'); contenedor.classList.add(direccion > 0 ? 'entra-der' : 'entra-izq');
    requestAnimationFrame(() => requestAnimationFrame(() => contenedor.classList.remove('entra-der', 'entra-izq')));
  }, 170);
}

// ----- Diseño fijo -----
function vistasFijas() {
  const n = estado.paginas.length;
  if (!enTableta()) return Array.from({ length: n }, (_, i) => [i]);
  const v = [[0]]; for (let i = 1; i < n; i += 2) v.push(i + 1 < n ? [i, i + 1] : [i]);
  return v;
}
const vistaDePagina = (p) => Math.max(0, vistasFijas().findIndex((v) => v.includes(p)));
// Arma la vista (una página, o dos en tableta) lista para ponerla en la escena.
function crearPar(vista) {
  const v = vistasFijas()[vista] || [0];
  const nuevas = document.createElement('div'); nuevas.className = 'lector-par';
  const anchoTotal = v.reduce((t, i) => t + estado.paginas[i].ancho, 0); const altoMax = Math.max(...v.map((i) => estado.paginas[i].alto));
  const escala = Math.min((innerWidth - 16) / anchoTotal, (innerHeight - 16) / altoMax);
  for (const i of v) {
    const p = estado.paginas[i];
    const caja = document.createElement('div'); caja.className = 'lector-hoja';
    caja.style.width = `${p.ancho * escala}px`; caja.style.height = `${p.alto * escala}px`;
    const marco = document.createElement('iframe');
    marco.setAttribute('sandbox', ''); marco.setAttribute('title', `Página ${i + 1}`); marco.setAttribute('tabindex', '-1');
    marco.style.width = `${p.ancho}px`; marco.style.height = `${p.alto}px`; marco.style.transform = `scale(${escala})`;
    marco.srcdoc = p.html; caja.append(marco);
    const sombra = document.createElement('div'); sombra.className = 'lector-sombra'; caja.append(sombra);
    nuevas.append(caja);
  }
  nuevas.dataset.paginas = String(v.length);
  return nuevas;
}
function actualizarDatos() {
  const v = vistasFijas()[estado.vista] || [0]; const ultima = v[v.length - 1]; const total = estado.paginas.length;
  $('lector-pagina').textContent = v.length > 1 ? `Páginas ${v[0] + 1} y ${v[1] + 1} de ${total}` : `Página ${v[0] + 1} de ${total}`;
  $('lector-avance').max = String(vistasFijas().length - 1); $('lector-avance').value = String(estado.vista);
  $('lector-porcentaje').textContent = `${Math.round((100 * (ultima + 1)) / total)} %`;
  estado.alGuardar(v[0]);
  marcarFin(ultima === total - 1);
}
// En la última página aparece «Salir del libro» sin abrir el menú.
function marcarFin(alFinal) {
  if (alFinal) estado.alTerminar();
  const b = $('lector-fin'); if (b) b.classList.toggle('oculto', !alFinal);
}
function pintarFijo() {
  giro = null;
  const escena = $('lector-hojas'); escena.textContent = ''; escena.append(crearPar(estado.vista));
  aplicarZoom(1, 0, 0); actualizarDatos();
}

// ----- Vuelta de hoja, como un libro -----
// La hoja gira sobre su lomo (el borde izquierdo; en tableta, el centro). Hacia adelante, la hoja de encima se levanta
// y deja ver la siguiente; hacia atrás, la anterior vuelve desde la izquierda y cubre la actual. Se puede arrastrar con el dedo.
let giro = null;
const conMovimiento = () => !(typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
function empezarGiro(dir) {
  if (giro || !estado || estado.modo !== 'fijo') return null;
  const destino = estado.vista + dir;
  if (destino < 0 || destino >= vistasFijas().length) return null;
  const escena = $('lector-hojas'); const viejas = escena.lastElementChild; if (!viejas) return null;
  const nuevas = crearPar(destino);
  let hoja;
  if (dir > 0) { escena.insertBefore(nuevas, viejas); hoja = viejas; } else { escena.append(nuevas); hoja = nuevas; }
  hoja.classList.add('girando');
  hoja.style.transformOrigin = hoja.dataset.paginas === '2' ? 'center center' : 'left center';
  const ancho = escena.getBoundingClientRect().width || innerWidth;
  giro = { dir, destino, viejas, nuevas, hoja, p: 0, ancho: hoja.dataset.paginas === '2' ? ancho * 0.5 : ancho * 0.9 };
  ponerGiro(0, false);
  return giro;
}
function ponerGiro(p, suave) {
  if (!giro) return;
  giro.p = Math.max(0, Math.min(1, p));
  const angulo = giro.dir > 0 ? -180 * giro.p : -180 * (1 - giro.p);
  giro.hoja.style.transition = suave ? 'transform .45s cubic-bezier(.3,.7,.3,1)' : 'none';
  giro.hoja.style.transform = `rotateY(${angulo}deg)`;
  const luz = Math.sin(Math.PI * giro.p);
  for (const s of giro.hoja.querySelectorAll('.lector-sombra')) { s.style.transition = giro.hoja.style.transition.replace('transform', 'opacity'); s.style.opacity = String(0.55 * luz); }
  const debajo = giro.dir > 0 ? giro.nuevas : giro.viejas;
  for (const s of debajo.querySelectorAll('.lector-sombra')) { s.style.transition = giro.hoja.style.transition.replace('transform', 'opacity'); s.style.opacity = String(0.35 * (giro.dir > 0 ? 1 - giro.p : giro.p)); }
}
function terminarGiro(completar) {
  const g = giro; if (!g) return;
  ponerGiro(completar ? 1 : 0, true);
  setTimeout(() => {
    if (giro !== g || !estado) return;
    giro = null;
    if (completar) { g.viejas.remove(); estado.vista = g.destino; } else g.nuevas.remove();
    const quedan = completar ? g.nuevas : g.viejas;
    quedan.classList.remove('girando'); quedan.style.transform = ''; quedan.style.transition = ''; quedan.style.transformOrigin = '';
    for (const s of quedan.querySelectorAll('.lector-sombra')) s.style.opacity = '0';
    aplicarZoom(1, 0, 0);
    if (completar) actualizarDatos();
  }, 470);
}
// Pasar con un toque o una tecla: la hoja da la vuelta sola.
function girar(dir) {
  if (giro) return;
  if (!conMovimiento()) { const n = vistasFijas().length; const v = Math.max(0, Math.min(n - 1, estado.vista + dir)); if (v !== estado.vista) { estado.vista = v; pintarFijo(); } return; }
  if (!empezarGiro(dir)) return;
  requestAnimationFrame(() => requestAnimationFrame(() => terminarGiro(true)));
}

// ----- Texto que se acomoda (como Kindle): columnas del ancho de la pantalla, una por página -----
function estiloLectura() {
  const a = ajustes(); const [fondo, tinta] = TEMAS[a.tema] || TEMAS.claro;
  const m = Math.max(20, Math.round(innerWidth * 0.06)); const dos = enTableta();
  const col = dos ? innerWidth / 2 - 2 * m : innerWidth - 2 * m;
  return { m, paso: innerWidth, fondo, css: `html{height:100%;margin:0;padding:0;overflow:hidden;background:${fondo}}
body{box-sizing:border-box;height:${innerHeight - 2 * m}px;margin:${m}px ${m}px;padding:0;column-width:${col}px;column-gap:${2 * m}px;column-fill:auto;
background:${fondo};color:${tinta};font-size:${a.tamano}%;line-height:1.55;-webkit-text-size-adjust:none;text-align:left;hyphens:auto;overflow-wrap:break-word}
img,svg,video{max-width:100%;max-height:${innerHeight - 2 * m - 10}px;object-fit:contain;break-inside:avoid}
a{color:inherit} p{orphans:2;widows:2}` };
}
function cargarCapitulo(c, fraccion, alListo) {
  const e = estiloLectura(); estado.estilo = e;
  const marco = $('lector-flujo');
  $('lector-hojas').style.background = e.fondo; $('lector').style.background = e.fondo;
  marco.onload = () => {
    const doc = marco.contentDocument; if (!doc || !estado || estado.modo !== 'flujo') return;
    let st = doc.getElementById('genesis-lectura');
    if (!st) { st = doc.createElement('style'); st.id = 'genesis-lectura'; (doc.head || doc.documentElement).append(st); }
    st.textContent = e.css;
    requestAnimationFrame(() => {
      if (!estado || estado.modo !== 'flujo') return;
      const ancho = doc.documentElement.scrollWidth || e.paso;
      estado.paginasCap = Math.max(1, Math.ceil((ancho - 1) / e.paso));
      estado.pagina = fraccion === 'final' ? estado.paginasCap - 1 : Math.min(estado.paginasCap - 1, Math.round((fraccion || 0) * (estado.paginasCap - 1)));
      mostrarPaginaFlujo(); if (alListo) alListo();
    });
  };
  estado.capitulo = c; marco.srcdoc = estado.capitulos[c].html;
}
function mostrarPaginaFlujo() {
  const doc = $('lector-flujo').contentDocument;
  if (doc && doc.scrollingElement) doc.scrollingElement.scrollLeft = estado.pagina * estado.estilo.paso;
  const caps = estado.capitulos; const total = caps.reduce((t, x) => t + x.peso, 0);
  const antes = caps.slice(0, estado.capitulo).reduce((t, x) => t + x.peso, 0);
  const avance = (antes + caps[estado.capitulo].peso * ((estado.pagina + 1) / estado.paginasCap)) / total;
  $('lector-pagina').textContent = `Capítulo ${estado.capitulo + 1} de ${caps.length} · página ${estado.pagina + 1} de ${estado.paginasCap}`;
  $('lector-porcentaje').textContent = `${Math.round(avance * 100)} %`;
  $('lector-avance').max = '1000'; $('lector-avance').value = String(Math.round(avance * 1000));
  const fr = estado.paginasCap > 1 ? estado.pagina / (estado.paginasCap - 1) : 0;
  estado.alGuardar(estado.capitulo * 1000 + Math.round(fr * 999));
  marcarFin(estado.capitulo === caps.length - 1 && estado.pagina === estado.paginasCap - 1);
}
function irFlujo(delta) {
  const caja = $('lector-flujo-caja');
  if (estado.pagina + delta >= 0 && estado.pagina + delta < estado.paginasCap) { animar(caja, delta, () => { estado.pagina += delta; mostrarPaginaFlujo(); }); return; }
  const c = estado.capitulo + delta; if (c < 0 || c >= estado.capitulos.length) return;
  animar(caja, delta, () => cargarCapitulo(c, delta > 0 ? 0 : 'final'));
}
// Saltar a un punto del libro con la barra de avance (por el peso de cada capítulo).
function saltarFlujo(milesimas) {
  const caps = estado.capitulos; const total = caps.reduce((t, x) => t + x.peso, 0); let meta = (milesimas / 1000) * total;
  for (let c = 0; c < caps.length; c += 1) { if (meta <= caps[c].peso || c === caps.length - 1) { cargarCapitulo(c, Math.min(1, meta / caps[c].peso)); return; } meta -= caps[c].peso; }
}
function cambiarAjuste(cambio) {
  const a = { ...ajustes(), ...cambio }; a.tamano = Math.max(70, Math.min(220, a.tamano)); guardarAjustes(a);
  if (estado && estado.modo === 'flujo') { const fr = estado.paginasCap > 1 ? estado.pagina / (estado.paginasCap - 1) : 0; cargarCapitulo(estado.capitulo, fr); }
  pintarAjustes();
}
function pintarAjustes() {
  const a = ajustes();
  for (const b of document.querySelectorAll('[data-tema]')) b.setAttribute('aria-pressed', String(b.dataset.tema === a.tema));
  $('lector-tamano').textContent = `${a.tamano} %`;
}

// ----- Común -----
function ir(delta) {
  if (!estado || estado.modo === 'pdf') return;
  if (estado.modo === 'flujo') { irFlujo(delta); return; }
  girar(delta > 0 ? 1 : -1);
}
function aplicarZoom(z, x, y) {
  if (!estado) return;
  estado.zoom = Math.max(1, Math.min(4, z)); if (estado.zoom === 1) { x = 0; y = 0; }
  estado.x = x; estado.y = y;
  const blanco = estado.modo === 'flujo' ? $('lector-flujo-caja') : $('lector-hojas').lastElementChild;
  if (blanco) blanco.style.transform = estado.zoom === 1 ? '' : `translate(${x}px, ${y}px) scale(${estado.zoom})`;
}

// Toques: lados para pasar, centro para el menú, deslizar, dos dedos para zoom, doble toque para acercar.
function prepararToques() {
  const capa = $('lector-tactil'); const puntos = new Map(); let inicio = null; let pinza = null; let ultimoToque = 0;
  capa.addEventListener('pointerdown', (ev) => {
    if (capa.setPointerCapture) try { capa.setPointerCapture(ev.pointerId); } catch (_) { /* sin captura */ }
    puntos.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (puntos.size === 1) inicio = { x: ev.clientX, y: ev.clientY, t: Date.now(), zx: estado.x, zy: estado.y };
    if (puntos.size === 2) { const [a, b] = [...puntos.values()]; pinza = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: estado.zoom }; inicio = null; }
  });
  capa.addEventListener('pointermove', (ev) => {
    if (!puntos.has(ev.pointerId)) return; puntos.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (pinza && puntos.size === 2) { const [a, b] = [...puntos.values()]; aplicarZoom(pinza.z * (Math.hypot(a.x - b.x, a.y - b.y) / pinza.d), estado.x, estado.y); }
    else if (inicio && estado.zoom > 1) aplicarZoom(estado.zoom, inicio.zx + ev.clientX - inicio.x, inicio.zy + ev.clientY - inicio.y);
    else if (inicio && estado.modo === 'fijo' && conMovimiento()) {
      // La hoja sigue al dedo: hacia la izquierda pasa adelante, hacia la derecha regresa.
      const dx = ev.clientX - inicio.x; const dy = ev.clientY - inicio.y;
      if (!inicio.giro && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) inicio.giro = empezarGiro(dx < 0 ? 1 : -1) || 'no';
      if (inicio.giro && inicio.giro !== 'no' && giro === inicio.giro) {
        // El ancho se midió al empezar: medirlo aquí cambia con el giro y hace temblar la hoja a la mitad.
        ponerGiro((giro.dir > 0 ? -dx : dx) / giro.ancho, false);
      }
    }
  });
  const soltar = (ev) => {
    puntos.delete(ev.pointerId);
    if (pinza) { if (!puntos.size) pinza = null; return; }
    if (!inicio || !estado) return;
    const dx = ev.clientX - inicio.x; const dy = ev.clientY - inicio.y; const dt = Date.now() - inicio.t; const g = inicio.giro; inicio = null;
    if (g && g !== 'no') { if (giro === g) terminarGiro(giro.p > 0.33 || (Math.abs(dx) / Math.max(dt, 1) > 0.45 && giro.p > 0.12)); return; }
    if (g === 'no') return;
    if (estado.zoom > 1) { if (Math.abs(dx) < 8 && Math.abs(dy) < 8 && Date.now() - ultimoToque < 300) aplicarZoom(1, 0, 0); ultimoToque = Date.now(); return; }
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) && dt < 800) { ir(dx < 0 ? 1 : -1); return; }
    if (Math.abs(dx) > 10 || Math.abs(dy) > 10) return;
    if (Date.now() - ultimoToque < 300) { aplicarZoom(2, 0, 0); ultimoToque = 0; return; }
    ultimoToque = Date.now();
    const x = ev.clientX / innerWidth;
    setTimeout(() => { if (ultimoToque === 0 || !estado || estado.zoom > 1) return; if (x < 0.3) ir(-1); else if (x > 0.7) ir(1); else menu(); }, 260);
  };
  capa.addEventListener('pointerup', soltar); capa.addEventListener('pointercancel', (ev) => { puntos.delete(ev.pointerId); if (inicio && inicio.giro && inicio.giro !== 'no' && giro === inicio.giro) terminarGiro(false); inicio = null; pinza = null; });
  capa.addEventListener('wheel', (ev) => { if (ev.ctrlKey && estado) { ev.preventDefault(); aplicarZoom(estado.zoom * (ev.deltaY < 0 ? 1.1 : 0.9), estado.x, estado.y); } }, { passive: false });
}

let listo = false;
export function prepararPantalla(alCerrar) {
  if (listo) return; listo = true;
  prepararToques();
  $('lector-salir').addEventListener('click', () => cerrar(alCerrar));
  if ($('lector-fin')) $('lector-fin').addEventListener('click', () => cerrar(alCerrar));
  // El botón de atrás del teléfono o del navegador cierra el libro (abrir deja una entrada en el historial).
  window.addEventListener('popstate', () => { if (estado) cerrar(alCerrar, true); });
  $('lector-terminar').addEventListener('click', () => { if (estado) { estado.alTerminar(); $('lector-terminar').classList.add('oculto'); } });
  $('lector-avance').addEventListener('change', (ev) => {
    if (!estado) return; const v = Number(ev.target.value);
    if (estado.modo === 'flujo') saltarFlujo(v);
    else if (estado.modo === 'fijo' && v !== estado.vista) { const d = v > estado.vista ? 1 : -1; estado.vista = v; pintarFijo(d); }
  });
  $('lector-menos').addEventListener('click', () => cambiarAjuste({ tamano: ajustes().tamano - 10 }));
  $('lector-mas').addEventListener('click', () => cambiarAjuste({ tamano: ajustes().tamano + 10 }));
  for (const b of document.querySelectorAll('[data-tema]')) b.addEventListener('click', () => cambiarAjuste({ tema: b.dataset.tema }));
  document.addEventListener('keydown', (ev) => {
    if (!estado) return;
    if (ev.key === 'ArrowRight' || ev.key === ' ') { ev.preventDefault(); ir(1); }
    if (ev.key === 'ArrowLeft') { ev.preventDefault(); ir(-1); }
    if (ev.key === 'Escape') cerrar(alCerrar);
  });
  window.addEventListener('resize', () => {
    if (!estado) return;
    if (estado.modo === 'fijo') { const p = vistasFijas()[estado.vista]?.[0] ?? 0; estado.vista = vistaDePagina(p); pintarFijo(0); }
    if (estado.modo === 'flujo') { const fr = estado.paginasCap > 1 ? estado.pagina / (estado.paginasCap - 1) : 0; cargarCapitulo(estado.capitulo, fr); }
  });
}

// Abre un libro. formato: 'epub' o 'pdf'. pagina: dónde ibas (en libros de texto: capítulo × 1000 + avance en el capítulo).
export async function abrir({ titulo, url, formato, pagina = 0, alGuardar = () => {}, alTerminar = () => {} }) {
  $('lector').classList.remove('oculto'); document.body.classList.add('leyendo');
  if ($('lector-fin')) $('lector-fin').classList.add('oculto');
  try { if (!(history.state && history.state.lector)) history.pushState({ ...(history.state || {}), lector: true }, ''); } catch (_) { /* sin historial */ }
  $('lector').style.background = ''; $('lector-hojas').style.background = '';
  $('lector-titulo').textContent = titulo; $('lector-hojas').textContent = ''; $('lector-cargando').classList.remove('oculto');
  $('lector-flujo-caja').classList.add('oculto'); $('lector-flujo').srcdoc = '';
  menu(false);
  let terminado = false; let temporizador = null;
  const guardar = (p) => { clearTimeout(temporizador); temporizador = setTimeout(() => alGuardar(p), 1200); };
  const terminar = () => { if (!terminado) { terminado = true; alTerminar(); } };
  const ver = (modo) => {
    $('lector-tactil').classList.toggle('oculto', modo === 'pdf');
    $('lector-avance').classList.toggle('oculto', modo === 'pdf');
    $('lector-terminar').classList.toggle('oculto', modo !== 'pdf');
    $('lector-ajustes').classList.toggle('oculto', modo !== 'flujo');
    $('lector-flujo-caja').classList.toggle('oculto', modo !== 'flujo');
  };
  try {
    if (formato === 'pdf') {
      estado = { modo: 'pdf', zoom: 1, x: 0, y: 0, alGuardar: guardar, alTerminar: terminar }; ver('pdf');
      const marco = document.createElement('iframe'); marco.className = 'lector-pdf'; marco.src = url; marco.title = titulo;
      $('lector-hojas').append(marco);
      $('lector-pagina').textContent = 'PDF'; $('lector-porcentaje').textContent = '';
      menu(true);
    } else {
      const r = await fetch(url); if (!r.ok) throw new Error('No se pudo descargar el libro.');
      const libro = await cargarEpub(await r.arrayBuffer());
      if (libro.fijo) {
        estado = { modo: 'fijo', paginas: libro.paginas, vista: 0, zoom: 1, x: 0, y: 0, alGuardar: guardar, alTerminar: terminar }; ver('fijo');
        estado.vista = vistaDePagina(Math.min(pagina, libro.paginas.length - 1));
        pintarFijo(0);
      } else {
        estado = { modo: 'flujo', capitulos: libro.capitulos, capitulo: 0, pagina: 0, paginasCap: 1, zoom: 1, x: 0, y: 0, alGuardar: guardar, alTerminar: terminar }; ver('flujo');
        pintarAjustes();
        const c = Math.min(libro.capitulos.length - 1, Math.floor(pagina / 1000));
        await new Promise((listoCap) => cargarCapitulo(c, (pagina % 1000) / 999, listoCap));
      }
    }
  } catch (err) { $('lector-titulo').textContent = err.message || 'No se pudo abrir el libro.'; menu(true); }
  $('lector-cargando').classList.add('oculto');
}
export function cerrar(alCerrar = () => {}, desdeAtras = false) {
  if (!desdeAtras) { try { if (history.state && history.state.lector) history.back(); } catch (_) { /* sin historial */ } }
  giro = null;
  $('lector').classList.add('oculto'); document.body.classList.remove('leyendo');
  $('lector-hojas').textContent = ''; $('lector-flujo').srcdoc = ''; estado = null; alCerrar();
}
export const leyendo = () => Boolean(estado);
