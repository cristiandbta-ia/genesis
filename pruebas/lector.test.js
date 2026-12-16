// Lector de la Biblioteca: abre un EPUB de diseño fijo (como el de Kindle) y lo muestra página por página.
import { zipSync, strToU8 } from '../comun/vendor/fflate.js';
const { JSDOM } = await import(process.env.JSDOM_DIR ? `${process.env.JSDOM_DIR}/lib/api.js` : 'jsdom');
const ok = (c, m) => { if (!c) throw new Error(m); };
const png = Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'));
const pagina = (n) => `<?xml version="1.0" encoding="UTF-8"?><html xmlns="http://www.w3.org/1999/xhtml"><head><meta name="viewport" content="width=1200, height=1600"/><link rel="stylesheet" href="../css/libro.css"/><script>alert(1)</script></head><body><img src="../img/p${n}.png" alt="Página ${n}"/><p>Texto ${n}</p></body></html>`;
const epub = zipSync({
  mimetype: strToU8('application/epub+zip'),
  'META-INF/container.xml': strToU8('<?xml version="1.0"?><container xmlns="urn:oasis:names:tc:opendocument:xmlns:container" version="1.0"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>'),
  'OEBPS/content.opf': strToU8(`<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Pixi y la ficha de Luna</dc:title><meta property="rendition:layout">pre-paginated</meta></metadata><manifest>${[1, 2, 3].map((n) => `<item id="p${n}" href="xhtml/p${n}.xhtml" media-type="application/xhtml+xml"/><item id="i${n}" href="img/p${n}.png" media-type="image/png"/>`).join('')}<item id="c" href="css/libro.css" media-type="text/css"/><item id="f" href="fonts/nunito.ttf" media-type="font/ttf"/></manifest><spine><itemref idref="p1"/><itemref idref="p2"/><itemref idref="p3"/></spine></package>`),
  'OEBPS/css/libro.css': strToU8('@font-face{font-family:N;src:url("../fonts/nunito.ttf")}body{font-family:N}'),
  'OEBPS/fonts/nunito.ttf': new Uint8Array([0, 1, 0, 0, 1, 2, 3]),
  'OEBPS/xhtml/p1.xhtml': strToU8(pagina(1)), 'OEBPS/xhtml/p2.xhtml': strToU8(pagina(2)), 'OEBPS/xhtml/p3.xhtml': strToU8(pagina(3)),
  'OEBPS/img/p1.png': png, 'OEBPS/img/p2.png': png, 'OEBPS/img/p3.png': png,
}, { level: 0 });
const w = new JSDOM('<!doctype html><body></body>').window;
for (const k of ['DOMParser', 'XMLSerializer', 'document', 'window']) globalThis[k] = k === 'window' ? w : w[k];
const { cargarEpub } = await import('../comun/lector.js');
const libro = await cargarEpub(epub.buffer);
ok(libro.titulo === 'Pixi y la ficha de Luna', 'título: ' + libro.titulo);
ok(libro.paginas.length === 3, 'páginas: ' + libro.paginas.length);
const p = libro.paginas[1];
ok(p.ancho === 1200 && p.alto === 1600, 'tamaño de página');
ok(/<img[^>]+src="data:image\/png;base64,/.test(p.html), 'la imagen no quedó incrustada');
ok(/url\("data:font\/ttf;base64,/.test(p.html), 'la letra no quedó incrustada');
ok(!/<script/i.test(p.html), 'quedó un script en la página');
ok(/Texto 2/.test(p.html), 'falta el texto de la página 2');
let roto = null; try { await cargarEpub(zipSync({ a: strToU8('x') }).buffer); } catch (e) { roto = e.message; }
ok(/EPUB válido/.test(roto || ''), 'aceptó un archivo que no es EPUB');
console.log('lector ok · EPUB de diseño fijo: 3 páginas de 1200×1600 con imágenes y letras incrustadas, sin scripts');

// Pantalla: abre, pasa página con toques a los lados, recuerda dónde ibas y marca el final.
{
  const { readFileSync } = await import('node:fs');
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const d = new JSDOM(html, { pretendToBeVisual: true }).window;
  for (const k of ['DOMParser', 'XMLSerializer', 'document', 'window', 'requestAnimationFrame', 'addEventListener', 'history']) globalThis[k] = k === 'window' ? d : typeof d[k] === 'function' ? d[k].bind(d) : d[k];
  globalThis.innerWidth = 390; globalThis.innerHeight = 800;
  globalThis.fetch = async () => ({ ok: true, arrayBuffer: async () => epub.buffer });
  // Como en un teléfono: una hoja girada se ve más angosta (coseno del ángulo).
  d.Element.prototype.getBoundingClientRect = function () { const m = /rotateY\((-?[\d.]+)deg\)/.exec(this.style.transform || ''); const w = 390 * (m ? Math.abs(Math.cos((Number(m[1]) * Math.PI) / 180)) : 1); return { width: w, height: 800, left: 0, top: 0, right: w, bottom: 800, x: 0, y: 0 }; };
  const L = await import(`../comun/lector.js?pantalla=1`);
  const guardadas = []; let terminado = 0;
  L.prepararPantalla(() => {});
  await L.abrir({ titulo: 'Pixi', url: 'x', formato: 'epub', pagina: 1, alGuardar: (p) => guardadas.push(p), alTerminar: () => { terminado += 1; } });
  const doc = d.document; const $ = (id) => doc.getElementById(id);
  ok(!$('lector').classList.contains('oculto'), 'el lector no se abrió');
  ok(/Página 2 de 3/.test($('lector-pagina').textContent), 'no siguió donde ibas: ' + $('lector-pagina').textContent);
  const tocar = (x) => { const c = $('lector-tactil'); c.setPointerCapture = () => {}; for (const t of ['pointerdown', 'pointerup']) { const e = new d.Event(t, { bubbles: true }); Object.assign(e, { pointerId: 1, clientX: x, clientY: 400 }); c.dispatchEvent(e); } };
  tocar(370); await new Promise((r) => setTimeout(r, 900));
  ok(/Página 3 de 3/.test($('lector-pagina').textContent), 'tocar el lado derecho no pasó la página');
  ok(terminado === 1, 'llegar a la última página no marcó el libro como terminado');
  ok(!$('lector-fin').classList.contains('oculto'), 'en la última página falta el botón Salir del libro');
  tocar(10); await new Promise((r) => setTimeout(r, 900));
  ok(/Página 2 de 3/.test($('lector-pagina').textContent), 'tocar el lado izquierdo no regresó');
  ok($('lector-fin').classList.contains('oculto'), 'Salir del libro solo va en la última página');
  // Pasar la hoja despacio: el ángulo sigue al dedo sin saltos aunque a la mitad la hoja se vea angosta.
  { const c = $('lector-tactil'); const ev = (t, x) => { const e = new d.Event(t, { bubbles: true }); Object.assign(e, { pointerId: 3, clientX: x, clientY: 400 }); c.dispatchEvent(e); };
    ev('pointerdown', 380); const angulos = [];
    for (let x = 376; x >= 40; x -= 4) { ev('pointermove', x); const h = d.document.querySelector('.lector-par.girando'); if (h) angulos.push(Number(/rotateY\((-?[\d.]+)deg/.exec(h.style.transform)[1])); }
    const saltos = angulos.slice(1).filter((a, i) => a > angulos[i] + 0.001 || angulos[i] - a > 6);
    ok(angulos.length > 50 && !saltos.length, 'la hoja tiembla al pasarla despacio: ' + saltos.length + ' saltos');
    ev('pointerup', 40); await new Promise((r) => setTimeout(r, 700));
    ok(/Página 3 de 3/.test($('lector-pagina').textContent), 'el giro lento no pasó la hoja');
    tocar(10); await new Promise((r) => setTimeout(r, 900)); }
  // Arrastrar con el dedo: la hoja gira sobre su lomo siguiendo el dedo y, al soltar, pasa.
  { const c = $('lector-tactil'); const ev = (t, x) => { const e = new d.Event(t, { bubbles: true }); Object.assign(e, { pointerId: 2, clientX: x, clientY: 400 }); c.dispatchEvent(e); };
    ev('pointerdown', 350); ev('pointermove', 330); ev('pointermove', 250); ev('pointermove', 150);
    const hoja = d.document.querySelector('.lector-par.girando');
    ok(hoja && /rotateY\(-\d/.test(hoja.style.transform) && d.document.querySelectorAll('.lector-par').length === 2, 'la hoja no gira con el dedo: ' + (hoja && hoja.style.transform));
    ev('pointerup', 150); await new Promise((r) => setTimeout(r, 700));
    ok(/Página 3 de 3/.test($('lector-pagina').textContent) && d.document.querySelectorAll('.lector-par').length === 1, 'al soltar la hoja no pasó');
    ev('pointerdown', 100); ev('pointermove', 120); ev('pointermove', 140); ev('pointerup', 140); await new Promise((r) => setTimeout(r, 700));
    ok(/Página 3 de 3/.test($('lector-pagina').textContent) && d.document.querySelectorAll('.lector-par').length === 1, 'un arrastre corto no debe pasar la hoja');
    tocar(10); await new Promise((r) => setTimeout(r, 900)); }
  tocar(195); await new Promise((r) => setTimeout(r, 300));
  ok(!$('lector-menu').classList.contains('oculto'), 'tocar el centro no abrió el menú');
  await new Promise((r) => setTimeout(r, 1300));
  ok(guardadas.at(-1) === 1, 'no guardó la página: ' + guardadas);
  // Tableta horizontal: dos páginas como libro abierto (la portada sola).
  globalThis.innerWidth = 1280; globalThis.innerHeight = 800;
  await L.abrir({ titulo: 'Pixi', url: 'x', formato: 'epub', pagina: 1 });
  ok(/Páginas 2 y 3 de 3/.test($('lector-pagina').textContent) && doc.querySelectorAll('.lector-par:last-child .lector-hoja').length === 2, 'no mostró dos páginas en tableta');
  L.cerrar();
  ok($('lector').classList.contains('oculto'), 'no cerró');
  // El botón de atrás del teléfono saca del libro.
  await L.abrir({ titulo: 'Pixi', url: 'x', formato: 'epub', pagina: 0 });
  ok(d.history.state && d.history.state.lector, 'abrir el libro no dejó una entrada para el botón de atrás');
  d.history.back(); await new Promise((r) => setTimeout(r, 200));
  ok($('lector').classList.contains('oculto') && !L.leyendo(), 'el botón de atrás no sacó del libro');
  // Y el botón del final también.
  await L.abrir({ titulo: 'Pixi', url: 'x', formato: 'epub', pagina: 2 });
  ok(!$('lector-fin').classList.contains('oculto'), 'abrir en la última página debe mostrar Salir del libro');
  $('lector-fin').click(); await new Promise((r) => setTimeout(r, 200));
  ok($('lector').classList.contains('oculto') && !(d.history.state && d.history.state.lector), 'Salir del libro no cerró o dejó la entrada de atrás');
  console.log('lector ok · pantalla: sigue donde ibas, lados para pasar, centro para el menú, guarda la página y dos páginas en tableta');
}

// EPUB de texto (como una novela): el texto se acomoda, se pasa de capítulo, se guarda dónde ibas y se ajusta la letra.
{
  const cap = (n) => `<?xml version="1.0" encoding="UTF-8"?><html xmlns="http://www.w3.org/1999/xhtml"><head><title>C${n}</title></head><body><h1>Capítulo ${n}</h1><p>Había una vez ${n}.</p><script>alert(1)</script></body></html>`;
  const novela = zipSync({
    mimetype: strToU8('application/epub+zip'),
    'META-INF/container.xml': strToU8('<?xml version="1.0"?><container xmlns="urn:oasis:names:tc:opendocument:xmlns:container" version="1.0"><rootfiles><rootfile full-path="content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>'),
    'content.opf': strToU8('<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Novela</dc:title></metadata><manifest><item id="a" href="a.xhtml" media-type="application/xhtml+xml"/><item id="b" href="b.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="a"/><itemref idref="b"/></spine></package>'),
    'a.xhtml': strToU8(cap(1)), 'b.xhtml': strToU8(cap(2)),
  }, { level: 0 });
  const { cargarEpub: cargar } = await import('../comun/lector.js?texto=1');
  const t = await cargar(novela.buffer);
  ok(!t.fijo && t.capitulos.length === 2 && !/<script/i.test(t.capitulos[0].html), 'no detectó el EPUB de texto');
  const { readFileSync } = await import('node:fs');
  const d = new JSDOM(readFileSync(new URL('../index.html', import.meta.url), 'utf8'), { pretendToBeVisual: true, url: 'https://genesis.test/' }).window;
  for (const k of ['DOMParser', 'XMLSerializer', 'document', 'window', 'requestAnimationFrame', 'localStorage']) globalThis[k] = k === 'window' ? d : typeof d[k] === 'function' ? d[k].bind(d) : d[k];
  globalThis.innerWidth = 390; globalThis.innerHeight = 800; globalThis.matchMedia = () => ({ matches: true });
  globalThis.fetch = async () => ({ ok: true, arrayBuffer: async () => novela.buffer });
  const L = await import('../comun/lector.js?pantalla=2');
  L.prepararPantalla(() => {});
  const guardadas = []; let terminado = 0;
  // jsdom no dibuja el iframe: se simula que el capítulo cargó.
  const marco = d.document.getElementById('lector-flujo');
  Object.defineProperty(marco, 'srcdoc', { set(v) { this._s = v; const doc = new JSDOM(v).window.document; Object.defineProperty(this, 'contentDocument', { value: doc, configurable: true }); setTimeout(() => this.onload && this.onload(), 0); }, get() { return this._s || ''; }, configurable: true });
  await L.abrir({ titulo: 'Novela', url: 'x', formato: 'epub', pagina: 1000, alGuardar: (p) => guardadas.push(p), alTerminar: () => { terminado += 1; } });
  const $ = (id) => d.document.getElementById(id);
  ok(/Capítulo 2 de 2/.test($('lector-pagina').textContent), 'no siguió en el capítulo donde ibas: ' + $('lector-pagina').textContent);
  ok(terminado === 1, 'la última página no marcó el libro como terminado');
  ok(!$('lector-ajustes').classList.contains('oculto'), 'no hay ajustes de letra en libros de texto');
  const tocar = (x) => { const c = $('lector-tactil'); for (const tp of ['pointerdown', 'pointerup']) { const e = new d.Event(tp, { bubbles: true }); Object.assign(e, { pointerId: 1, clientX: x, clientY: 400 }); c.dispatchEvent(e); } };
  tocar(10); await new Promise((r) => setTimeout(r, 400));
  ok(/Capítulo 1 de 2/.test($('lector-pagina').textContent), 'tocar a la izquierda no regresó de capítulo: ' + $('lector-pagina').textContent);
  $('lector-mas').click(); await new Promise((r) => setTimeout(r, 50));
  ok($('lector-tamano').textContent === '110 %' && /font-size:110%/.test(marco.contentDocument.getElementById('genesis-lectura').textContent), 'no cambió el tamaño de letra');
  d.document.querySelector('[data-tema="sepia"]').click(); await new Promise((r) => setTimeout(r, 50));
  ok(/#f4ecd8/.test(marco.contentDocument.getElementById('genesis-lectura').textContent), 'no cambió a sepia');
  await new Promise((r) => setTimeout(r, 1300));
  ok(guardadas.at(-1) === 0, 'no guardó dónde ibas: ' + guardadas);
  L.cerrar();
  console.log('lector ok · EPUB de texto: capítulos, letra, sepia, sigue donde ibas y marca el final');
}
